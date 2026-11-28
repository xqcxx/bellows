"use client";

import Link from "next/link";
import { useAccount } from "wagmi";
import { AppBar } from "@/components/AppBar";
import { useVault, stateLabel } from "@/lib/useVault";
import { HOOK, pairName } from "@/lib/config";
import { fmtUnits } from "@/lib/format";

export default function Position() {
  const { isConnected } = useAccount();
  const { state, shares } = useVault();
  const side = state?.side ?? 0;
  const sharePct =
    state && state.totalShares > 0n ? Number((shares * 10000n) / state.totalShares) / 100 : 0;

  return (
    <main>
      <AppBar active="/position" />
      <div className="wrap" style={{ padding: "48px 32px 72px" }}>
        <h1 style={{ fontSize: 36, fontWeight: 600, marginBottom: 8 }}>Your position</h1>
        <p className="muted" style={{ fontSize: 16.5, marginBottom: 36 }}>What you put in, and where it sits now.</p>

        {!isConnected ? (
          <div className="card">Connect a wallet to see your shares.</div>
        ) : (
          <>
            <div className="grid-3" style={{ marginBottom: 36 }}>
              {[
                ["Your shares", fmtUnits(shares, 18)],
                ["Share of vault", `${sharePct.toFixed(2)}%`],
                ["Vault state", stateLabel(side)],
              ].map(([k, v]) => (
                <div key={k} className="card" style={{ padding: 24 }}>
                  <div style={{ fontSize: 13, color: "var(--muted-2)", marginBottom: 10 }}>{k}</div>
                  <div className="mono" style={{ fontSize: 24 }}>{v}</div>
                </div>
              ))}
            </div>

            <div className="row" style={{ padding: "0 22px 12px", gap: 16 }}>
              <span className="eyebrow" style={{ flex: "2 1 180px" }}>VAULT</span>
              <span className="eyebrow" style={{ flex: "1 1 120px" }}>SHARES</span>
              <span className="eyebrow" style={{ flex: "1 1 120px" }}>STATE</span>
              <span style={{ flex: "0 0 200px" }} />
            </div>

            <div className="card row" style={{ padding: "20px 22px", gap: 16 }}>
              <div style={{ flex: "2 1 180px", minWidth: 0, fontSize: 16.5, fontWeight: 600 }}>{pairName}</div>
              <div className="mono" style={{ flex: "1 1 120px", fontSize: 14, color: "var(--text-2)" }}>
                {fmtUnits(shares, 18)}
              </div>
              <div style={{ flex: "1 1 120px" }}>
                <span className={side === 0 ? "pill" : "pill pill-pink"}>{stateLabel(side)}</span>
              </div>
              <div className="row" style={{ flex: "0 0 200px", gap: 8, flexWrap: "nowrap" }}>
                <Link href={`/vault/${HOOK}`} className="btn btn-sm" style={{ flex: "1 1 0" }}>
                  Add
                </Link>
                <Link href={`/vault/${HOOK}`} className="btn btn-primary btn-sm" style={{ flex: "1 1 0" }}>
                  Withdraw
                </Link>
              </div>
            </div>

            <p className="muted" style={{ fontSize: 14, marginTop: 28 }}>
              No lockup. Fees are already counted in what your shares are worth.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
