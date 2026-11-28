"use client";

import Link from "next/link";
import { AppBar } from "@/components/AppBar";
import { useVault, stateLabel } from "@/lib/useVault";
import { HOOK, isConfigured, pairName } from "@/lib/config";
import { pct, short } from "@/lib/format";

export default function Vaults() {
  const { state, params, curator } = useVault();
  const side = state?.side ?? 0;

  return (
    <main>
      <AppBar active="/vaults" />
      <div className="wrap" style={{ padding: "48px 32px 72px" }}>
        <h1 style={{ fontSize: 36, fontWeight: 600, marginBottom: 8 }}>Vaults</h1>
        <p className="muted" style={{ fontSize: 16.5, marginBottom: 36 }}>Pick a pool. Pick a curator. Deposit.</p>

        {!isConfigured && (
          <div className="card" style={{ marginBottom: 20 }}>
            Set <span className="mono">NEXT_PUBLIC_HOOK_ADDRESS</span> and the token addresses in{" "}
            <span className="mono">.env.local</span> after deploying.
          </div>
        )}

        <div className="row" style={{ padding: "0 22px 12px", gap: 16 }}>
          <span className="eyebrow" style={{ flex: "2 1 180px" }}>POOL</span>
          <span className="eyebrow" style={{ flex: "1 1 130px" }}>NOW</span>
          <span className="eyebrow" style={{ flex: "1 1 90px" }}>MAX PULL</span>
          <span className="eyebrow" style={{ flex: "1 1 70px" }}>FEE</span>
          <span className="eyebrow" style={{ flex: "1 1 90px" }}>COOLDOWN</span>
          <span style={{ flex: "0 0 96px" }} />
        </div>

        <div className="card row" style={{ padding: "20px 22px", gap: 16 }}>
          <div style={{ flex: "2 1 180px", minWidth: 0 }}>
            <div style={{ fontSize: 16.5, fontWeight: 600 }}>{pairName}</div>
            <div className="mono" style={{ fontSize: 12.5, color: "var(--muted-2)", marginTop: 4 }}>
              {curator ? short(curator) : "—"}
            </div>
          </div>
          <div style={{ flex: "1 1 130px" }}>
            <span className={side === 0 ? "pill" : "pill pill-pink"}>{stateLabel(side)}</span>
          </div>
          <div className="mono" style={{ flex: "1 1 90px", fontSize: 14, color: "var(--text-2)" }}>
            {pct(params?.maxPullBps)}
          </div>
          <div className="mono" style={{ flex: "1 1 70px", fontSize: 14, color: "var(--text-2)" }}>
            {pct(params?.feeBps)}
          </div>
          <div className="mono" style={{ flex: "1 1 90px", fontSize: 14, color: "var(--text-2)" }}>
            {params ? `${params.cooldown}s` : "—"}
          </div>
          <Link href={`/vault/${HOOK}`} className="btn btn-primary btn-sm" style={{ flex: "0 0 96px" }}>
            Open
          </Link>
        </div>

        <div
          className="row"
          style={{ justifyContent: "space-between", border: "1px dashed #2a2a2a", borderRadius: 14, padding: "24px 22px", marginTop: 28 }}
        >
          <div>
            <div style={{ fontSize: 16.5, fontWeight: 600 }}>Run your own</div>
            <div className="muted" style={{ fontSize: 14.5, marginTop: 5 }}>Set six numbers and take deposits.</div>
          </div>
          <Link href="/curate" className="btn btn-sm">
            Curate a vault
          </Link>
        </div>
      </div>
    </main>
  );
}
