const SHAPE = [26, 34, 43, 53, 65, 77, 88, 98];
const LIVE = "#F50DB4";
const DIM = "#3A0B2B";

/// buyPct / sellPct: how much of the curator's full shape is live on each side.
export function DepthChart({ buyPct = 100, sellPct = 100, height = 180 }: {
  buyPct?: number;
  sellPct?: number;
  height?: number;
}) {
  const bars = (pct: number, reversed = false) => {
    const shape = reversed ? [...SHAPE].reverse() : SHAPE;
    const dim = pct < 99;
    return shape.map((h, i) => (
      <div
        key={i}
        className="depth-bar"
        style={{ height: `${Math.max(1, (h * pct) / 100)}%`, background: dim ? DIM : LIVE }}
      />
    ));
  };

  return (
    <>
      <div className="depth" style={{ height }}>
        <div className="depth-side">{bars(buyPct)}</div>
        <div className="depth-mid" />
        <div className="depth-side">{bars(sellPct, true)}</div>
      </div>
      <div className="axis">
        <span>BUY SIDE</span>
        <span>SELL SIDE</span>
      </div>
    </>
  );
}
