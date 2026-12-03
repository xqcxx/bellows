"use client";

import Link from "next/link";
import { useState } from "react";
import { DepthChart } from "@/components/DepthChart";
import { Logo } from "@/components/Logo";
import { pct } from "@/lib/format";
import replay from "./replay-data.json";
import styles from "./demo.module.css";

const steps = [
  {
    title: "Both sides open",
    detail: "The funded vault starts with buy and sell depth at their targets.",
    next: "Replay five buys",
  },
  {
    title: "Sell side pulls back",
    detail: "Buy flow crosses the trigger. The hook emits Flinched and keeps the buy side at its target.",
    next: "Replay sell during cooldown",
  },
  {
    title: "Cooldown holds depth",
    detail: "The sell brings imbalance below the trigger. The hook holds the current depth until the cooldown expires.",
    next: "Replay sell after cooldown",
  },
  {
    title: "Both sides reopen",
    detail: "The run advances the local clock. The next sell keeps flow below the trigger, reserves cover the resize, and the hook emits Reopened.",
  },
] as const;

export function ReplayDemo() {
  const [step, setStep] = useState(0);
  const frame = replay.frames[step];
  const current = steps[step];
  const activity = replay.activity.slice(0, frame.tradeCount).reverse();

  return (
    <main>
      <header className="bar">
        <div className={`nav ${styles.nav}`}>
          <Link href="/" className="brand"><Logo />Bellows</Link>
          <a href="https://github.com/xqcxx/bellows" className="btn btn-sm">Source code</a>
        </div>
      </header>

      <div className={`wrap ${styles.page}`}>
        <h1>Replay the Bellows demo</h1>
        <p className="muted">Step through pool states and confirmed swaps captured from the local Uniswap v4 demo on Anvil.</p>

        <div className={styles.layout}>
          <section className="card" aria-labelledby="pool-depth">
            <div className={`row ${styles.split}`}>
              <h2 id="pool-depth">Pool depth</h2>
              <span className={frame.sellDepth < 100 ? "pill pill-pink" : "pill"}>
                {frame.sellDepth < 100 ? "Sell side pulled back" : "Open"}
              </span>
            </div>
            <DepthChart buyPct={frame.buyDepth} sellPct={frame.sellDepth} height={175} />
            <div className={`row mono ${styles.split} ${styles.depthLabels}`}>
              <span>Buy · {frame.buyDepth}% of target</span>
              <span>Sell · {frame.sellDepth}% of target</span>
            </div>
            <dl className={`grid-3 ${styles.metrics}`}>
              <div><dt>Rolling imbalance</dt><dd>{pct(frame.imbalanceBps)}</dd></div>
              <div><dt>Trigger</dt><dd>{pct(replay.triggerBps)}</dd></div>
              <div><dt>Cooldown at this step</dt><dd>{frame.cooldownRemaining}s</dd></div>
            </dl>
            <div className={styles.address}>Local block {frame.block}</div>
          </section>

          <section className="card" aria-labelledby="replay-step">
            <div aria-live="polite" aria-atomic="true">
              <p className="muted">Step {step + 1} of {steps.length}</p>
              <h2 id="replay-step">{current.title}</h2>
              <p className="muted">{current.detail}</p>
            </div>
            <div className={styles.actions}>
              {"next" in current && (
                <button type="button" className="btn btn-primary btn-full" onClick={() => setStep(step + 1)}>
                  {current.next}
                </button>
              )}
              {step > 0 && (
                <button type="button" className={`btn btn-sm ${styles.restart}`} onClick={() => setStep(0)}>
                  Restart replay
                </button>
              )}
            </div>
          </section>
        </div>

        <section className={`card ${styles.activity}`} aria-labelledby="activity">
          <div className={`row ${styles.split}`}>
            <h2 id="activity">Recorded swaps</h2>
            <span className="muted">{frame.tradeCount}</span>
          </div>
          {activity.length === 0 ? <p className="muted">The replay starts before the first swap.</p> : (
            <ul>
              {activity.map(({ hash, direction, event }) => (
                <li key={hash}>
                  <span>{direction}{event && <strong> · {event}</strong>}</span>
                  <code>{hash}</code>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="muted">
          <a href="https://github.com/xqcxx/bellows#frontend-preview">Run the live demo on your own local chain</a>
        </p>
      </div>
    </main>
  );
}
