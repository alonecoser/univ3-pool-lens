import { Contract, JsonRpcProvider } from "ethers";
import { UNISWAP_V3_POOL_ABI } from "../abi/UniswapV3Pool";

export interface TickLiquidity {
  tick: number;
  liquidityGross: bigint;
  liquidityNet: bigint;
  initialized: boolean;
}

/**
 * Walk the pool's tick bitmap range and read individual tick state.
 *
 * `from` and `to` should already be aligned to the pool's tickSpacing.
 * This is the slow path — for a wide range we want multicall, but the
 * straightforward version is useful for sanity-checking and small windows.
 */
export async function readTickRange(
  provider: JsonRpcProvider,
  pool: string,
  from: number,
  to: number,
  spacing: number,
): Promise<TickLiquidity[]> {
  if (from > to) throw new Error("from must be <= to");
  const c = new Contract(pool, UNISWAP_V3_POOL_ABI, provider);
  const out: TickLiquidity[] = [];
  for (let t = from; t <= to; t += spacing) {
    const r = await c.ticks(t);
    if (r.initialized) {
      out.push({
        tick: t,
        liquidityGross: BigInt(r.liquidityGross),
        liquidityNet: BigInt(r.liquidityNet),
        initialized: true,
      });
    }
  }
  return out;
}

/**
 * Compute the liquidity *active* at every initialized tick by walking
 * the net-liquidity deltas. This gives the histogram people typically
 * mean when they ask for "liquidity distribution".
 */
export function activeLiquidityProfile(
  ticks: TickLiquidity[],
  startingLiquidity: bigint,
): { tick: number; activeLiquidity: bigint }[] {
  const sorted = [...ticks].sort((a, b) => a.tick - b.tick);
  let liq = startingLiquidity;
  const result: { tick: number; activeLiquidity: bigint }[] = [];
  for (const t of sorted) {
    liq += t.liquidityNet;
    result.push({ tick: t.tick, activeLiquidity: liq });
  }
  return result;
}
