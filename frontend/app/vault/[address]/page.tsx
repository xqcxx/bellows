"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccount, useWriteContract } from "wagmi";
import { AppBar } from "@/components/AppBar";
import { DepthChart } from "@/components/DepthChart";
import { PushFlow } from "@/components/PushFlow";
import { bellowsAbi, erc20Abi } from "@/lib/abi";
import { HOOK, pairName, token0, token1 } from "@/lib/config";
import { fmtUnits, parseUnits, pct, short, sidePct } from "@/lib/format";
import { stateLabel, stateLine, useVault } from "@/lib/useVault";

export default function VaultPage() {
  const { isConnected } = useAccount();
  const { state, params, curator, shares, balance0, balance1, allowance0, allowance1, refetch } = useVault();
  const { writeContractAsync, isPending } = useWriteContract();

  const [tab, setTab] = useState<"in" | "out">("in");
  const [a0, setA0] = useState("");
  const [a1, setA1] = useState("");
  const [burn, setBurn] = useState("");

  const side = state?.side ?? 0;
  const buyPct = sidePct(state?.liveBuy, state?.targetBuy);
  const sellPct = sidePct(state?.liveSell, state?.targetSell);

  const amount0 = a0 ? parseUnits(a0, token0.decimals) : 0n;
  const amount1 = a1 ? parseUnits(a1, token1.decimals) : 0n;
  const needs0 = amount0 > allowance0;
  const needs1 = amount1 > allowance1;

  async function approve(token: typeof token0, amount: bigint) {
    await writeContractAsync({ address: token.address, abi: erc20Abi, functionName: "approve", args: [HOOK, amount] });
    refetch();
  }

  async function deposit() {
    await writeContractAsync({ address: HOOK, abi: bellowsAbi, functionName: "deposit", args: [amount0, amount1] });
    setA0("");
    setA1("");
    refetch();
  }

  async function withdraw() {
    await writeContractAsync({
      address: HOOK,
      abi: bellowsAbi,
      functionName: "withdraw",
      args: [parseUnits(burn || "0", 18)],
    });
    setBurn("");
    refetch();
  }

  async function faucet(token: typeof token0) {
    await writeContractAsync({ address: token.address, abi: erc20Abi, functionName: "faucet" });
    refetch();
  }

  const numbers: [string, string][] = [
    ["Window", params ? `${params.window} swaps` : "—"],
    ["Trigger", params ? (params.triggerBps / 10000).toFixed(2) : "—"],
    ["Max pull", pct(params?.maxPullBps)],
    ["Floor", pct(params?.floorBps)],
    ["Cooldown", params ? `${params.cooldown}s` : "—"],
    ["Fee", pct(params?.feeBps)],
  ];

  return (
    <main>
      <AppBar active="/vaults" />
      <div className="wrap" style={{ padding: "36px 32px 72px" }}>
        <Link href="/vaults" style={{ fontSize: 14, color: "var(--muted-2)", textDecoration: "none" }}>
          Back to vaults
        </Link>

        <div className="row" style={{ gap: "14px 18px", margin: "20px 0 36px" }}>
          <h1 style={{ fontSize: 36, fontWeight: 600 }}>{pairName}</h1>
          <span className="mono" style={{ fontSize: 13, color: "var(--muted-2)" }}>{curator ? short(curator) : "—"}</span>
          <span className={side === 0 ? "pill" : "pill pill-pink"}>{stateLabel(side)}</span>
        </div>

        <div className="row" style={{ gap: 20, alignItems: "flex-start" }}>
          {/* left */}
          <div style={{ flex: "999 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="card">
              <h2 style={{ fontSize: 17, fontWeight: 600, marginBottom: 4 }}>Depth right now</h2>
              <p className="muted" style={{ fontSize: 13.5, marginTop: 0, marginBottom: 22 }}>
                {stateLine(side, params?.floorBps)}
              </p>
              <DepthChart buyPct={buyPct} sellPct={sellPct} />
              <PushFlow onDone={refetch} />
            </div>

            <div className="card">
              <h2 style={{ fontSize: 17, fontWeight: 600, marginBottom: 4 }}>The six numbers</h2>
              <p className="muted" style={{ fontSize: 13.5, marginTop: 0, marginBottom: 20 }}>
                Set by the curator. The hook blocks anything else.
              </p>
              <div className="grid-3">
                {numbers.map(([k, v]) => (
                  <div key={k} style={{ background: "#000", border: "1px solid var(--line)", borderRadius: 10, padding: 16 }}>
                    <div style={{ fontSize: 12.5, color: "var(--muted-2)", marginBottom: 7 }}>{k}</div>
                    <div className="mono" style={{ fontSize: 16 }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontSize: 17, fontWeight: 600, marginBottom: 20 }}>Where the shape is</h2>
              {[
                ["Buy side live", `${buyPct}% of target`],
                ["Sell side live", `${sellPct}% of target`],
                ["Rolling imbalance", state ? (Number(state.imbalanceBps) / 10000).toFixed(2) : "—"],
                ["Next move allowed", state ? new Date(Number(state.nextMoveAt) * 1000).toLocaleTimeString() : "—"],
              ].map(([k, v]) => (
                <div
                  key={k}
                  style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "14px 0", borderTop: "1px solid var(--line-soft)" }}
                >
                  <span style={{ fontSize: 14.5, color: "var(--text-2)" }}>{k}</span>
                  <span className="mono" style={{ fontSize: 13.5, color: "var(--muted-2)" }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* right */}
          <div style={{ flex: "1 1 320px", minWidth: 0 }}>
            <div className="card" style={{ padding: 24 }}>
              <div className="row" style={{ gap: 8, marginBottom: 22, flexWrap: "nowrap" }}>
                {(["in", "out"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tab === t}
                    onClick={() => setTab(t)}
                    className="btn btn-sm"
                    style={{
                      flex: "1 1 0",
                      background: tab === t ? "#1E1E1E" : "transparent",
                      borderColor: tab === t ? "#4A4A4A" : "#2A2A2A",
                    }}
                  >
                    {t === "in" ? "Deposit" : "Withdraw"}
                  </button>
                ))}
              </div>

              {tab === "in" ? (
                <div>
                  <label className="label" htmlFor="a0">{token0.symbol}</label>
                  <input id="a0" className="input" value={a0} placeholder="0.0" onChange={(e) => setA0(e.target.value)} />
                  <div className="mono" style={{ fontSize: 12, color: "var(--muted-3)", margin: "8px 0 20px" }}>
                    balance {fmtUnits(balance0, token0.decimals)}{" "}
                    <button type="button" onClick={() => faucet(token0)} style={{ background: "none", border: 0, color: "var(--pink-light)", cursor: "pointer", padding: 0 }}>
                      faucet
                    </button>
                  </div>

                  <label className="label" htmlFor="a1">{token1.symbol}</label>
                  <input id="a1" className="input" value={a1} placeholder="0.0" onChange={(e) => setA1(e.target.value)} />
                  <div className="mono" style={{ fontSize: 12, color: "var(--muted-3)", margin: "8px 0 22px" }}>
                    balance {fmtUnits(balance1, token1.decimals)}{" "}
                    <button type="button" onClick={() => faucet(token1)} style={{ background: "none", border: 0, color: "var(--pink-light)", cursor: "pointer", padding: 0 }}>
                      faucet
                    </button>
                  </div>

                  {needs0 && (
                    <button type="button" className="btn btn-full" style={{ marginBottom: 10 }} onClick={() => approve(token0, amount0)}>
                      Approve {token0.symbol}
                    </button>
                  )}
                  {needs1 && (
                    <button type="button" className="btn btn-full" style={{ marginBottom: 10 }} onClick={() => approve(token1, amount1)}>
                      Approve {token1.symbol}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-full"
                    disabled={!isConnected || isPending || needs0 || needs1 || (amount0 === 0n && amount1 === 0n)}
                    onClick={deposit}
                  >
                    {isPending ? "Confirming…" : "Deposit"}
                  </button>
                  <p className="muted" style={{ fontSize: 13, lineHeight: 1.6, marginBottom: 0 }}>
                    You get shares. You can leave any time. The curator cannot move your tokens out.
                  </p>
                </div>
              ) : (
                <div>
                  <label className="label" htmlFor="burn">Shares</label>
                  <input id="burn" className="input" value={burn} placeholder="0.0" onChange={(e) => setBurn(e.target.value)} />
                  <div className="mono" style={{ fontSize: 12, color: "var(--muted-3)", margin: "8px 0 22px" }}>
                    you hold {fmtUnits(shares, 18)}
                  </div>
                  <button type="button" className="btn btn-primary btn-full" disabled={!isConnected || isPending} onClick={withdraw}>
                    {isPending ? "Confirming…" : "Withdraw"}
                  </button>
                  <p className="muted" style={{ fontSize: 13, lineHeight: 1.6, marginBottom: 0 }}>
                    No lockup. Fees you earned are already in your shares.
                  </p>
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 24, marginTop: 20 }}>
              <div className="eyebrow" style={{ marginBottom: 16 }}>YOUR POSITION</div>
              {[
                ["Shares", fmtUnits(shares, 18)],
                ["Vault shares", state ? fmtUnits(state.totalShares, 18) : "—"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 11 }}>
                  <span style={{ fontSize: 14, color: "var(--muted-2)" }}>{k}</span>
                  <span className="mono" style={{ fontSize: 14 }}>{v}</span>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-sm btn-full"
                style={{ marginTop: 10 }}
                onClick={() => writeContractAsync({ address: HOOK, abi: bellowsAbi, functionName: "compound" }).then(() => refetch())}
              >
                Reinvest idle tokens
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
