# Bellows

**Liquidity that flinches.** Bellows is a Uniswap v4 hook that reduces depth on the side traders
are taking. After a cooldown, it restores depth when flow balances and the vault can fund the move.

Built for the **UHI11 Hookathon — Active Management & Curation**.

---

## The idea in one paragraph

One-sided flow can leave liquidity providers filling trades at stale prices. Bellows tracks the
direction and size of swaps in `afterSwap`. When flow crosses a threshold, the hook reduces depth
on the affected side and keeps the other side open. It manages two positions around a fixed mid
tick, so it can resize one side independently of the other. The hook uses the pool's own swap data
and runs without an oracle or keeper.

## Repo

```
contracts/   Foundry — the hook, the vault, deploy script, tests
frontend/    Next.js app — landing page + the four app routes
docs/        Architecture, pitch deck, demo script
```

## Verify the hook locally

With [Foundry](https://getfoundry.sh/introduction/installation) installed, run these commands
from the repo root. The tests start their own Uniswap v4 pool and need no wallet, RPC, or testnet.

```bash
cd contracts
make install
make build
make test
```

The [eight Foundry tests](contracts/test/BellowsHook.t.sol) cover deposits, direct liquidity
restrictions, the pullback, the cooldown, deferred and successful reopening, withdrawals, and
fee behavior at the high-water mark.

## Frontend preview

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:3000` to try the landing page's flow simulator.

The repo includes an [optional deployment script](contracts/script/Deploy.s.sol) targeting Unichain
Sepolia. It deploys the hook, two faucet tokens, and a demo swap router. See
[`.env.local.example`](frontend/.env.local.example) for the addresses the vault UI expects.

## How it works

| Step           | Where                | What happens                                                      |
| -------------- | -------------------- | ----------------------------------------------------------------- |
| Read           | `_afterSwap`         | EWMA of signed swap size over the curator's window                 |
| Pull back      | `_applyShape`        | Thins the affected side while respecting the configured floor     |
| Hold           | `cooldown`           | Limits how often the hook changes depth                            |
| Open up        | `_applyShape(None)`  | Restores both sides once flow balances and reserves cover the resize |

Liquidity lives in two positions around a mid tick: the **buy side** below (quote) and the **sell
side** above (base). Because `afterSwap` runs inside the manager's lock, the hook resizes in place —
no second transaction, no keeper, no oracle.

### The six numbers

The curator sets them in the constructor, so they are fixed before anyone deposits.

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

## Partner integrations

No partner integrations. Bellows uses Uniswap v4's `PoolManager` in [the hook](contracts/src/BellowsHook.sol)
and targets Unichain Sepolia in [the deployment config](contracts/.env.example) and
[the frontend chain config](frontend/lib/wagmi.ts).

## Docs

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — contracts, state, the flinch path, and the risks
- [`docs/DEMO.md`](docs/DEMO.md) — the two-minute testnet demo script
- [`docs/Bellows-Pitch.pptx`](docs/Bellows-Pitch.pptx) — pitch deck

## Licence

MIT.
