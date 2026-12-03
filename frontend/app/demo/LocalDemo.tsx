"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createTestClient, http, parseAbiItem, publicActions, walletActions, type Address } from "viem";
import { foundry } from "viem/chains";
import { DepthChart } from "@/components/DepthChart";
import { Logo } from "@/components/Logo";
import { bellowsAbi, swapRouterAbi } from "@/lib/abi";
import { MAX_SQRT_PRICE, MIN_SQRT_PRICE } from "@/lib/config";
import { pct } from "@/lib/format";
import styles from "./demo.module.css";

type DemoConfig = {
  hook: Address;
  router: Address;
  token0: Address;
  token1: Address;
  trader: Address;
  startBlock: string;
  session: string;
};

const poolSwapEvent = parseAbiItem(
  "event Swap(bytes32 indexed id, address indexed sender, int128 amount0, int128 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick, uint24 fee)",
);
const steps = [
  { end: 5, button: "Push buy flow", detail: "Send five buys through the pool. Watch sell depth fall while buy depth holds." },
  { end: 6, button: "Sell during cooldown", detail: "Send a sell that brings flow inside the trigger. The cooldown keeps depth at the floor." },
  { end: 7, button: "Advance cooldown and sell", detail: "Advance local chain time and send one more sell to restore depth." },
];

function depthPercent(live: bigint, target: bigint) {
  return target === 0n ? 0 : Number((live * 100n + target / 2n) / target);
}

export function LocalDemo({ config }: { config: DemoConfig }) {
  const [client] = useState(() => createTestClient({
    mode: "anvil",
    chain: foundry,
    account: config.trader,
    transport: http("http://127.0.0.1:8546", { retryCount: 0 }),
    cacheTime: 0,
  }).extend(publicActions).extend(walletActions));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const view = useQuery({
    queryKey: ["bellows-demo", config.session],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const block = await client.getBlock();
      const range = { fromBlock: BigInt(config.startBlock), toBlock: block.number };
      const hook = { address: config.hook, abi: bellowsAbi, blockNumber: block.number } as const;
      const [state, params, swaps, hookEvents] = await Promise.all([
        client.readContract({ ...hook, functionName: "vaultState" }),
        client.readContract({ ...hook, functionName: "params" }),
        client.getLogs({ event: poolSwapEvent, args: { sender: config.router }, strict: true, ...range }),
        client.getContractEvents({ address: config.hook, abi: bellowsAbi, strict: true, ...range }),
      ]);
      const hookEventsByTransaction = new Map(hookEvents.map((event) => [event.transactionHash, event.eventName]));
      const activity = swaps.toReversed().map((swap) => ({
        hash: swap.transactionHash,
        direction: swap.args.amount0 < 0n ? "Sell" : "Buy",
        event: hookEventsByTransaction.get(swap.transactionHash),
      }));
      return { state, params, block, activity };
    },
  });

  const data = view.data;
  const activity = data?.activity ?? [];
  const trades = activity.length;
  const step = steps.find((item) => trades < item.end);
  const side = data?.state[0];
  const buyDepth = data ? depthPercent(data.state[4], data.state[2]) : 0;
  const sellDepth = data ? depthPercent(data.state[5], data.state[3]) : 0;
  const remaining = data ? Math.max(0, Number(data.state[7] - data.block.timestamp)) : 0;

  async function runStep() {
    if (!step || !data) return;
    setBusy(true);
    setError("");
    try {
      const isSell = step.end !== 5;
      let timestamp = data.block.timestamp + 1n;
      if (step.end === 7 && timestamp < data.state[7]) timestamp = data.state[7];

      for (let index = trades; index < step.end; index++) {
        await client.setNextBlockTimestamp({ timestamp });
        const hash = await client.writeContract({
          address: config.router,
          abi: swapRouterAbi,
          functionName: "swap",
          // A timestamp change can make this swap resize liquidity. Estimate gas at the latest
          // block would still see the cooldown, so give the local transaction an explicit limit.
          gas: 600_000n,
          args: [
            { currency0: config.token0, currency1: config.token1, fee: 3000, tickSpacing: 60, hooks: config.hook },
            { zeroForOne: isSell, amountSpecified: -(10n ** 17n),
              sqrtPriceLimitX96: isSell ? MIN_SQRT_PRICE : MAX_SQRT_PRICE },
            { takeClaims: false, settleUsingBurn: false },
            "0x",
          ],
        });
        const receipt = await client.waitForTransactionReceipt({ hash });
        if (receipt.status !== "success") throw new Error("The swap reverted. Try again or reset the pool.");
        await view.refetch();
        timestamp += 1n;
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message.split("\n")[0] : "Unable to send the swap.");
      await view.refetch();
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/demo/reset", { method: "POST" });
      if (!response.ok) throw new Error("Reset failed");
      await view.refetch();
    } catch {
      setError("Could not reset the pool. Restart ./scripts/demo.sh for a fresh demo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <header className="bar">
        <div className={`nav ${styles.nav}`}>
          <div className="brand"><Logo />Bellows</div>
          <span className="pill">Local Anvil · Uniswap v4</span>
        </div>
      </header>

      <div className={`wrap ${styles.page}`}>
        <h1>Liquidity that flinches.</h1>
        <p className="muted">Watch the hook change one side of the pool as traders push flow.</p>

        <div className={styles.layout}>
          <section className="card" aria-labelledby="pool-depth">
            <div className={`row ${styles.split}`}>
              <h2 id="pool-depth">Pool depth</h2>
              <span className={side ? "pill pill-pink" : "pill"}>
                {side === 2 ? "Sell side pulled back" : side === 1 ? "Buy side pulled back" : data ? "Open" : "Loading pool"}
              </span>
            </div>
            <DepthChart buyPct={buyDepth} sellPct={sellDepth} height={175} />
            <div className={`row mono ${styles.split} ${styles.depthLabels}`}>
              <span>{data ? `${buyDepth}% of target` : "—"}</span>
              <span>{data ? `${sellDepth}% of target` : "—"}</span>
            </div>

            <dl className={`grid-3 ${styles.metrics}`}>
              <div><dt>Rolling imbalance</dt><dd>{pct(data?.state[1])}</dd></div>
              <div><dt>Trigger</dt><dd>{pct(data?.params[1])}</dd></div>
              <div><dt>Cooldown remaining</dt><dd>{data ? `${remaining}s` : "—"}</dd></div>
            </dl>

            <div className={styles.address}>Hook <code>{config.hook}</code></div>
          </section>

          <section className="card" aria-labelledby="walkthrough">
            <h2 id="walkthrough">Run the walkthrough</h2>
            <p className="muted">The local vault starts with both sides open and idle tokens set aside for reopening.</p>
            <div className={styles.actions}>
              <button type="button" className="btn btn-primary btn-full" disabled={!data || busy || !step} onClick={runStep}>
                {busy ? "Working…" : step?.button ?? "Walkthrough complete"}
              </button>
              <p className="muted">{step?.detail ?? (side === 0 ? "Both sides have returned to their target depth." : "The vault is still waiting to restore depth. Reset to replay the walkthrough.")}</p>
              <button type="button" className="btn btn-sm" disabled={!data || busy || trades === 0} onClick={reset}>
                Reset demo
              </button>
            </div>
            {(error || view.isError) && (
              <p role="alert" className={styles.error}>{error || "Cannot read the local pool. Check that the demo script is running."}</p>
            )}
          </section>
        </div>

        <section className={`card ${styles.activity}`} aria-labelledby="activity">
          <div className={`row ${styles.split}`}>
            <h2 id="activity">Confirmed swaps</h2>
            <span className="muted">{trades}</span>
          </div>
          {activity.length === 0 ? <p className="muted">Swap receipts will appear here.</p> : (
            <ul aria-live="polite">
              {activity.map(({ hash, direction, event }) => (
                <li key={hash}>
                  <span>{direction}{event && <strong> · {event}</strong>}</span>
                  <code>{hash}</code>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
