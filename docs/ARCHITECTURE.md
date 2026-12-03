# Architecture

## One contract

`BellowsHook` is the hook *and* the vault. Keeping them in one contract means the resize can happen
inside the swap's own lock, with no cross-contract dance and no second transaction.

```
          deposit / withdraw                     swap
LP ──────────────────────────► BellowsHook ◄──────────────── trader
                                   │  │
                      shares       │  │  afterSwap: read flow, resize a side
                                   ▼  ▼
                              PoolManager (v4)
```

## Positions

Liquidity sits in two ranges either side of a mid tick, fixed at `bind()`:

| Position  | Range                   | Holds   | Serves          |
| --------- | ----------------------- | ------- | --------------- |
| Buy side  | `[tickLower, tickMid]`  | token1  | people selling  |
| Sell side | `[tickMid, tickUpper]`  | token0  | people buying   |

Splitting the position this way is what makes an asymmetric answer possible: a single range can only
be moved or resized as a whole, so it cannot favour one side.

## The flow meter

`FlowMeter` keeps two exponentially weighted averages of the requested swap size, one signed and
one absolute. It uses `alpha = 2 / (window + 1)`.

```
imbalanceBps = net / gross * 10_000      // -10_000 all sells … +10_000 all buys
```

The meter uses data from the pool's swap callback and needs no oracle or ring buffer.

## The flinch path (`_afterSwap`)

```
update the meter with this swap (zeroForOne = sell flow)
if no shares yet            -> return
if within cooldown          -> return
imb >= +trigger             -> want = Sell   (buyers are taking our asks)
imb <= -trigger             -> want = Buy
otherwise                   -> want = None
if want == current shape    -> return
if reserves cannot fund the resize -> keep depth and let the swap settle
apply the shape and start the cooldown
```

`_applyShape` checks available reserves and the expected proceeds of any liquidity removal.
It removes liquidity before adding any. The kept fraction is `10_000 - min(maxPull, 10_000 - floor)`.

## Settlement

Every `modifyLiquidity` returns a delta that must be settled in the same lock. `_settle` pays what is
owed from the hook's own balances and takes what is due back to the hook. Idle tokens between moves
are intentional: they are the ammunition for the next reopen.

## Shares and the fee

- Share price is tracked as **liquidity per share** = `(targetBuy + targetSell) / totalShares`.
- `compound()` can put idle vault tokens back to work as liquidity. The current implementation
  does not collect accrued fees from a position with a zero liquidity change.
- `collectFee()` mints the curator shares worth `feeBps` of the gain above the high-water mark.
  No gain, no fee — a flat market pays the curator nothing.

## Guarantees

| Guarantee                     | Enforced by                                             |
| ----------------------------- | ------------------------------------------------------- |
| Curator cannot take funds     | no transfer path to the curator; withdraw pays `msg.sender` |
| Curator cannot change the rules| params are set in the constructor, never written again  |
| Pull respects the depth floor | The hook caps each pull using `floorBps` and `maxPullBps` |
| No whipsaw                    | `cooldown` gates every move                             |
| Shape stays the curator's     | `beforeAddLiquidity` reverts for anyone but the vault   |

## Known risks

- **Reopen slippage.** If price moved far while a side was pulled, the tokens pulled out may not buy
  back the same liquidity. The hook leaves depth as it is when reserves cannot cover a resize, and
  checks again on the next swap. The swap can still settle while depth is reduced.
- **Flow manipulation.** The prototype measures the signed size requested by each swap. This can
  differ from the executed amount on partial fills. The window and trigger affect sensitivity to
  the signal.
- **Fixed mid tick.** The mid is set at `bind()`. A large sustained move leaves the shape off-centre;
  a v2 would re-centre on compound.
- **Gas.** A flinch adds two `modifyLiquidity` calls to one swap in the window, not to every swap —
  the cooldown is also a gas budget.

## Test coverage

`contracts/test/BellowsHook.t.sol` covers: deposits open both sides, direct LPing is blocked,
one-sided buy flow pulls the sell side only, the cooldown blocks a second move, a resize with
insufficient reserves is deferred, funded reopening restores both sides, withdraw returns tokens,
and no fee is taken at the high-water mark.
