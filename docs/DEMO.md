# Demo video — 2 minutes

Judging weights **Original Idea (30%)**, **Unique Execution (25%)**, **Impact (20%)**,
**Functionality (15%)**, **Presentation (10%)**. This script spends its time in that order, and the
middle 60 seconds is a live screen recording — not slides.

## Before you record

- `make deploy` done, `.env.local` filled, `npm run dev` running.
- Wallet funded from the faucet, already connected, already deposited once.
- Browser at 1440×900, zoom 100%, dark room, no notifications.
- Have the vault page and a terminal with `cast logs` side by side if you want the on-chain proof.

## The script

**0:00 – 0:18 — The problem (hook them with a claim, not a logo)**

> "LPs don't lose to volatility. They lose to one-sided flow. When informed traders push one
> direction, your liquidity keeps filling the losing side at a stale price. Every rebalancing hook
> out there reacts to price — after the damage. Market makers do something else: they pull the side
> being hit."

*Screen: the landing page hero. Nothing else.*

**0:18 – 0:30 — The idea**

> "Bellows is a Uniswap v4 hook that gives on-chain LPs that same reflex. It reads the pool's own
> swap flow, pulls depth off the side being taken, and puts it back when flow evens out. No oracle.
> No keeper. No off-chain bot."

*Screen: click through the four cards — Read, Pull back, Hold, Open up.*

**0:30 – 1:20 — The live demo (the heart of it)**

> "Here's a live vault on Unichain Sepolia. Both sides are full, flow is even."

*Screen: vault page. Point at the depth chart and the "Open" pill.*

> "I'll push real swaps one way — buying, over and over."

*Click **Buy swaps** three or four times. Wait for the receipts.*

> "Flow crosses the curator's trigger, and in the same swap that crossed it, the hook pulled the
> sell side down to its floor. The buy side is untouched. That's the hook deciding inside
> afterSwap — the trade that would have picked us off is the trade that moved the quote."

*Screen: the sell side is dim and short; the pill reads "Pulled back".*

> "It holds through the cooldown so one whale can't whipsaw it. Now I push the other way."

*Click **Sell swaps** a few times.*

> "Flow evens out, and depth goes straight back on."

*Screen: both sides full again.*

**1:20 – 1:40 — Why it is safe to use**

> "The curator sets six numbers — window, trigger, max pull, floor, cooldown, fee — in the
> constructor, before anyone deposits. The hook rejects anything outside them. They can shape your
> liquidity. They can never move it. And the fee only pays on a new high."

*Screen: the six numbers panel, then the curate page.*

**1:40 – 2:00 — Impact and close**

> "Passive LPs have been the slowest player at the table since AMMs existed. Bellows is the first
> hook that answers flow instead of price, and it does it in one contract, in one transaction, on
> Unichain. Liquidity that flinches."

*Screen: landing hero again, then the repo URL on screen for two seconds.*

## What must be visible on screen at least once

- The depth chart changing **while** a swap confirms.
- The state pill flipping from Open to Pulled back and back.
- The six numbers, so the guardrail story is believable.
- The contract address, so it is clear this is deployed and not a mock.

## Recording notes

- Record at 1080p, speak over it afterwards if your live take rambles.
- Cut the dead air while transactions mine — jump cuts are fine, but never cut the moment the chart
  moves; that is the whole demo.
- No music under the live section. Let the claim land.
