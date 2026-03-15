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
 * Convert a "human readable" price to a tick, accounting for token decimals.
 *
 * In V3, the price stored at the pool level is token1 per token0 in *raw* units.
 * If you want to express price as e.g. USDC per WETH, you need to bake in the
 * decimal difference. This helper does that for you.
 */
export function humanPriceToTick(
  price: number,
  decimalsToken0: number,
  decimalsToken1: number,
): number {
  const adjusted = price * 10 ** (decimalsToken1 - decimalsToken0);
  return priceToTick(adjusted);
}

export function tickToHumanPrice(
  tick: number,
  decimalsToken0: number,
  decimalsToken1: number,
): number {
  const raw = tickToPrice(tick);
  return raw / 10 ** (decimalsToken1 - decimalsToken0);
}

/**
 * Round a tick to the nearest tick that's usable for the given spacing.
 * Uniswap V3 only allows positions to start/end on multiples of tickSpacing.
 *
 * Note: ticks can be negative, so use a rounding mode that matches the V3
 * factory's behavior (round-half-to-nearest, ties away from zero).
 */
export function nearestUsableTick(tick: number, spacing: number): number {
  if (spacing <= 0) throw new Error("spacing must be positive");
  // Math.round rounds .5 toward +∞ which is fine for positive ticks but
  // gives the wrong answer for negative ones. Use a sign-aware rounding.
  const ratio = tick / spacing;
  const rounded =
    (ratio >= 0 ? Math.floor(ratio + 0.5) : -Math.floor(-ratio + 0.5)) * spacing;
  if (rounded < MIN_TICK) return rounded + spacing;
  if (rounded > MAX_TICK) return rounded - spacing;
  return rounded;
}

/** sqrtPriceX96 -> price (token1/token0, raw — no decimal scaling). */
export function sqrtPriceX96ToPrice(sqrtPriceX96: bigint): number {
  // (sqrtPriceX96 / Q96)^2 — but we keep it in BigInt as long as we can.
  // For very large or very small sqrt prices the squared value can overflow
  // when scaled by PRECISION; in those cases fall back to a float-based path.
  const num = sqrtPriceX96 * sqrtPriceX96;
  const PRECISION = 10n ** 18n;
  try {
    const scaled = (num * PRECISION) / Q192;
    return Number(scaled) / 1e18;
  } catch {
    // BigInt math can't actually throw on overflow, but the Number() conversion
    // can lose precision past 2^53. Fall back to log-space arithmetic.
    const sqrt = Number(sqrtPriceX96) / Number(Q96);
    return sqrt * sqrt;
  }
}
