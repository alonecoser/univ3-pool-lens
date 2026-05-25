import { Contract, Interface, JsonRpcProvider } from "ethers";
import { UNISWAP_V3_POOL_ABI } from "../abi/UniswapV3Pool";
import { buildCall, multiStaticCall } from "../util/multicall";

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
  if (spacing <= 0) throw new Error("spacing must be positive");
  // Align both ends to spacing — a slightly off-by-one on the upper bound
  // was occasionally skipping the last tick before this fix.
  const fromAligned = Math.ceil(from / spacing) * spacing;
  const toAligned = Math.floor(to / spacing) * spacing;
  const c = new Contract(pool, UNISWAP_V3_POOL_ABI, provider);
  const out: TickLiquidity[] = [];
  for (let t = fromAligned; t <= toAligned; t += spacing) {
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
 * Same as readTickRange but uses Multicall3 to bulk-read.
 * Cheaper for ranges spanning more than a handful of spacings.
 */
export async function readTickRangeBatched(
  provider: JsonRpcProvider,
  pool: string,
  from: number,
  to: number,
  spacing: number,
): Promise<TickLiquidity[]> {
  if (from > to) throw new Error("from must be <= to");
  const iface = new Interface(UNISWAP_V3_POOL_ABI);
  const calls: { tick: number; call: import("../util/multicall").BatchCall }[] = [];
  for (let t = from; t <= to; t += spacing) {
    calls.push({ tick: t, call: buildCall(iface, pool, "ticks", [t]) });
  }
  const decoded = await multiStaticCall(
    provider,
    calls.map((c) => c.call),
  );
  const out: TickLiquidity[] = [];
  decoded.forEach((d, i) => {
    if (!d) return;
    const arr = d as unknown[];
    if (!arr[7]) return; // not initialized
    out.push({
      tick: calls[i].tick,
      liquidityGross: BigInt(arr[0] as bigint | string),
      liquidityNet: BigInt(arr[1] as bigint | string),
      initialized: true,
    });
  });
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
