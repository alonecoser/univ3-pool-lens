// Impermanent loss math for V3 concentrated positions.
//
// References:
//   - "Strategic Liquidity Provision in Uniswap v3" — Heimbach, Wang, Wattenhofer
//   - Uniswap V3 whitepaper §6.2

import { tickToPrice } from "./ticks";

export interface RangePosition {
  tickLower: number;
  tickUpper: number;
  /** entry price expressed as token1/token0, raw (no decimal scaling) */
  entryPriceRaw: number;
}

/**
 * IL for a V3 range position, as a fraction of the *initial* value.
 *
 * Returns negative numbers (losses) and 0 (no IL).
 *
 * The math: a V3 position is equivalent to holding sqrt(P) of the geometric
 * mean of the range bounds. When the price moves out of range, the position
 * becomes 100% of one asset and the IL plateaus.
 */
export function impermanentLoss(
  position: RangePosition,
  currentPriceRaw: number,
): number {
  const pa = tickToPrice(position.tickLower);
  const pb = tickToPrice(position.tickUpper);
  const p0 = position.entryPriceRaw;
  const p = currentPriceRaw;

  if (p0 < pa || p0 > pb) {
    throw new Error("entry price must be inside the range");
  }

  // Value of the LP position at price p, normalized so V(p0) = 1.
  // For a V3 position L between [pa, pb], the value is:
  //   V(p) = L * (2*sqrt(p) - sqrt(pa) - p/sqrt(pb))    when pa <= p <= pb
  //   V(p) = L * (sqrt(pb) - sqrt(pa))                  when p > pb (all token0 -> token1)
  //   V(p) = L * p * (1/sqrt(pa) - 1/sqrt(pb))          when p < pa (all token1)
  const sqrtPa = Math.sqrt(pa);
  const sqrtPb = Math.sqrt(pb);

  function lpValue(price: number): number {
    if (price <= pa) return price * (1 / sqrtPa - 1 / sqrtPb);
    if (price >= pb) return sqrtPb - sqrtPa;
    return 2 * Math.sqrt(price) - sqrtPa - price / sqrtPb;
  }

  function holdValue(price: number, entry: number): number {
    // 50/50 hold value at entry was 1; as price moves, half stays at 1 and
    // half scales with price.
    return 0.5 + 0.5 * (price / entry);
  }

  const v0 = lpValue(p0);
  const vp = lpValue(p);
  const lpReturn = vp / v0;
  const holdReturn = holdValue(p, p0);

  return lpReturn / holdReturn - 1;
}

/** Sample IL across a price range, returns (price, il) points. */
export function sampleILCurve(
  position: RangePosition,
  priceFrom: number,
  priceTo: number,
  steps: number = 50,
): { price: number; il: number }[] {
  const out: { price: number; il: number }[] = [];
  const lp = position.entryPriceRaw;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const price = priceFrom + (priceTo - priceFrom) * t;
    let il = 0;
    try {
      il = impermanentLoss(position, price);
    } catch {
      // entry price outside range — caller built a bad input, surface as NaN.
      il = NaN;
    }
    out.push({ price, il });
  }
  return out;
}
