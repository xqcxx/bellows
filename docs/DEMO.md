# Bellows demo video script

**Target: 4 minutes 30 seconds. Maximum: 5 minutes.** Read only the quoted lines aloud. Use all 12 slides in [`Bellows-Pitch.pptx`](Bellows-Pitch.pptx), then switch to the live walkthrough.

## Before recording (silent)

Run `./scripts/demo.sh` from the repository root. Open `http://127.0.0.1:3001/demo`. Rehearse the three buttons, then click **Reset demo**. Check that both sides show **100% of target** and there are no confirmed swaps. Keep the terminal running. Have the deck in presentation mode and the browser ready to switch to. The walkthrough uses a local Anvil chain and a real Uniswap v4 pool; it needs no wallet or testnet funds.

## Say this, slide by slide

| Time | On screen and action | Exact narration |
| --- | --- | --- |
| 0:00–0:12 | **Slide 1 — Liquidity that flinches.** | “Bellows is a Uniswap v4 hook that pulls liquidity away from the side traders are taking, then restores it when flow settles.” |
| 0:12–0:27 | **Slide 2 — The problem.** | “One-sided trading can leave liquidity providers repeatedly filling at a stale price. Market makers respond by reducing their quotes on the side being hit. Bellows brings that reflex on chain.” |
| 0:27–0:41 | **Slide 3 — The gap.** | “Recentring follows price and moves a liquidity range. Bellows instead reads swap flow and changes one side’s depth inside the swap that crosses its trigger.” |
| 0:41–0:49 | **Slide 4 — Listen to the pool.** | “The pool’s own swaps provide the signal. There is no external price oracle, keeper, or off-chain bot.” |
| 0:49–1:03 | **Slide 5 — The shape.** | “When flow is balanced, both sides are fully open. When buyers keep taking the sell side, Bellows thins that side to its configured floor while leaving the buy side open.” |
| 1:03–1:19 | **Slide 6 — Four moves.** | “The hook reads each swap, pulls back when imbalance passes the trigger, holds that shape during a cooldown, and reopens when flow balances and the vault can fund the move.” |
| 1:19–1:34 | **Slide 7 — Inside the hook.** | “The hook and vault are one contract. Two positions sit on either side of a fixed mid tick, so each side can change independently. Resizing happens inside the pool manager’s transaction.” |
| 1:34–1:48 | **Slide 8 — Six numbers.** | “Before anyone deposits, the curator fixes six parameters: the flow window, trigger, maximum pull, minimum depth, cooldown, and fee. They cannot change them after deployment.” |
| 1:48–2:01 | **Slide 9 — Curator powers.** | “The curator sets the strategy and can earn a fee on gains above a high-water mark. They have no path to withdraw depositors’ tokens or pull depth below the floor.” |
| 2:01–2:13 | **Slide 10 — The app.** | “The app includes vault, position, and curator views. For this video, I’ll use the local walkthrough, which sends real swaps to a fresh Uniswap v4 pool on Anvil.” |
| 2:13–2:25 | **Slide 11 — Why it matters.** | “Bellows gives LPs an opt-in response to one-sided flow and gives curators a strategy they can publish as fixed on-chain rules. This is a Hookathon prototype, demonstrated locally.” |
| 2:25–2:35 | **Slide 12 — Make it flinch.** | “The public repo includes this demo launcher and Foundry tests, so you can reproduce the behavior yourself. Now let’s watch the hook react.” |
| 2:35–2:49 | Switch to `http://127.0.0.1:3001/demo`. Point to both depth bars and **Confirmed swaps: 0**. | “This is the live local pool. Both buy and sell depth start at one hundred percent, and there are no swap receipts yet.” |
| 2:49–3:20 | Click **Push buy flow**. Wait for completion. Point to **Sell side pulled back**, sell depth near **24%**, buy depth **100%**, and a **Flinched** receipt. | “I’m sending five buy swaps. The confirmed receipts appear below. Once the flow crosses the trigger, Bellows emits Flinched: sell depth falls to roughly twenty-four percent of target, while buy depth stays at one hundred percent.” |
| 3:20–3:41 | Click **Sell during cooldown**. Wait for completion. Point to the changed imbalance, unchanged depth, and cooldown value. | “Now I send a sell. It brings the measured imbalance back inside the trigger, but the sell side remains pulled back. The cooldown prevents the hook from changing shape on every trade.” |
| 3:41–4:12 | Click **Advance cooldown and sell**. Wait for completion. Point to both sides at **100%** and the **Reopened** receipt. | “For the demo, this button advances the local chain’s clock past the cooldown and sends another sell. Flow is balanced, and the vault has enough idle tokens to fund reopening. Bellows emits Reopened and restores both sides to target depth.” |
| 4:12–4:30 | Point to the hook address, then show the repository URL or return to slide 12. | “These are mined swaps and hook events. The address here is the deployed local hook. You can run the same walkthrough with the demo script, or run the Foundry tests in the public repository. That’s Bellows.” |

## Recording notes (silent)

- Wait after each click until the button returns to its normal label and the receipt appears. The time cues include that wait.
- Keep the depth chart, controls, and confirmed swaps visible together. The landing-page flow simulator is illustrative; this `/demo` page sends actual local transactions.
- Unichain Sepolia is the intended deployment network. This recording runs on **local Anvil**; there is no Unichain testnet deployment yet.
- The existing `Bellows-UHI11-Demo.mp4` was recorded from the previous script. Replace that file and the externally submitted video link if this recording becomes the submission video.
