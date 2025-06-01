/** Compact human-readable format for big numbers. 1234567 -> 1.23M */
export function compact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e12) return (n / 1e12).toFixed(2) + "T";
  if (abs >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (abs >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (abs >= 1e3) return (n / 1e3).toFixed(2) + "K";
  return n.toFixed(2);
}

/** Convert a raw token amount (BigInt of base units) to a JS number. */
export function fromUnits(amount: bigint, decimals: number): number {
  // Avoid losing precision for big numbers — split into integer + fractional.
  const div = 10n ** BigInt(decimals);
  const whole = amount / div;
  const frac = amount % div;
  return Number(whole) + Number(frac) / Number(div);
}

export function shortAddress(addr: string): string {
  if (addr.length < 10) return addr;
  return addr.slice(0, 6) + "…" + addr.slice(-4);
}
