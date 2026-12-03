import { createTestClient, http, type Hex } from "viem";

const client = createTestClient({
  mode: "anvil",
  transport: http("http://127.0.0.1:8546", { retryCount: 0 }),
});

// The launcher creates the first snapshot. Keep its replacement with the demo
// server so a different browser can reset the same pool after rehearsal.
let snapshot: Hex | undefined;
let resetting = false;

export async function POST(request: Request) {
  const initial = process.env.BELLOWS_DEMO_SNAPSHOT;
  if (process.env.BELLOWS_DEMO !== "1" || !initial) return new Response(null, { status: 404 });
  if (request.headers.get("origin") !== "http://127.0.0.1:3001") {
    return new Response(null, { status: 403 });
  }
  if (resetting) return new Response(null, { status: 409 });

  resetting = true;
  try {
    // Viem types this method as void. Anvil returns a boolean for snapshot validity.
    const restored: unknown = await client.request({ method: "evm_revert", params: [snapshot ?? (initial as Hex)] });
    if (restored !== true) return new Response(null, { status: 409 });
    snapshot = await client.snapshot();
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 502 });
  } finally {
    resetting = false;
  }
}
