# Bellows

**Liquidity that flinches.** A Uniswap v4 hook that pulls depth off the side flow is taking, then
puts it back when flow evens out.

Built for the **UHI11 Hookathon — Active Management & Curation**. Testnet build on Unichain Sepolia.

---

## The idea in one paragraph

LPs do not lose to volatility. They lose to **one-sided flow**: when informed traders push one way,
your in-range liquidity keeps filling the losing side at a stale price. Off-chain market makers
answer this by pulling the side being hit, within milliseconds. On-chain LPs never had a way to
express that reflex. Bellows gives them one — inside the pool, with no oracle and no keeper. The
hook reads the pool's own swap flow in `afterSwap`, shrinks depth on the side being taken, holds
through a cooldown, and reopens as flow balances.

Every rebalancing hook out there reacts to **price**. Bellows reacts to **who is trading, and which
way** — and its answer is asymmetric, which a recentered range can never be.

## Repo

```
contracts/   Foundry — the hook, the vault, deploy script, tests
frontend/    Next.js app — landing page + the four app routes
docs/        Architecture, pitch deck, demo script
```

## Quick start

### 1. Contracts

```bash
cd contracts
cp .env.example .env          # add PRIVATE_KEY, check POOL_MANAGER
make install                  # forge-std + v4-periphery (pulls v4-core)
make build
make test
make deploy                   # prints hook, tokens and swap router addresses
```

`make deploy` also deploys two faucet tokens and a demo swap router, so judges can try the whole
thing without hunting for testnet liquidity.

### 2. Frontend

```bash
cd frontend
cp .env.local.example .env.local   # paste the addresses the deploy printed
npm install
npm run dev                        # http://localhost:3000
```

## Try it in 60 seconds

1. Connect a wallet on Unichain Sepolia.
2. Open the vault → hit **faucet** on both tokens.
3. Deposit. You get shares; the hook opens both sides of the shape.
4. Press **Approve router**, then **Buy swaps** three or four times.
5. Watch the sell side collapse to the floor and the pill flip to **Pulled back**.
6. Press **Sell swaps** until flow evens out — depth comes back on.

## How it works

| Step           | Where                | What happens                                                      |
| -------------- | -------------------- | ----------------------------------------------------------------- |
| Read           | `_afterSwap`         | EWMA of signed swap size over the curator's window                 |
| Pull back      | `_applyShape`        | The side being taken shrinks to the floor, the other stays full    |
| Hold           | `cooldown`           | One whale swap cannot whipsaw the position                         |
| Open up        | `_applyShape(None)`  | Imbalance falls under the trigger, the shape is restored           |

Liquidity lives in two positions around a mid tick: the **buy side** below (quote) and the **sell
side** above (base). Because `afterSwap` runs inside the manager's lock, the hook resizes in place —
no second transaction, no keeper, no oracle.

### The six numbers

The curator sets them in the constructor, so they are fixed before anyone deposits and the hook
rejects anything outside them.

| Number     | Meaning                                  |
| ---------- | ---------------------------------------- |
| `window`   | swaps in the rolling view                |
| `trigger`  | imbalance that counts as one-sided       |
| `maxPull`  | most depth that may come off a side      |
| `floor`    | depth that always stays quoted           |
| `cooldown` | seconds between moves                    |
| `fee`      | curator's cut, on new highs only         |

The curator can shape your liquidity. They can never move it: `beforeAddLiquidity` forces all LPing
through the vault, and withdrawals only ever pay the caller.

## What is deliberately out of scope for the hackathon

- Shares are an internal ledger, not a transferable ERC20.
- ERC20 pairs only; no native ETH path.
- One vault per hook deployment (the address carries the permission flags).
- `compound()` is permissionless but manual rather than automatic on every swap, to keep swap gas low.

## Docs

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — contracts, state, the flinch path, and the risks
- [`docs/DEMO.md`](docs/DEMO.md) — the 2-minute video script, shot by shot
- [`docs/Bellows-Pitch.pptx`](docs/Bellows-Pitch.pptx) — pitch deck

## Licence

MIT.
