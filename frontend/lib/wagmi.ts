// Import `injected` from the main entry, not "wagmi/connectors": that barrel pulls in every
// connector (Base Account -> Coinbase CDP SDK -> optional @x402 packages) and breaks the build.
import { createConfig, http, injected } from "wagmi";
import { unichainSepolia } from "viem/chains";

export const chain = unichainSepolia;

export const wagmiConfig = createConfig({
  chains: [chain],
  connectors: [injected()],
  transports: {
    [chain.id]: http(process.env.NEXT_PUBLIC_RPC_URL ?? "https://sepolia.unichain.org"),
  },
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
