import { JsonRpcProvider } from "ethers";

import { readImmutables, readState, PoolImmutables, PoolState } from "./pool";

export interface PoolSnapshot {
  block: number;
  immutables: PoolImmutables;
  state: PoolState;
  timestamp: number;
}

/** Snapshot pool state at a specific block. */
export async function snapshotAt(
  provider: JsonRpcProvider,
  pool: string,
  block: number,
): Promise<PoolSnapshot> {
  const blk = await provider.getBlock(block);
  if (!blk) throw new Error(`block ${block} not found`);

  // Immutables don't change, but we still load them per snapshot to keep
  // the data structure self-contained.
  const immut = await readImmutables(provider, pool);

  // ethers v6 supports blockTag overrides via Contract.connect or
  // contract.method({ blockTag }) — readState already accepts a connected
  // contract, but for snapshot we want to override block.
  const stateAtBlock = await readStateAtBlock(provider, pool, block);

  return {
    block,
    immutables: immut,
    state: stateAtBlock,
    timestamp: blk.timestamp,
  };
}

async function readStateAtBlock(
  provider: JsonRpcProvider,
  pool: string,
  block: number,
): Promise<PoolState> {
  const { Contract } = await import("ethers");
  const { UNISWAP_V3_POOL_ABI } = await import("../abi/UniswapV3Pool");
  const c = new Contract(pool, UNISWAP_V3_POOL_ABI, provider);
  const [slot0, liquidity] = await Promise.all([
    c.slot0({ blockTag: block }),
    c.liquidity({ blockTag: block }),
  ]);
  return {
    sqrtPriceX96: BigInt(slot0.sqrtPriceX96),
    tick: Number(slot0.tick),
    liquidity: BigInt(liquidity),
  };
}

export interface SnapshotDiff {
  before: PoolSnapshot;
  after: PoolSnapshot;
  tickDelta: number;
  liquidityDelta: bigint;
  priceDriftPct: number;
}

export function diffSnapshots(
  before: PoolSnapshot,
  after: PoolSnapshot,
): SnapshotDiff {
  const tickDelta = after.state.tick - before.state.tick;
  const liquidityDelta = after.state.liquidity - before.state.liquidity;

  // sqrtPriceX96 -> price ratio. We're not running it through the full
  // conversion because we just want a percentage.
  const ratio =
    Number(after.state.sqrtPriceX96) / Number(before.state.sqrtPriceX96);
  const priceDriftPct = (ratio * ratio - 1) * 100;

  return {
    before,
    after,
    tickDelta,
    liquidityDelta,
    priceDriftPct,
  };
}
