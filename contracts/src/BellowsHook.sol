// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {BaseHook} from "v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "v4-core/src/interfaces/IPoolManager.sol";
import {IUnlockCallback} from "v4-core/src/interfaces/callback/IUnlockCallback.sol";
import {IERC20Minimal} from "v4-core/src/interfaces/external/IERC20Minimal.sol";
import {PoolKey} from "v4-core/src/types/PoolKey.sol";
import {PoolId} from "v4-core/src/types/PoolId.sol";
import {BalanceDelta, BalanceDeltaLibrary} from "v4-core/src/types/BalanceDelta.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "v4-core/src/types/BeforeSwapDelta.sol";
import {Currency} from "v4-core/src/types/Currency.sol";
import {SwapParams, ModifyLiquidityParams} from "v4-core/src/types/PoolOperation.sol";
import {StateLibrary} from "v4-core/src/libraries/StateLibrary.sol";
import {SafeCast} from "v4-core/src/libraries/SafeCast.sol";
import {SqrtPriceMath} from "v4-core/src/libraries/SqrtPriceMath.sol";
import {TickMath} from "v4-core/src/libraries/TickMath.sol";
import {CurrencySettler} from "v4-core/test/utils/CurrencySettler.sol";
import {LiquidityAmounts} from "v4-core/test/utils/LiquidityAmounts.sol";

import {FlowMeter} from "./libraries/FlowMeter.sol";

/// @title Bellows
/// @notice A curated LP vault that pulls depth off the side flow is taking, then puts it back.
/// @dev The vault owns the liquidity. Two positions sit either side of a mid tick: the buy side
///      below (quote) and the sell side above (base). afterSwap reads the pool's own flow and
///      resizes one side. No oracle, no keeper.
contract BellowsHook is BaseHook, IUnlockCallback {
    using StateLibrary for IPoolManager;
    using CurrencySettler for Currency;
    using BalanceDeltaLibrary for BalanceDelta;
    using FlowMeter for FlowMeter.Meter;
    using SafeCast for int256;

    /* ------------------------------------------------------------ types */

    enum Side {
        None, // both sides open
        Buy, // buy side pulled back
        Sell // sell side pulled back
    }

    /// @notice The six numbers. Set once at deploy, never changed.
    struct Params {
        uint32 window; // swaps in the rolling view
        uint16 triggerBps; // imbalance that counts as one-sided
        uint16 maxPullBps; // most depth we may take off a side
        uint16 floorBps; // depth that always stays live
        uint32 cooldown; // seconds between moves
        uint16 feeBps; // curator cut, charged on new highs only
    }

    enum Action {
        Deposit,
        Withdraw,
        Compound
    }

    struct CallbackData {
        Action action;
        address user;
        uint256 a; // deposit: amount0 | withdraw: shares
        uint256 b; // deposit: amount1
    }

    /* ------------------------------------------------------------ errors */

    error NotCurator();
    error AlreadyBound();
    error NotBound();
    error DirectLiquidity();
    error ZeroDeposit();
    error ZeroShares();
    error BadParams();
    error NativeNotSupported();

    /* ------------------------------------------------------------ events */

    event Bound(PoolId indexed id, int24 tickLower, int24 tickMid, int24 tickUpper);
    event Deposited(address indexed who, uint256 shares, uint256 amount0, uint256 amount1);
    event Withdrawn(address indexed who, uint256 shares, uint256 amount0, uint256 amount1);
    event Flinched(Side side, int256 imbalanceBps, uint128 liveBuy, uint128 liveSell);
    event Reopened(int256 imbalanceBps, uint128 liveBuy, uint128 liveSell);
    event Compounded(uint128 targetBuy, uint128 targetSell);
    event FeeTaken(address indexed curator, uint256 shares, uint256 liquidityPerShare);

    /* ------------------------------------------------------------ storage */

    address public immutable curator;
    Params public params;

    PoolKey public key;
    PoolId public poolId;
    bool public bound;

    int24 public tickLower;
    int24 public tickMid;
    int24 public tickUpper;
    int24 public immutable halfWidth; // ticks either side of mid

    /// @dev full-size liquidity per side; what we return to when flow evens out.
    uint128 public targetBuy;
    uint128 public targetSell;
    /// @dev what is actually in the pool right now.
    uint128 public liveBuy;
    uint128 public liveSell;

    Side public pulled;
    uint256 public lastMoveAt;
    FlowMeter.Meter private meter;

    // Shares are a plain internal ledger for the MVP: not transferable, no ERC20 surface.
    mapping(address => uint256) public sharesOf;
    uint256 public totalShares;
    uint256 public hwmLiquidityPerShare; // high-water mark, WAD

    uint256 private constant WAD = 1e18;
    uint256 private constant BPS = 10_000;

    /* ------------------------------------------------------------ setup */

    constructor(IPoolManager _poolManager, address _curator, Params memory _params, int24 _halfWidth)
        BaseHook(_poolManager)
    {
        if (_params.floorBps > BPS || _params.maxPullBps > BPS || _params.feeBps > BPS) revert BadParams();
        if (_params.triggerBps == 0 || _params.window == 0 || _halfWidth <= 0) revert BadParams();

        curator = _curator;
        params = _params;
        halfWidth = _halfWidth;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory) {
        return Hooks.Permissions({
            beforeInitialize: false,
            afterInitialize: false,
            beforeAddLiquidity: true, // only the vault may add
            afterAddLiquidity: false,
            beforeRemoveLiquidity: false,
            afterRemoveLiquidity: false,
            beforeSwap: false,
            afterSwap: true, // read flow, resize a side
            beforeDonate: false,
            afterDonate: false,
            beforeSwapReturnDelta: false,
            afterSwapReturnDelta: false,
            afterAddLiquidityReturnDelta: false,
            afterRemoveLiquidityReturnDelta: false
        });
    }

    /// @notice Bind the vault to its pool. Curator only, once.
    function bind(PoolKey calldata _key) external {
        if (msg.sender != curator) revert NotCurator();
        if (bound) revert AlreadyBound();
        if (Currency.unwrap(_key.currency0) == address(0)) revert NativeNotSupported();

        key = _key;
        poolId = _key.toId();
        bound = true;

        (, int24 tick,,) = poolManager.getSlot0(poolId);
        int24 spacing = _key.tickSpacing;
        int24 mid = (tick / spacing) * spacing;

        tickMid = mid;
        tickLower = mid - halfWidth * spacing;
        tickUpper = mid + halfWidth * spacing;

        emit Bound(poolId, tickLower, tickMid, tickUpper);
    }

    /* ------------------------------------------------------------ hooks */

    /// @dev Everyone LPs through the vault, so the shape stays the curator's.
    function _beforeAddLiquidity(address sender, PoolKey calldata, ModifyLiquidityParams calldata, bytes calldata)
        internal
        view
        override
        returns (bytes4)
    {
        if (sender != address(this)) revert DirectLiquidity();
        return BaseHook.beforeAddLiquidity.selector;
    }

    /// @dev The whole mechanic. Runs inside the manager's lock, so we can resize in place.
    function _afterSwap(address, PoolKey calldata _key, SwapParams calldata sp, BalanceDelta, bytes calldata)
        internal
        override
        returns (bytes4, int128)
    {
        if (!bound || PoolId.unwrap(_key.toId()) != PoolId.unwrap(poolId)) {
            return (BaseHook.afterSwap.selector, 0);
        }

        // zeroForOne: trader sells token0, taking our buy side. Otherwise they take the sell side.
        int256 size = sp.amountSpecified < 0 ? -sp.amountSpecified : sp.amountSpecified;
        meter.update(sp.zeroForOne ? -size : size, params.window);

        if (totalShares == 0) return (BaseHook.afterSwap.selector, 0);
        if (block.timestamp < lastMoveAt + params.cooldown) return (BaseHook.afterSwap.selector, 0);

        int256 imb = meter.imbalanceBps();
        Side want = Side.None;
        if (imb >= int256(uint256(params.triggerBps))) want = Side.Sell;
        else if (imb <= -int256(uint256(params.triggerBps))) want = Side.Buy;

        if (want == pulled) return (BaseHook.afterSwap.selector, 0);

        if (!_applyShape(want)) return (BaseHook.afterSwap.selector, 0);
        lastMoveAt = block.timestamp;

        if (want == Side.None) emit Reopened(imb, liveBuy, liveSell);
        else emit Flinched(want, imb, liveBuy, liveSell);

        return (BaseHook.afterSwap.selector, 0);
    }

    /* ------------------------------------------------------------ shape */

    /// @dev How much of a side stays live when it is the one being taken.
    function _keptBps() internal view returns (uint256) {
        uint256 pull = params.maxPullBps;
        uint256 maxPull = BPS - params.floorBps;
        if (pull > maxPull) pull = maxPull; // the floor always wins
        return BPS - pull;
    }

    function _applyShape(Side want) internal returns (bool) {
        uint256 kept = _keptBps();

        uint128 wantBuy = targetBuy;
        uint128 wantSell = targetSell;
        if (want == Side.Buy) wantBuy = uint128((uint256(targetBuy) * kept) / BPS);
        if (want == Side.Sell) wantSell = uint128((uint256(targetSell) * kept) / BPS);

        int256 buyChange = int256(uint256(wantBuy)) - int256(uint256(liveBuy));
        int256 sellChange = int256(uint256(wantSell)) - int256(uint256(liveSell));
        if ((buyChange > 0 || sellChange > 0) && !_canFundShape(buyChange, sellChange)) return false;

        // Remove liquidity first so its proceeds are available for additions.
        if (buyChange < 0) _move(tickLower, tickMid, buyChange);
        if (sellChange < 0) _move(tickMid, tickUpper, sellChange);
        if (buyChange > 0) _move(tickLower, tickMid, buyChange);
        if (sellChange > 0) _move(tickMid, tickUpper, sellChange);

        liveBuy = wantBuy;
        liveSell = wantSell;
        pulled = want;
        return true;
    }

    /// @dev Check principal at the current price. Any fees collected by the move are extra reserves.
    function _canFundShape(int256 buyChange, int256 sellChange) internal view returns (bool) {
        (uint160 price,,,) = poolManager.getSlot0(poolId);
        uint160 lower = TickMath.getSqrtPriceAtTick(tickLower);
        uint160 mid = TickMath.getSqrtPriceAtTick(tickMid);
        uint160 upper = TickMath.getSqrtPriceAtTick(tickUpper);

        (int256 buy0, int256 buy1) = _rangeDelta(price, lower, mid, buyChange.toInt128());
        (int256 sell0, int256 sell1) = _rangeDelta(price, mid, upper, sellChange.toInt128());
        int256 net0 = buy0 + sell0;
        int256 net1 = buy1 + sell1;

        return (net0 >= 0 || _balance(key.currency0) >= uint256(-net0))
            && (net1 >= 0 || _balance(key.currency1) >= uint256(-net1));
    }

    function _rangeDelta(uint160 price, uint160 lower, uint160 upper, int128 liquidityChange)
        internal
        pure
        returns (int256 amount0, int256 amount1)
    {
        if (liquidityChange == 0) return (0, 0);
        if (price < lower) price = lower;
        if (price > upper) price = upper;
        amount0 = SqrtPriceMath.getAmount0Delta(price, upper, liquidityChange);
        amount1 = SqrtPriceMath.getAmount1Delta(lower, price, liquidityChange);
    }

    /// @dev One modifyLiquidity call, deltas settled against the hook's own balances.
    function _move(int24 lower, int24 upper, int256 delta) internal {
        if (delta == 0) return;

        (BalanceDelta callerDelta,) = poolManager.modifyLiquidity(
            key, ModifyLiquidityParams({tickLower: lower, tickUpper: upper, liquidityDelta: delta, salt: bytes32(0)}), ""
        );
        _settle(callerDelta);
    }

    function _settle(BalanceDelta delta) internal {
        int128 a0 = delta.amount0();
        int128 a1 = delta.amount1();

        if (a0 < 0) key.currency0.settle(poolManager, address(this), uint256(uint128(-a0)), false);
        if (a1 < 0) key.currency1.settle(poolManager, address(this), uint256(uint128(-a1)), false);
        if (a0 > 0) key.currency0.take(poolManager, address(this), uint256(uint128(a0)), false);
        if (a1 > 0) key.currency1.take(poolManager, address(this), uint256(uint128(a1)), false);
    }

    /* ------------------------------------------------------------ vault */

    /// @notice Put in two tokens, get shares. amount1 funds the buy side, amount0 the sell side.
    function deposit(uint256 amount0, uint256 amount1) external returns (uint256 shares) {
        if (!bound) revert NotBound();
        if (amount0 == 0 && amount1 == 0) revert ZeroDeposit();

        if (amount0 > 0) {
            IERC20Minimal(Currency.unwrap(key.currency0)).transferFrom(msg.sender, address(this), amount0);
        }
        if (amount1 > 0) {
            IERC20Minimal(Currency.unwrap(key.currency1)).transferFrom(msg.sender, address(this), amount1);
        }

        bytes memory res = poolManager.unlock(
            abi.encode(CallbackData({action: Action.Deposit, user: msg.sender, a: amount0, b: amount1}))
        );
        shares = abi.decode(res, (uint256));
        if (shares == 0) revert ZeroShares();

        sharesOf[msg.sender] += shares;
        totalShares += shares;
        if (hwmLiquidityPerShare == 0) hwmLiquidityPerShare = _liquidityPerShare();

        emit Deposited(msg.sender, shares, amount0, amount1);
    }

    /// @notice Burn shares, take your slice of both positions and of anything idle.
    function withdraw(uint256 shares) external returns (uint256 amount0, uint256 amount1) {
        if (shares == 0 || shares > sharesOf[msg.sender]) revert ZeroShares();

        sharesOf[msg.sender] -= shares;
        uint256 supply = totalShares;
        totalShares = supply - shares;

        bytes memory res =
            poolManager.unlock(abi.encode(CallbackData({action: Action.Withdraw, user: msg.sender, a: shares, b: supply})));
        (amount0, amount1) = abi.decode(res, (uint256, uint256));

        emit Withdrawn(msg.sender, shares, amount0, amount1);
    }

    /// @notice Put collected swap fees back to work. Anyone may call.
    function compound() external {
        if (!bound) revert NotBound();
        poolManager.unlock(abi.encode(CallbackData({action: Action.Compound, user: msg.sender, a: 0, b: 0})));
        emit Compounded(targetBuy, targetSell);
    }

    /* ------------------------------------------------------------ callback */

    function unlockCallback(bytes calldata raw) external override returns (bytes memory) {
        if (msg.sender != address(poolManager)) revert NotCurator();
        CallbackData memory d = abi.decode(raw, (CallbackData));

        if (d.action == Action.Deposit) return abi.encode(_doDeposit(d.a, d.b));
        if (d.action == Action.Withdraw) {
            (uint256 a0, uint256 a1) = _doWithdraw(d.user, d.a, d.b);
            return abi.encode(a0, a1);
        }
        _doCompound();
        return "";
    }

    function _doDeposit(uint256 amount0, uint256 amount1) internal returns (uint256 shares) {
        uint160 sqrtLower = TickMath.getSqrtPriceAtTick(tickLower);
        uint160 sqrtMid = TickMath.getSqrtPriceAtTick(tickMid);
        uint160 sqrtUpper = TickMath.getSqrtPriceAtTick(tickUpper);

        // Below mid the position is all token1; above mid it is all token0.
        uint128 addBuy = amount1 == 0 ? 0 : LiquidityAmounts.getLiquidityForAmount1(sqrtLower, sqrtMid, amount1);
        uint128 addSell = amount0 == 0 ? 0 : LiquidityAmounts.getLiquidityForAmount0(sqrtMid, sqrtUpper, amount0);

        uint256 added = uint256(addBuy) + uint256(addSell);
        uint256 before = uint256(targetBuy) + uint256(targetSell);
        shares = (totalShares == 0 || before == 0) ? added : (added * totalShares) / before;

        if (addBuy > 0) _move(tickLower, tickMid, int256(uint256(addBuy)));
        if (addSell > 0) _move(tickMid, tickUpper, int256(uint256(addSell)));

        targetBuy += addBuy;
        targetSell += addSell;
        liveBuy += addBuy;
        liveSell += addSell;
        pulled = Side.None; // next swap re-applies the shape
    }

    function _doWithdraw(address user, uint256 shares, uint256 supply)
        internal
        returns (uint256 amount0, uint256 amount1)
    {
        uint128 outBuy = uint128((uint256(liveBuy) * shares) / supply);
        uint128 outSell = uint128((uint256(liveSell) * shares) / supply);

        uint256 bal0Before = _balance(key.currency0);
        uint256 bal1Before = _balance(key.currency1);

        if (outBuy > 0) _move(tickLower, tickMid, -int256(uint256(outBuy)));
        if (outSell > 0) _move(tickMid, tickUpper, -int256(uint256(outSell)));

        // their slice of what was already idle, plus what we just pulled out
        amount0 = _balance(key.currency0) - bal0Before + (bal0Before * shares) / supply;
        amount1 = _balance(key.currency1) - bal1Before + (bal1Before * shares) / supply;

        targetBuy -= uint128((uint256(targetBuy) * shares) / supply);
        targetSell -= uint128((uint256(targetSell) * shares) / supply);
        liveBuy -= outBuy;
        liveSell -= outSell;

        if (amount0 > 0) IERC20Minimal(Currency.unwrap(key.currency0)).transfer(user, amount0);
        if (amount1 > 0) IERC20Minimal(Currency.unwrap(key.currency1)).transfer(user, amount1);
    }

    function _doCompound() internal {
        // A zero-delta poke collects fees owed on both positions.
        _move(tickLower, tickMid, 0);
        _move(tickMid, tickUpper, 0);

        uint256 idle0 = _balance(key.currency0);
        uint256 idle1 = _balance(key.currency1);
        if (idle0 == 0 && idle1 == 0) return;

        uint160 sqrtLower = TickMath.getSqrtPriceAtTick(tickLower);
        uint160 sqrtMid = TickMath.getSqrtPriceAtTick(tickMid);
        uint160 sqrtUpper = TickMath.getSqrtPriceAtTick(tickUpper);

        uint128 addBuy = idle1 == 0 ? 0 : LiquidityAmounts.getLiquidityForAmount1(sqrtLower, sqrtMid, idle1);
        uint128 addSell = idle0 == 0 ? 0 : LiquidityAmounts.getLiquidityForAmount0(sqrtMid, sqrtUpper, idle0);

        if (addBuy > 0) {
            _move(tickLower, tickMid, int256(uint256(addBuy)));
            targetBuy += addBuy;
            liveBuy += addBuy;
        }
        if (addSell > 0) {
            _move(tickMid, tickUpper, int256(uint256(addSell)));
            targetSell += addSell;
            liveSell += addSell;
        }
    }

    /* ------------------------------------------------------------ fee */

    /// @notice Curator's cut, only on a new high in liquidity per share. Paid in shares.
    function collectFee() external returns (uint256 minted) {
        if (msg.sender != curator) revert NotCurator();
        if (totalShares == 0) return 0;

        uint256 lps = _liquidityPerShare();
        if (lps <= hwmLiquidityPerShare) return 0;

        uint256 gain = ((lps - hwmLiquidityPerShare) * totalShares) / WAD; // in liquidity units
        uint256 feeL = (gain * params.feeBps) / BPS;
        uint256 total = uint256(targetBuy) + uint256(targetSell);
        if (feeL == 0 || feeL >= total) return 0;

        minted = (feeL * totalShares) / (total - feeL);
        sharesOf[curator] += minted;
        totalShares += minted;
        hwmLiquidityPerShare = _liquidityPerShare();

        emit FeeTaken(curator, minted, hwmLiquidityPerShare);
    }

    /* ------------------------------------------------------------ views */

    function _liquidityPerShare() internal view returns (uint256) {
        if (totalShares == 0) return 0;
        return ((uint256(targetBuy) + uint256(targetSell)) * WAD) / totalShares;
    }

    function _balance(Currency c) internal view returns (uint256) {
        return IERC20Minimal(Currency.unwrap(c)).balanceOf(address(this));
    }

    /// @notice Everything the UI needs in one call.
    function vaultState()
        external
        view
        returns (
            Side side,
            int256 imbalanceBps,
            uint128 _targetBuy,
            uint128 _targetSell,
            uint128 _liveBuy,
            uint128 _liveSell,
            uint256 _totalShares,
            uint256 nextMoveAt
        )
    {
        return (
            pulled,
            meter.imbalanceBps(),
            targetBuy,
            targetSell,
            liveBuy,
            liveSell,
            totalShares,
            lastMoveAt + params.cooldown
        );
    }

    function liquidityPerShare() external view returns (uint256) {
        return _liquidityPerShare();
    }

    function ticks() external view returns (int24, int24, int24) {
        return (tickLower, tickMid, tickUpper);
    }
}
