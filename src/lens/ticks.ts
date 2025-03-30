// Tick math utilities. Mirrors the Uniswap V3 TickMath library, just enough
// for what we need (price <-> tick, sqrt price, range tick spacing helpers).

const Q96 = 2n ** 96n;
const Q192 = 2n ** 192n;

// log(1.0001) — needed for converting prices to ticks. We do this in JS floats
// because the precision is fine for tick numbers; the on-chain math is in
// fixed-point but we're only using this for display/UI calculations.
const LOG_1_0001 = Math.log(1.0001);

export const MIN_TICK = -887272;
export const MAX_TICK = 887272;

/** Price (token1/token0, scaled by 1) -> tick. */
export function priceToTick(price: number): number {
  if (price <= 0) throw new Error("price must be > 0");
  return Math.floor(Math.log(price) / LOG_1_0001);
}

/** Tick -> price (token1/token0). */
export function tickToPrice(tick: number): number {
  return 1.0001 ** tick;
}

/**
 * Round a tick to the nearest tick that's usable for the given spacing.
 * Uniswap V3 only allows positions to start/end on multiples of tickSpacing.
 */
export function nearestUsableTick(tick: number, spacing: number): number {
  const rounded = Math.round(tick / spacing) * spacing;
  if (rounded < MIN_TICK) return rounded + spacing;
  if (rounded > MAX_TICK) return rounded - spacing;
  return rounded;
}

/** sqrtPriceX96 -> price (token1/token0, raw — no decimal scaling). */
export function sqrtPriceX96ToPrice(sqrtPriceX96: bigint): number {
  // (sqrtPriceX96 / Q96)^2 — but we keep it in BigInt as long as we can.
  const num = sqrtPriceX96 * sqrtPriceX96;
  // Convert to a double via Number(num / Q192*precision) / precision
  const PRECISION = 10n ** 18n;
  const scaled = (num * PRECISION) / Q192;
  return Number(scaled) / 1e18;
}
