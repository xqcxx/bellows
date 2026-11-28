"use client";

import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { chain } from "@/lib/wagmi";
import { short } from "@/lib/format";

export function ConnectButton() {
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  if (!isConnected) {
    const injected = connectors[0];
    return (
      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={isPending}
        onClick={() => injected && connect({ connector: injected })}
      >
        {isPending ? "Connecting…" : "Connect wallet"}
      </button>
    );
  }

  if (chainId !== chain.id) {
    return (
      <button type="button" className="btn btn-primary btn-sm" onClick={() => switchChain({ chainId: chain.id })}>
        Switch to Unichain Sepolia
      </button>
    );
  }

  return (
    <button type="button" className="pill" style={{ cursor: "pointer" }} onClick={() => disconnect()}>
      {short(address)}
    </button>
  );
}
