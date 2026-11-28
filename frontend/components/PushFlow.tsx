"use client";

import { useState } from "react";
import { useAccount, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { erc20Abi, swapRouterAbi } from "@/lib/abi";
import { MAX_SQRT_PRICE, MIN_SQRT_PRICE, SWAP_ROUTER, poolKey, token0, token1 } from "@/lib/config";

const SIZE = 10n ** 17n; // 0.1 token per demo swap

/// Testnet only: fire real one-sided swaps so judges can watch the hook react.
export function PushFlow({ onDone }: { onDone?: () => void }) {
  const { isConnected } = useAccount();
  const { writeContractAsync, isPending } = useWriteContract();
  const [hash, setHash] = useState<`0x${string}` | undefined>();
  const { isLoading: mining } = useWaitForTransactionReceipt({ hash });

  async function approveBoth() {
    for (const t of [token0, token1]) {
      await writeContractAsync({
        address: t.address,
        abi: erc20Abi,
        functionName: "approve",
        args: [SWAP_ROUTER, 2n ** 255n],
      });
    }
  }

  async function push(zeroForOne: boolean) {
    const tx = await writeContractAsync({
      address: SWAP_ROUTER,
      abi: swapRouterAbi,
      functionName: "swap",
      args: [
        poolKey,
        {
          zeroForOne,
          amountSpecified: -SIZE, // exact input
          sqrtPriceLimitX96: zeroForOne ? MIN_SQRT_PRICE + 1n : MAX_SQRT_PRICE - 1n,
        },
        { takeClaims: false, settleUsingBurn: false },
        "0x",
      ],
    });
    setHash(tx);
    onDone?.();
  }

  const busy = isPending || mining;

  return (
    <div style={{ paddingTop: 20 }}>
      <div className="eyebrow" style={{ marginBottom: 12 }}>
        TESTNET: PUSH THE FLOW
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button
          type="button"
          className="btn btn-sm"
          style={{ flex: "1 1 100px" }}
          disabled={!isConnected || busy}
          onClick={() => push(true)}
        >
          Sell swaps
        </button>
        <button
          type="button"
          className="btn btn-sm"
          style={{ flex: "1 1 100px" }}
          disabled={!isConnected || busy}
          onClick={approveBoth}
        >
          Approve router
        </button>
        <button
          type="button"
          className="btn btn-sm"
          style={{ flex: "1 1 100px" }}
          disabled={!isConnected || busy}
          onClick={() => push(false)}
        >
          Buy swaps
        </button>
      </div>
      <p className="muted" style={{ fontSize: 12.5, marginTop: 12 }}>
        {busy ? "Swapping…" : "A few swaps the same way cross the trigger, and the hook pulls that side back."}
      </p>
    </div>
  );
}
