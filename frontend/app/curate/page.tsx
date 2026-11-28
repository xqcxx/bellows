"use client";

import { useState } from "react";
import { AppBar } from "@/components/AppBar";
import { DepthChart } from "@/components/DepthChart";

const FIELDS = [
  { k: "WINDOW", label: "Window", hint: "How many swaps you look back on.", def: "20" },
  { k: "TRIGGER_BPS", label: "Trigger", hint: "How one-sided before you pull back, in bps.", def: "5000" },
  { k: "MAX_PULL_BPS", label: "Max pull", hint: "Most depth you may take off one side, in bps.", def: "7600" },
  { k: "FLOOR_BPS", label: "Floor", hint: "Depth that always stays live, in bps.", def: "2400" },
  { k: "COOLDOWN", label: "Cooldown", hint: "Seconds between moves.", def: "30" },
  { k: "FEE_BPS", label: "Fee", hint: "Your cut, on new highs only, in bps.", def: "1000" },
];

export default function Curate() {
  const [v, setV] = useState<Record<string, string>>(
    Object.fromEntries(FIELDS.map((f) => [f.k, f.def])),
  );
  const [copied, setCopied] = useState(false);

  const floorPct = Math.min(100, Math.max(0, Number(v.FLOOR_BPS || 0) / 100));
  const envBlock = FIELDS.map((f) => `${f.k}=${v[f.k]}`).join("\n");

  return (
    <main>
      <AppBar active="/curate" />
      <div className="wrap" style={{ padding: "48px 32px 72px" }}>
        <h1 style={{ fontSize: 36, fontWeight: 600, marginBottom: 8 }}>Curate a vault</h1>
        <p className="muted" style={{ fontSize: 16.5, marginBottom: 36 }}>
          Set six numbers. Deploy them with the vault. They never change after that.
        </p>

        <div className="row" style={{ gap: 20, alignItems: "flex-start" }}>
          <div className="card" style={{ flex: "999 1 460px", minWidth: 0, padding: 28 }}>
            <div className="grid-2" style={{ gap: 20 }}>
              {FIELDS.map((f) => (
                <div key={f.k}>
                  <label htmlFor={f.k} style={{ display: "block", fontSize: 14, fontWeight: 600, marginBottom: 5 }}>
                    {f.label}
                  </label>
                  <div style={{ fontSize: 12.5, color: "var(--muted-2)", marginBottom: 9 }}>{f.hint}</div>
                  <input
                    id={f.k}
                    className="input"
                    style={{ fontSize: 16, padding: "13px 16px" }}
                    value={v[f.k]}
                    onChange={(e) => setV({ ...v, [f.k]: e.target.value })}
                  />
                </div>
              ))}
            </div>

            <div style={{ height: 1, background: "var(--line-soft)", margin: "28px 0" }} />

            <div className="eyebrow" style={{ marginBottom: 12 }}>DROP THIS IN contracts/.env</div>
            <pre
              className="mono"
              style={{ background: "#000", border: "1px solid var(--line)", borderRadius: 10, padding: 16, fontSize: 12.5, color: "var(--text-2)", overflowX: "auto", margin: 0 }}
            >
              {envBlock}
            </pre>
            <button
              type="button"
              className="btn btn-primary btn-full"
              style={{ marginTop: 16 }}
              onClick={() => {
                navigator.clipboard.writeText(envBlock);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? "Copied" : "Copy for deploy"}
            </button>
            <p className="muted" style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 0 }}>
              Then run <span className="mono">make deploy</span>. The numbers go into the constructor, so after that the
              hook blocks anything outside them, including from you.
            </p>
          </div>

          <div style={{ flex: "1 1 300px", minWidth: 0 }}>
            <div className="card" style={{ padding: 24 }}>
              <div className="eyebrow" style={{ marginBottom: 18 }}>WHAT LPs WILL SEE</div>
              <DepthChart buyPct={100} sellPct={floorPct} height={120} />
              <p className="muted" style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 0 }}>
                With these numbers, buyers pushing would leave the sell side at {floorPct.toFixed(0)}% until flow evens
                out.
              </p>
            </div>

            <div className="card" style={{ padding: 24, marginTop: 20 }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Before you publish</div>
              <p className="muted" style={{ fontSize: 13.5, lineHeight: 1.65, margin: 0 }}>
                A tight trigger with a big pull reacts hard and may miss fees. A loose one earns more and takes more
                hits.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
