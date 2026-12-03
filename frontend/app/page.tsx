import Link from "next/link";
import { Logo } from "@/components/Logo";
import { FlowLab } from "@/components/FlowLab";
import { isConfigured } from "@/lib/config";

const STEPS = [
  { n: "01", t: "Read", d: "Every swap tells the hook which way flow is going." },
  { n: "02", t: "Pull back", d: "One side is being hit. Depth comes off that side." },
  { n: "03", t: "Hold", d: "A cooldown waits. A floor keeps some depth live." },
  { n: "04", t: "Open up", d: "Balanced flow and sufficient reserves let depth return." },
];

const NUMBERS = [
  ["Window", "10 swaps"],
  ["Trigger", "50% imbalance"],
  ["Max pull", "76% of depth"],
  ["Floor", "24% of depth"],
  ["Cooldown", "30 seconds"],
  ["Fee", "0%"],
];

export default function Landing() {
  return (
    <main>
      <div className="bar">
        <div className="nav">
          <Link href="/" className="brand">
            <Logo size={30} />
            <span style={{ fontSize: 21 }}>Bellows</span>
          </Link>
          <div className="nav-links">
            <a href="#try">Simulator</a>
            <a href="#how">How</a>
            <a href="#numbers">Numbers</a>
          </div>
          <div className="row" style={{ gap: 12 }}>
            <Link href={isConfigured ? "/vaults" : "/demo"} className="btn btn-primary btn-sm">
              {isConfigured ? "Launch app" : "Demo"}
            </Link>
          </div>
        </div>
      </div>

      {/* hero */}
      <section className="bar">
        <div className="wrap" style={{ padding: "76px 32px 84px", display: "flex", flexWrap: "wrap", gap: "52px 48px", alignItems: "center" }}>
          <div style={{ flex: "1 1 420px", minWidth: 0 }}>
            <div className="mono" style={{ fontSize: 11.5, letterSpacing: "0.14em", color: "var(--pink-light)", marginBottom: 22 }}>
              UHI11 HOOKATHON
            </div>
            <h1 style={{ fontSize: "clamp(40px, 7vw, 68px)", lineHeight: 1, letterSpacing: "-0.04em", fontWeight: 700, marginBottom: 22 }}>
              Liquidity that flinches.
            </h1>
            <p style={{ fontSize: 20, lineHeight: 1.5, color: "var(--muted)", maxWidth: "24em", marginBottom: 34 }}>
              One-sided flow can leave LPs filling at stale prices. Bellows pulls depth off the side being hit.
            </p>
            <div className="row" style={{ gap: 12 }}>
              <Link href="/demo" className="btn btn-primary">
                Open demo
              </Link>
              <a href="#try" className="btn">
                Try the simulator
              </a>
            </div>
          </div>
          <div id="try" style={{ flex: "1 1 400px", minWidth: 0, display: "flex" }}>
            <FlowLab />
          </div>
        </div>
      </section>

      {/* how */}
      <section id="how" className="bar">
        <div className="wrap" style={{ padding: "80px 32px" }}>
          <h2 style={{ fontSize: 40, lineHeight: 1.1, fontWeight: 600, marginBottom: 12 }}>How it works</h2>
          <p className="muted" style={{ fontSize: 17, marginBottom: 48 }}>All of it inside the hook. No bot. No oracle.</p>
          <div className="grid-4">
            {STEPS.map((s) => (
              <div key={s.n} className="card">
                <h3 style={{ fontSize: 19, fontWeight: 600, marginBottom: 10 }}>{s.t}</h3>
                <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.6, margin: 0 }}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* numbers */}
      <section id="numbers" className="bar">
        <div className="wrap" style={{ padding: "80px 32px", display: "flex", flexWrap: "wrap", gap: 44 }}>
          <div style={{ flex: "1 1 340px", minWidth: 0 }}>
            <h2 style={{ fontSize: 40, lineHeight: 1.1, fontWeight: 600, marginBottom: 14 }}>Demo configuration</h2>
            <p className="muted" style={{ fontSize: 17, lineHeight: 1.6, maxWidth: "24em", margin: 0 }}>
              The curator fixes these six settings when deploying the hook. These are the values used in the walkthrough.
            </p>
          </div>
          <div className="card" style={{ flex: "1 1 380px", minWidth: 0, padding: "8px 24px" }}>
            {NUMBERS.map(([k, v], i) => (
              <div
                key={k}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "17px 0",
                  borderBottom: i === NUMBERS.length - 1 ? "none" : "1px solid var(--line-soft)",
                }}
              >
                <span style={{ fontSize: 15, color: "var(--text-2)" }}>{k}</span>
                <span className="mono" style={{ fontSize: 13.5, color: "var(--pink-light)" }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* two sides */}
      <section className="bar">
        <div className="wrap" style={{ padding: "80px 32px" }}>
          <div className="grid-2">
            <div className="card" style={{ padding: 32 }}>
              <h3 style={{ fontSize: 23, fontWeight: 600, marginBottom: 12 }}>For LPs</h3>
              <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.65, margin: 0 }}>
                Put in two tokens. Get shares. Leave when you like. The curator can never take your funds out.
              </p>
            </div>
            <div className="card" style={{ padding: 32 }}>
              <h3 style={{ fontSize: 23, fontWeight: 600, marginBottom: 12 }}>For curators</h3>
              <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.65, margin: 0 }}>
                Set the six numbers. Take deposits. Earn a fee only on new highs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* cta */}
      <section className="bar">
        <div className="wrap" style={{ padding: "88px 32px", textAlign: "center" }}>
          <h2 style={{ fontSize: 46, lineHeight: 1.08, fontWeight: 700, marginBottom: 16 }}>Make it flinch.</h2>
          <p className="muted" style={{ fontSize: 17, marginBottom: 32 }}>Follow the pullback, cooldown, and reopening from the local pool run.</p>
          <Link href="/demo" className="btn btn-primary">
            Open walkthrough
          </Link>
        </div>
      </section>

      <footer className="wrap" style={{ padding: 32, display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div className="row" style={{ gap: 10 }}>
          <Logo size={20} />
          <span style={{ fontSize: 13.5, color: "var(--muted-2)" }}>Bellows</span>
        </div>
        <a href="https://github.com/xqcxx/bellows" style={{ fontSize: 13.5, color: "var(--muted-2)" }}>View on GitHub</a>
      </footer>
    </main>
  );
}
