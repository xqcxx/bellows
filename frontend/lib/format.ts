export function short(addr?: string) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function fmtUnits(value: bigint | undefined, decimals: number, places = 4) {
  if (value === undefined) return "—";
  const neg = value < 0n;
  const v = neg ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  const frac = (v % base).toString().padStart(decimals, "0").slice(0, places).replace(/0+$/, "");
  return `${neg ? "-" : ""}${whole.toLocaleString("en-US")}${frac ? `.${frac}` : ""}`;
}

export function parseUnits(input: string, decimals: number): bigint {
  const [w = "0", f = ""] = input.trim().split(".");
  const frac = (f + "0".repeat(decimals)).slice(0, decimals);
  return BigInt(w || "0") * 10n ** BigInt(decimals) + BigInt(frac || "0");
}

export function pct(bps: number | bigint | undefined) {
  if (bps === undefined) return "—";
  return `${(Number(bps) / 100).toFixed(Number(bps) % 100 === 0 ? 0 : 1)}%`;
}

/// live / target, as a percentage of the curator's full shape
export function sidePct(live?: bigint, target?: bigint) {
  if (!live || !target || target === 0n) return 100;
  return Number((live * 100n) / target);
}
