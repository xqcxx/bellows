// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test, console} from "forge-std/Test.sol";
import {Deployers} from "v4-core/test/utils/Deployers.sol";
import {IPoolManager} from "v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "v4-core/src/types/PoolKey.sol";
import {Currency} from "v4-core/src/types/Currency.sol";
import {IHooks} from "v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "v4-core/src/libraries/Hooks.sol";
import {TickMath} from "v4-core/src/libraries/TickMath.sol";
import {SwapParams} from "v4-core/src/types/PoolOperation.sol";
import {IERC20Minimal} from "v4-core/src/interfaces/external/IERC20Minimal.sol";

import {BellowsHook} from "../src/BellowsHook.sol";

contract BellowsHookTest is Test, Deployers {
    BellowsHook hook;
    address curator = address(this);
    address lp = address(0xBEEF);

    function setUp() public {
        deployFreshManagerAndRouters();
        (currency0, currency1) = deployMintAndApprove2Currencies();

        BellowsHook.Params memory p = BellowsHook.Params({
            window: 10,
            triggerBps: 5000,
            maxPullBps: 7600,
            floorBps: 2400,
            cooldown: 30,
            feeBps: 1000
        });

        uint160 flags = uint160(Hooks.BEFORE_ADD_LIQUIDITY_FLAG | Hooks.AFTER_SWAP_FLAG);
        deployCodeTo("BellowsHook.sol", abi.encode(manager, curator, p, int24(10)), address(flags));
        hook = BellowsHook(address(flags));

        key = PoolKey(currency0, currency1, 3000, 60, IHooks(address(hook)));
        manager.initialize(key, TickMath.getSqrtPriceAtTick(0));
        hook.bind(key);

        // fund an LP
        deal(Currency.unwrap(currency0), lp, 100e18);
        deal(Currency.unwrap(currency1), lp, 100e18);
        vm.startPrank(lp);
        IERC20Minimal(Currency.unwrap(currency0)).approve(address(hook), type(uint256).max);
        IERC20Minimal(Currency.unwrap(currency1)).approve(address(hook), type(uint256).max);
        vm.stopPrank();
    }

    function _deposit() internal returns (uint256 shares) {
        vm.prank(lp);
        shares = hook.deposit(10e18, 10e18);
    }

    function test_deposit_mints_shares_and_opens_both_sides() public {
        uint256 shares = _deposit();
        assertGt(shares, 0, "no shares");
        assertGt(hook.liveBuy(), 0, "no buy side");
        assertGt(hook.liveSell(), 0, "no sell side");
        assertEq(uint8(hook.pulled()), uint8(BellowsHook.Side.None));
    }

    function test_direct_liquidity_is_blocked() public {
        vm.expectRevert();
        modifyLiquidityRouter.modifyLiquidity(key, LIQUIDITY_PARAMS, "");
    }

    function test_one_sided_buy_flow_pulls_the_sell_side() public {
        _deposit();
        uint128 sellBefore = hook.liveSell();

        skip(31); // past the cooldown
        for (uint256 i; i < 5; i++) {
            swap(key, false, -0.1e18, ""); // buying token0, taking our sell side
        }

        assertLt(hook.liveSell(), sellBefore, "sell side did not pull back");
        assertEq(hook.liveBuy(), hook.targetBuy(), "buy side should stay full");
        assertEq(uint8(hook.pulled()), uint8(BellowsHook.Side.Sell));
    }

    function test_cooldown_blocks_a_second_move() public {
        _deposit();
        skip(31);
        for (uint256 i; i < 5; i++) {
            swap(key, false, -0.1e18, "");
        }
        uint256 movedAt = hook.lastMoveAt();

        for (uint256 i; i < 5; i++) {
            swap(key, true, -0.1e18, ""); // flow flips, but we are on cooldown
        }
        assertEq(hook.lastMoveAt(), movedAt, "moved during cooldown");
    }

    function _depositAndPullSellSide() internal {
        _deposit();
        skip(31);
        for (uint256 i; i < 5; i++) {
            swap(key, false, -0.1e18, "");
        }
        assertEq(uint8(hook.pulled()), uint8(BellowsHook.Side.Sell));
    }

    function test_reopen_waits_for_reserves_without_blocking_swaps() public {
        _depositAndPullSellSide();
        uint128 reducedDepth = hook.liveSell();
        uint256 movedAt = hook.lastMoveAt();

        skip(31);
        swap(key, true, -0.1e18, "");

        (, int256 imbalance,,,,,,) = hook.vaultState();
        assertGt(imbalance, -5000, "flow is still one-sided");
        assertLt(imbalance, 5000, "flow is still one-sided");
        assertEq(uint8(hook.pulled()), uint8(BellowsHook.Side.Sell), "unfunded resize changed the shape");
        assertEq(hook.liveSell(), reducedDepth, "unfunded resize changed sell depth");
        assertEq(hook.lastMoveAt(), movedAt, "deferred resize restarted cooldown");
    }

    function test_flow_evens_out_and_depth_reopens() public {
        _depositAndPullSellSide();
        skip(31);
        swap(key, true, -0.1e18, "");
        assertEq(uint8(hook.pulled()), uint8(BellowsHook.Side.Sell));

        // Supply the reserve shortfall at the new price, then let the next swap retry.
        assertTrue(IERC20Minimal(Currency.unwrap(currency1)).transfer(address(hook), 2e18));
        swap(key, true, -0.1e18, "");

        assertEq(uint8(hook.pulled()), uint8(BellowsHook.Side.None), "vault did not return to open");
        assertEq(hook.liveBuy(), hook.targetBuy(), "buy side did not return to full depth");
        assertEq(hook.liveSell(), hook.targetSell(), "sell side did not return to full depth");
    }

    function test_withdraw_returns_tokens() public {
        uint256 shares = _deposit();
        uint256 before0 = IERC20Minimal(Currency.unwrap(currency0)).balanceOf(lp);

        vm.prank(lp);
        hook.withdraw(shares);

        assertGt(IERC20Minimal(Currency.unwrap(currency0)).balanceOf(lp), before0, "nothing came back");
        assertEq(hook.sharesOf(lp), 0);
    }

    function test_fee_only_above_high_water() public {
        _deposit();
        vm.prank(curator);
        assertEq(hook.collectFee(), 0, "fee taken with no gain");
    }
}
