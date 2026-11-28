"use client";

import { useAccount, useReadContracts } from "wagmi";
import { bellowsAbi, erc20Abi } from "./abi";
import { HOOK, token0, token1 } from "./config";

export type VaultState = {
  side: number; // 0 none, 1 buy pulled, 2 sell pulled
  imbalanceBps: bigint;
  targetBuy: bigint;
  targetSell: bigint;
  liveBuy: bigint;
  liveSell: bigint;
  totalShares: bigint;
  nextMoveAt: bigint;
};

export type VaultParams = {
  window: number;
  triggerBps: number;
  maxPullBps: number;
  floorBps: number;
  cooldown: number;
  feeBps: number;
};

/// Everything the vault screens read, in one multicall that refetches on each block.
export function useVault() {
  const { address } = useAccount();
  const hook = { address: HOOK, abi: bellowsAbi } as const;

  const { data, isLoading, refetch } = useReadContracts({
    contracts: [
      { ...hook, functionName: "vaultState" },
      { ...hook, functionName: "params" },
      { ...hook, functionName: "curator" },
      { ...hook, functionName: "sharesOf", args: [address ?? "0x0000000000000000000000000000000000000000"] },
      { address: token0.address, abi: erc20Abi, functionName: "balanceOf", args: [address ?? "0x0"] },
      { address: token1.address, abi: erc20Abi, functionName: "balanceOf", args: [address ?? "0x0"] },
      { address: token0.address, abi: erc20Abi, functionName: "allowance", args: [address ?? "0x0", HOOK] },
      { address: token1.address, abi: erc20Abi, functionName: "allowance", args: [address ?? "0x0", HOOK] },
    ],
    query: { refetchInterval: 4000 },
  });

  const raw = data?.[0]?.result as readonly unknown[] | undefined;
  const p = data?.[1]?.result as readonly unknown[] | undefined;

  const state: VaultState | undefined = raw
    ? {
        side: Number(raw[0]),
        imbalanceBps: raw[1] as bigint,
        targetBuy: raw[2] as bigint,
        targetSell: raw[3] as bigint,
        liveBuy: raw[4] as bigint,
        liveSell: raw[5] as bigint,
        totalShares: raw[6] as bigint,
        nextMoveAt: raw[7] as bigint,
      }
    : undefined;

  const params: VaultParams | undefined = p
    ? {
        window: Number(p[0]),
        triggerBps: Number(p[1]),
        maxPullBps: Number(p[2]),
        floorBps: Number(p[3]),
        cooldown: Number(p[4]),
        feeBps: Number(p[5]),
      }
    : undefined;

  return {
    state,
    params,
    curator: data?.[2]?.result as `0x${string}` | undefined,
    shares: (data?.[3]?.result as bigint) ?? 0n,
    balance0: (data?.[4]?.result as bigint) ?? 0n,
    balance1: (data?.[5]?.result as bigint) ?? 0n,
    allowance0: (data?.[6]?.result as bigint) ?? 0n,
    allowance1: (data?.[7]?.result as bigint) ?? 0n,
    isLoading,
    refetch,
  };
}

export function stateLabel(side: number) {
  if (side === 1) return "Pulled back · buy side";
  if (side === 2) return "Pulled back · sell side";
  return "Open";
}

export function stateLine(side: number, floorBps = 2400) {
  const floor = (floorBps / 100).toFixed(0);
  if (side === 1) return `Sellers pushing. Buy side pulled to ${floor}%.`;
  if (side === 2) return `Buyers pushing. Sell side pulled to ${floor}%.`;
  return "Flow is even. Both sides full.";
}
