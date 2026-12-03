// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console} from "forge-std/Script.sol";
import {PoolManager} from "v4-core/src/PoolManager.sol";
import {PoolKey} from "v4-core/src/types/PoolKey.sol";
import {Currency} from "v4-core/src/types/Currency.sol";
import {IHooks} from "v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "v4-core/src/libraries/Hooks.sol";
import {TickMath} from "v4-core/src/libraries/TickMath.sol";
import {PoolSwapTest} from "v4-core/src/test/PoolSwapTest.sol";
import {HookMiner} from "v4-periphery/src/utils/HookMiner.sol";
import {BellowsHook} from "../src/BellowsHook.sol";
import {TestToken} from "../src/mocks/TestToken.sol";

/// @notice Seed a pool and a demo trader on a disposable local Anvil chain.
contract DeployDemo is Script {
    address constant CREATE2 = 0x4e59b44847b379578588920cA78FbF26c0B4956C;

    function run() external {
        require(block.chainid == 31337, "local demo chain only");
        address trader = msg.sender;
        vm.startBroadcast(trader);

        PoolManager manager = new PoolManager(trader);
        TestToken tokenA = new TestToken("Demo token A", "dA", 18);
        TestToken tokenB = new TestToken("Demo token B", "dB", 18);
        (TestToken token0, TestToken token1) = address(tokenA) < address(tokenB) ? (tokenA, tokenB) : (tokenB, tokenA);
        BellowsHook hook = _deployHook(manager, trader);
        PoolKey memory key =
            PoolKey(Currency.wrap(address(token0)), Currency.wrap(address(token1)), 3000, 60, IHooks(address(hook)));
        manager.initialize(key, TickMath.getSqrtPriceAtTick(0));
        hook.bind(key);

        PoolSwapTest router = new PoolSwapTest(manager);
        _fundToken(token0, trader, hook, router);
        _fundToken(token1, trader, hook, router);
        hook.deposit(10 ether, 10 ether);
        vm.stopBroadcast();

        console.log("BELLOWS_HOOK", address(hook));
        console.log("BELLOWS_ROUTER", address(router));
        console.log("BELLOWS_TOKEN0", address(token0));
        console.log("BELLOWS_TOKEN1", address(token1));
    }

    function _deployHook(PoolManager manager, address trader) private returns (BellowsHook hook) {
        BellowsHook.Params memory params = BellowsHook.Params(10, 5000, 7600, 2400, 30, 0);
        int24 halfWidth = 10;
        uint160 flags = uint160(Hooks.BEFORE_ADD_LIQUIDITY_FLAG | Hooks.AFTER_SWAP_FLAG);
        bytes memory args = abi.encode(manager, trader, params, halfWidth);
        (address expected, bytes32 salt) = HookMiner.find(CREATE2, flags, type(BellowsHook).creationCode, args);
        hook = new BellowsHook{salt: salt}(manager, trader, params, halfWidth);
        require(address(hook) == expected, "hook address mismatch");
    }

    function _fundToken(TestToken token, address trader, BellowsHook hook, PoolSwapTest router) private {
        token.mint(trader, 100 ether);
        // Idle inventory lets the vault restore full depth at the new price in this scenario.
        token.mint(address(hook), 2 ether);
        token.approve(address(hook), 10 ether);
        token.approve(address(router), type(uint256).max);
    }
}
