const env = (k: string, fallback = "") => process.env[k] ?? fallback;

export const HOOK = env("NEXT_PUBLIC_HOOK_ADDRESS") as `0x${string}`;
export const SWAP_ROUTER = env("NEXT_PUBLIC_SWAP_ROUTER") as `0x${string}`;

export const token0 = {
  address: env("NEXT_PUBLIC_TOKEN0") as `0x${string}`,
  symbol: env("NEXT_PUBLIC_TOKEN0_SYMBOL", "tETH"),
  decimals: Number(env("NEXT_PUBLIC_TOKEN0_DECIMALS", "18")),
};

export const token1 = {
  address: env("NEXT_PUBLIC_TOKEN1") as `0x${string}`,
  symbol: env("NEXT_PUBLIC_TOKEN1_SYMBOL", "tUSDC"),
  decimals: Number(env("NEXT_PUBLIC_TOKEN1_DECIMALS", "6")),
};

export const poolKey = {
  currency0: token0.address,
  currency1: token1.address,
  fee: Number(env("NEXT_PUBLIC_FEE", "3000")),
  tickSpacing: Number(env("NEXT_PUBLIC_TICK_SPACING", "60")),
  hooks: HOOK,
} as const;

export const pairName = `${token0.symbol} / ${token1.symbol}`;

/// One vault is deployed per hook address, so the list is this one for now.
export const vaults = [{ address: HOOK, pair: pairName }];

export const MIN_SQRT_PRICE = 4295128740n;
export const MAX_SQRT_PRICE = 1461446703485210103287273052203988822378723970341n;

export const isConfigured = Boolean(HOOK && token0.address && token1.address);
