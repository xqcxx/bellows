# Bellows

**Liquidity that flinches.** Bellows is a Uniswap v4 hook that reduces depth on the side traders
are taking. After a cooldown, it restores depth when flow balances and the vault can fund the move.

Built for the **UHI11 Hookathon — Active Management & Curation**.

[Open the public frontend](https://bellows-nu.vercel.app) · [Watch the one-minute demo](docs/Bellows-UHI11-Demo.mp4) · [View the pitch deck](docs/Bellows-Pitch.pdf)

---

## The idea in one paragraph

One-sided flow can leave liquidity providers filling trades at stale prices. Bellows tracks the
direction and requested size of swaps in `afterSwap`. When flow crosses a threshold, the hook reduces depth
on the affected side and keeps the other side open. It manages two positions around a fixed mid
tick, so it can resize one side independently of the other. The hook uses the pool's own swap data
and runs without an oracle or keeper.

## Repo

```
contracts/   Foundry — the hook, the vault, deploy script, tests
frontend/    Next.js app with the landing page, vault views, and demo
scripts/     Local demo launcher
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

The [public walkthrough](https://bellows-nu.vercel.app/demo) replays pool states and confirmed
swaps captured on local Anvil. You can step through the pullback, cooldown, and reopening from
your browser without a wallet or local node.

To run the frontend walkthrough against a local Uniswap v4 pool, run `./scripts/demo.sh` from the
repo root and open [the local demo](http://127.0.0.1:3001/demo). It shows real swap receipts, the
cooldown, and both sides reopening. See [the recording guide](docs/DEMO.md).

To preview the landing page on its own:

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
- `compound()` is a permissionless way to reinvest idle vault inventory.

## Partner integrations

**Unichain (planned deployment).** Bellows is designed to run as a Uniswap v4 pool hook on
Unichain. The first target is [Unichain Sepolia](https://developers.uniswap.org/docs/unichain/technical-information/network-information)
(chain ID 1301), where the [deployment script](contracts/script/Deploy.s.sol) would deploy the
Bellows hook, create a v4 pool using Unichain Sepolia's deployed `PoolManager`, and set up demo
tokens and a swap router. LPs would deposit through the Bellows vault; swaps in that pool would
trigger the hook's `afterSwap` logic, which can adjust liquidity on the affected side. The
[frontend chain config](frontend/lib/wagmi.ts) already points to Unichain Sepolia, and its vault
views can use the deployed contract addresses from [`.env.local.example`](frontend/.env.local.example).

This is an intended network integration, **not a completed testnet deployment or a formal
partnership**. The submitted demo runs on local Anvil, and the Foundry tests exercise the hook
against a local Uniswap v4 pool. Before a Unichain deployment, confirm the current
[v4 `PoolManager` address](https://developers.uniswap.org/docs/protocols/v4/deployments), fund
the deployer with testnet ETH, deploy and seed the pool, and configure the frontend with the
resulting addresses.

## Credits

The hook and demo build on [Uniswap v4 core](https://github.com/Uniswap/v4-core) and
[v4 periphery](https://github.com/Uniswap/v4-periphery). The demo router and the contract tests use
Uniswap's test helpers. The demo ERC-20 token extends Solmate's implementation.

## Docs

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — contracts, state, the flinch path, and the risks
- [`docs/DEMO.md`](docs/DEMO.md) — the two-minute frontend demo script
- [Pitch deck PDF](docs/Bellows-Pitch.pdf) and [editable PowerPoint](docs/Bellows-Pitch.pptx)

## Licence

MIT.
