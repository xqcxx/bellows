export const bellowsAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amount0", type: "uint256" },
      { name: "amount1", type: "uint256" },
    ],
    outputs: [{ name: "shares", type: "uint256" }],
  },
  {
    type: "function",
    name: "withdraw",
    stateMutability: "nonpayable",
    inputs: [{ name: "shares", type: "uint256" }],
    outputs: [
      { name: "amount0", type: "uint256" },
      { name: "amount1", type: "uint256" },
    ],
  },
  { type: "function", name: "compound", stateMutability: "nonpayable", inputs: [], outputs: [] },
  {
    type: "function",
    name: "collectFee",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [{ name: "minted", type: "uint256" }],
  },
  {
    type: "function",
    name: "vaultState",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "side", type: "uint8" },
      { name: "imbalanceBps", type: "int256" },
      { name: "targetBuy", type: "uint128" },
      { name: "targetSell", type: "uint128" },
      { name: "liveBuy", type: "uint128" },
      { name: "liveSell", type: "uint128" },
      { name: "totalShares", type: "uint256" },
      { name: "nextMoveAt", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "params",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "window", type: "uint32" },
      { name: "triggerBps", type: "uint16" },
      { name: "maxPullBps", type: "uint16" },
      { name: "floorBps", type: "uint16" },
      { name: "cooldown", type: "uint32" },
      { name: "feeBps", type: "uint16" },
    ],
  },
  {
    type: "function",
    name: "sharesOf",
    stateMutability: "view",
    inputs: [{ name: "", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "liquidityPerShare",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  { type: "function", name: "curator", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "address" }] },
  {
    type: "event",
    name: "Flinched",
    inputs: [
      { name: "side", type: "uint8", indexed: false },
      { name: "imbalanceBps", type: "int256", indexed: false },
      { name: "liveBuy", type: "uint128", indexed: false },
      { name: "liveSell", type: "uint128", indexed: false },
    ],
  },
  {
    type: "event",
    name: "Reopened",
    inputs: [
      { name: "imbalanceBps", type: "int256", indexed: false },
      { name: "liveBuy", type: "uint128", indexed: false },
      { name: "liveSell", type: "uint128", indexed: false },
    ],
  },
] as const;

export const erc20Abi = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  { type: "function", name: "faucet", stateMutability: "nonpayable", inputs: [], outputs: [] },
] as const;

/// v4-core PoolSwapTest, used only for the testnet demo swaps.
export const swapRouterAbi = [
  {
    type: "function",
    name: "swap",
    stateMutability: "payable",
    inputs: [
      {
        name: "key",
        type: "tuple",
        components: [
          { name: "currency0", type: "address" },
          { name: "currency1", type: "address" },
          { name: "fee", type: "uint24" },
          { name: "tickSpacing", type: "int24" },
          { name: "hooks", type: "address" },
        ],
      },
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "zeroForOne", type: "bool" },
          { name: "amountSpecified", type: "int256" },
          { name: "sqrtPriceLimitX96", type: "uint160" },
        ],
      },
      {
        name: "testSettings",
        type: "tuple",
        components: [
          { name: "takeClaims", type: "bool" },
          { name: "settleUsingBurn", type: "bool" },
        ],
      },
      { name: "hookData", type: "bytes" },
    ],
    outputs: [{ name: "delta", type: "int256" }],
  },
] as const;
