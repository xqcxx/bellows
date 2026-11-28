# How Bellows reads against the criteria

| Criterion | Weight | The case |
| --- | --- | --- |
| **Original idea** | 30% | Every active-management hook shipped so far reacts to **price**: recentre the range, widen it, auction the right to move it. Bellows reacts to **order flow direction** and answers **asymmetrically** — it thins one side while leaving the other rich. That is what a real market maker does about adverse selection, and we have not found it in a v4 hook. |
| **Unique execution** | 25% | Two positions either side of a mid tick, resized inside `afterSwap` within the manager's own lock — one transaction, no keeper, no oracle, no signed message. The signal is an EWMA of the pool's own flow in a single storage slot, so spoofing it costs the swap fee every time. Hook and vault are one contract so the resize is funded by what was just pulled. |
| **Impact** | 20% | Adverse selection is the main reason passive LPing underperforms holding. A reflex that any LP can opt into with a deposit, and any curator can publish as six fixed numbers, pushes that cost down without asking LPs to trust anyone with custody. |
| **Functionality** | 15% | Deployed on Unichain Sepolia with faucet tokens and a demo swap router, so a judge can make it flinch in under a minute. Foundry tests cover the flinch, the cooldown, the reopen, deposits, withdrawals and the high-water fee. |
| **Presentation** | 10% | One claim — *liquidity that flinches* — and a demo where the chart moves on-chain while you watch. See `DEMO.md`. |

## The one-liner

> Bellows is a Uniswap v4 hook that pulls your liquidity off the side being picked off, then puts it
> back when flow evens out.

## Questions judges will ask, and the answers

**"Isn't this just dynamic fees?"**
A dynamic fee charges everyone more. This keeps the good side cheap and makes the toxic side thin.
Depth and price are different levers, and the one that hurts an informed trader is depth.

**"Can't someone spoof the flow?"**
They can push flow one way to thin that side, but they pay the pool fee on every push, and then they
are trading against a side the curator deliberately left rich. The window and trigger are the
curator's lever: wider window, dearer attack.

**"What if price runs while a side is pulled?"**
The floor keeps depth quoted, the cooldown bounds how often the shape moves, and the vault still
holds both tokens. The risk is reopen slippage, which is documented in `ARCHITECTURE.md`.

**"Why should an LP trust the curator?"**
They cannot withdraw your funds — there is no path in the contract. They cannot change the rules —
the six numbers are set in the constructor. They only get paid above a high-water mark.
