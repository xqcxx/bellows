# How Bellows reads against the criteria

| Criterion | Weight | The case |
| --- | --- | --- |
| **Original idea** | 30% | Bellows uses swap direction and size to thin one side while leaving the other at its target. A price based recenter moves the range around a new midpoint. |
| **Unique execution** | 25% | Two positions sit on either side of a fixed mid tick. The hook updates its flow signal and can resize a position in `afterSwap`, within the same transaction. The vault checks its reserves before adding depth. |
| **Impact** | 20% | Liquidity providers can opt into a strategy that aims to reduce their exposure to one-sided flow. Curators define the strategy at deployment. |
| **Functionality** | 15% | The frontend demo runs against a real Uniswap v4 pool on local Anvil. The Foundry suite covers the pullback, cooldown, deferred and successful reopening, deposits, withdrawals, and the high-water fee. |
| **Presentation** | 10% | The walkthrough shows the depth chart changing after confirmed swaps and displays the hook's events. See [the recording guide](DEMO.md). |

## The one-liner

> Bellows is a Uniswap v4 hook that reduces depth on the side traders are taking, then restores it
> when flow balances, the cooldown ends, and reserves cover the resize.

## Questions judges will ask, and the answers

**"Isn't this just dynamic fees?"**
A fee changes the cost of a swap. Bellows changes the amount of liquidity available on one side.

**"Can't someone spoof the flow?"**
Traders can influence the signal. The current implementation measures the requested swap size, so
partial fills can affect it differently from their executed size. The window and trigger affect
how quickly the hook reacts.

**"What if price runs while a side is pulled?"**
The vault may need a different mix of tokens to reopen at the new price. It defers the resize if
reserves cannot cover it. See [the architecture notes](ARCHITECTURE.md#known-risks).

**"Why should an LP trust the curator?"**
They cannot withdraw your funds — there is no path in the contract. They cannot change the rules —
the six numbers are set in the constructor. They only get paid above a high-water mark.
