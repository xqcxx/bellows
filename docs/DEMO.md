# Record the Bellows demo

The video uses the Bellows frontend and a real Uniswap v4 pool deployed on a disposable local
Anvil chain. Judges can run `make test` from `contracts/` after installing the dependencies.

[Watch the captioned demo](Bellows-UHI11-Demo.mp4) · [Download the project thumbnail](Bellows-UHI11-Thumbnail.png)

## Start and rehearse

From the repository root, with Foundry and Node.js installed:

```bash
./scripts/demo.sh
```

Open [the walkthrough](http://127.0.0.1:3001/demo). The script installs missing dependencies,
seeds the vault with deposits and idle demo tokens, and starts both servers. No wallet extension
or testnet funds are needed. The chart reads the hook's live and target depth, and the activity
panel shows mined swap transactions and the hook events they emitted.

Click through the three actions once, then use **Reset demo** before recording. Keep the terminal
running while you record. Press **Ctrl+C** there when finished.

## Two-minute recording

| Time | On screen | What to say |
| --- | --- | --- |
| 0:00–0:20 | Both sides open at full depth | When traders keep taking one side of a pool, liquidity providers can keep filling at a price that is getting stale. Bellows manages each side separately, so the hook can reduce exposure on the side being taken. |
| 0:20–0:50 | Click **Push buy flow**. Show the sell side at 24%, the buy side at 100%, and the `Flinched` receipt. | These are swaps through an actual Uniswap v4 pool on a local Anvil chain. The hook reads swap flow in `afterSwap`. It thins only the sell side while leaving the buy side at its target. |
| 0:50–1:10 | Click **Sell during cooldown**. Point to the imbalance and the unchanged depth. | Flow has moved inside the trigger, but the cooldown holds the current shape so it cannot flip back and forth on every trade. |
| 1:10–1:35 | Click **Advance cooldown and sell**. Show both sides at 100% and the `Reopened` receipt. | We advance time on the local chain for the demo. The next sell keeps flow inside the trigger, and the vault has enough idle tokens to restore both sides. If it were short, the resize would wait and the swap would still settle. |
| 1:35–2:00 | Point to the hook address and show the public repo URL. | A range recenter moves the liquidity range with price. Bellows uses the pool's own swap flow to resize one side around a fixed midpoint. The public repo includes the Foundry tests to reproduce the behavior. |

If recording a narrated version, use your own voice and keep the video under five minutes. Open
the uploaded link in a private browser window to check that judges can watch it.
