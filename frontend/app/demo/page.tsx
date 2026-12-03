import Link from "next/link";
import { isAddress } from "viem";
import { LocalDemo } from "./LocalDemo";

export const dynamic = "force-dynamic";

export default function DemoPage() {
  const { BELLOWS_DEMO: enabled, BELLOWS_DEMO_HOOK: hook, BELLOWS_DEMO_ROUTER: router,
    BELLOWS_DEMO_TOKEN0: token0, BELLOWS_DEMO_TOKEN1: token1, BELLOWS_DEMO_TRADER: trader,
    BELLOWS_DEMO_BLOCK: startBlock, BELLOWS_DEMO_SESSION: session } = process.env;

  if (enabled !== "1" || !hook || !isAddress(hook) || !router || !isAddress(router)
    || !token0 || !isAddress(token0) || !token1 || !isAddress(token1) || !trader || !isAddress(trader)
    || !startBlock || !session) {
    return (
      <main className="wrap" style={{ paddingTop: 64 }}>
        <h1>Local pool demo</h1>
        <p>Run <code>./scripts/demo.sh</code> from the repository root to start the demo.</p>
        <Link href="/">Back to Bellows</Link>
      </main>
    );
  }

  return <LocalDemo config={{ hook, router, token0, token1, trader, startBlock, session }} />;
}
