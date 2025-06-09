import { JsonRpcProvider, Contract } from "ethers";
import { UNISWAP_V3_POOL_ABI } from "../abi/UniswapV3Pool";
import { tickToPrice } from "./ticks";

export interface FeeYieldEstimate {
  feeApr: number;          // annualized, decimal (0.12 = 12%)
  fees24h: number;         // fees collected in last 24h, in token1 units
  volume24h: number;       // estimated swap volume in last 24h, token1 units
  windowSeconds: number;
}

/**
 * Crude fee APR estimate based on the difference in feeGrowthGlobal between
 * two blocks. Caller passes a recent block + an older block (~1 day apart).
 *
 * This is an approximation. Subgraph data is more accurate. Use this when you
 * want a quick sanity check without standing up an indexer.
 */
export async function estimateFeeYield(
  provider: JsonRpcProvider,
  pool: string,
  liveLiquidityFloat: number,
  refBlock: number,
  nowBlock: number,
): Promise<FeeYieldEstimate> {
  const c = new Contract(pool, UNISWAP_V3_POOL_ABI, provider);

  const [g0now, g1now, g0ref, g1ref, refBlk, nowBlk] = await Promise.all([
    c.feeGrowthGlobal0X128({ blockTag: nowBlock }),
    c.feeGrowthGlobal1X128({ blockTag: nowBlock }),
    c.feeGrowthGlobal0X128({ blockTag: refBlock }),
    c.feeGrowthGlobal1X128({ blockTag: refBlock }),
    provider.getBlock(refBlock),
    provider.getBlock(nowBlock),
  ]);

  if (!refBlk || !nowBlk) throw new Error("missing block");
  const dt = nowBlk.timestamp - refBlk.timestamp;
  if (dt <= 0) throw new Error("ref block must be earlier than now block");

  // Convert feeGrowth deltas (per-unit-liquidity, X128) to absolute fees by
  // multiplying by liquidity and dividing by 2^128. We keep this in floating
  // point — the absolute precision doesn't matter much for an APR estimate.
  const Q128 = 2 ** 128;
  const dg0 = Number(BigInt(g0now) - BigInt(g0ref));
  const dg1 = Number(BigInt(g1now) - BigInt(g1ref));

  // Treat both sides as denominated in token1 with a 1:1 placeholder; the
  // caller has the prices to convert if they want to.
  const fees = ((dg0 + dg1) * liveLiquidityFloat) / Q128;
  const fees24h = (fees / dt) * 86400;
  const feeApr = liveLiquidityFloat > 0 ? (fees24h * 365) / liveLiquidityFloat : 0;

  // Volume is fees / fee-tier; we approximate. Caller knows the fee tier.
  return {
    fees24h,
    feeApr,
    volume24h: 0, // populated by caller — they have the fee tier
    windowSeconds: dt,
  };
}

// Helper kept here so consumers don't have to remember the conversion.
export function priceAtTickHuman(
  tick: number,
  decimalsToken0: number,
  decimalsToken1: number,
): number {
  const raw = tickToPrice(tick);
  return raw / 10 ** (decimalsToken1 - decimalsToken0);
}
