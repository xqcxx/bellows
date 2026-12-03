"use client";

import { useState } from "react";
import { DepthChart } from "./DepthChart";

type Flow = "sell" | "even" | "buy";

const COPY: Record<Flow, string> = {
  even: "Flow is even. Both sides full.",
  buy: "Buyers pushing. Sell side pulled to 24%. Waiting 30s.",
  sell: "Sellers pushing. Buy side pulled to 24%. Waiting 30s.",
};

/// The landing-page demo. No wallet, no chain — it just shows the reflex.
export function FlowLab() {
  const [flow, setFlow] = useState<Flow>("even");
  const buyPct = flow === "sell" ? 24 : 100;
  const sellPct = flow === "buy" ? 24 : 100;

  const btn = (f: Flow, label: string) => (
    <button
      type="button"
      aria-pressed={flow === f}
      onClick={() => setFlow(f)}
      className="btn btn-sm"
      style={{
        flex: "1 1 100px",
        background: flow === f ? "#1E1E1E" : "transparent",
        borderColor: flow === f ? "#4A4A4A" : "#2A2A2A",
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="card" style={{ flex: "1 1 400px", minWidth: 0 }}>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 20 }}>
        <h2 style={{ fontSize: 17, fontWeight: 600 }}>Flow simulator</h2>
        <span className={flow === "even" ? "pill" : "pill pill-pink"}>
          {flow === "even" ? "Open" : "Pulled back"}
        </span>
      </div>

      <DepthChart buyPct={buyPct} sellPct={sellPct} height={170} />

      <div className="row" style={{ gap: 8, padding: "22px 0 16px" }}>
        {btn("sell", "Selling")}
        {btn("even", "Even")}
        {btn("buy", "Buying")}
      </div>

      <div
        className="mono"
        style={{
          background: "#000",
          border: "1px solid #222",
          borderRadius: 10,
          padding: "14px 16px",
          fontSize: 12.5,
          color: "#B4B4B4",
        }}
      >
        {COPY[flow]}
      </div>
    </div>
  );
}
