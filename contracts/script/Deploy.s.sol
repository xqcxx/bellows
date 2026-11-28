// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console} from "forge-std/Script.sol";
import {IPoolManager} from "v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "v4-core/src/types/PoolKey.sol";
import {Currency} from "v4-core/src/types/Currency.sol";
import {IHooks} from "v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "v4-core/src/libraries/Hooks.sol";
import {TickMath} from "v4-core/src/libraries/TickMath.sol";
import {HookMiner} from "v4-periphery/src/utils/HookMiner.sol";
import {PoolSwapTest} from "v4-core/src/test/PoolSwapTest.sol";

import {BellowsHook} from "../src/BellowsHook.sol";
import {TestToken} from "../src/mocks/TestToken.sol";

/// forge script script/Deploy.s.sol --rpc-url unichain_sepolia --broadcast
contract Deploy is Script {
    // canonical CREATE2 deployer, same address on every chain
    address constant CREATE2 = 0x4e59b44847b379578588920cA78FbF26c0B4956C;

    function run() external {
        IPoolManager manager = IPoolManager(vm.envAddress("POOL_MANAGER"));
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address me = vm.addr(pk);

        BellowsHook.Params memory p = BellowsHook.Params({
            window: uint32(vm.envUint("WINDOW")),
            triggerBps: uint16(vm.envUint("TRIGGER_BPS")),
            maxPullBps: uint16(vm.envUint("MAX_PULL_BPS")),
            floorBps: uint16(vm.envUint("FLOOR_BPS")),
            cooldown: uint32(vm.envUint("COOLDOWN")),
            feeBps: uint16(vm.envUint("FEE_BPS"))
        });
        int24 halfWidth = int24(int256(vm.envInt("HALF_WIDTH_TICKS")));

        vm.startBroadcast(pk);

        // Two faucet tokens so judges can try it without hunting for testnet liquidity.
        TestToken t0 = new TestToken("Bellows Test ETH", "tETH", 18);
        TestToken t1 = new TestToken("Bellows Test USDC", "tUSDC", 6);
        (address a0, address a1) =
            address(t0) < address(t1) ? (address(t0), address(t1)) : (address(t1), address(t0));

        // The hook's permissions live in its address, so mine one that matches.
        uint160 flags = uint160(Hooks.BEFORE_ADD_LIQUIDITY_FLAG | Hooks.AFTER_SWAP_FLAG);
        bytes memory args = abi.encode(manager, me, p, halfWidth);
        (address hookAddr, bytes32 salt) = HookMiner.find(CREATE2, flags, type(BellowsHook).creationCode, args);

        BellowsHook hook = new BellowsHook{salt: salt}(manager, me, p, halfWidth);
        require(address(hook) == hookAddr, "hook address mismatch");

        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(a0),
            currency1: Currency.wrap(a1),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });

        manager.initialize(key, TickMath.getSqrtPriceAtTick(0));
        hook.bind(key);

        // Demo swap router, so the UI can push real one-sided flow on testnet.
        PoolSwapTest swapRouter = new PoolSwapTest(manager);

        // Seed the deployer so the demo can deposit straight away.
        t0.mint(me, 1_000e18);
        t1.mint(me, 1_000_000e6);

        vm.stopBroadcast();

        console.log("hook       ", address(hook));
        console.log("currency0  ", a0);
        console.log("currency1  ", a1);
        console.log("swapRouter ", address(swapRouter));
        console.log("curator    ", me);
    }
}
