import { Contract, JsonRpcProvider } from "ethers";
import { UNISWAP_V3_POOL_ABI } from "../abi/UniswapV3Pool";
import { ERC20_ABI } from "../abi/ERC20";
import { cached } from "../util/cache";

export interface PoolImmutables {
  address: string;
  token0: string;
  token1: string;
  fee: number;
  tickSpacing: number;
}

export interface PoolState {
  sqrtPriceX96: bigint;
  tick: number;
  liquidity: bigint;
}

export interface TokenInfo {
  address: string;
  symbol: string;
  decimals: number;
}

// Pools deployed by the canonical V3 factory only ever use 100, 500, 3000, or 10000.
// Custom-deployed pools can technically use anything; we validate but don't reject.
const KNOWN_FEE_TIERS = new Set([100, 500, 3000, 10000]);

export async function readImmutables(
  provider: JsonRpcProvider,
  pool: string,
): Promise<PoolImmutables> {
  const c = new Contract(pool, UNISWAP_V3_POOL_ABI, provider);
  const [token0, token1, fee, tickSpacing] = await Promise.all([
    c.token0(),
    c.token1(),
    c.fee(),
    c.tickSpacing(),
  ]);
  const feeNum = Number(fee);
  if (!KNOWN_FEE_TIERS.has(feeNum)) {
    // Not a deal-breaker — could be a custom pool. Just leave a breadcrumb.
    process.stderr.write(`note: pool ${pool} reports unusual fee tier ${feeNum}\n`);
  }
  return {
    address: pool,
    token0,
    token1,
    fee: feeNum,
    tickSpacing: Number(tickSpacing),
  };
}

export async function readState(
  provider: JsonRpcProvider,
  pool: string,
): Promise<PoolState> {
  const c = new Contract(pool, UNISWAP_V3_POOL_ABI, provider);
  const [slot0, liquidity] = await Promise.all([c.slot0(), c.liquidity()]);
  return {
    sqrtPriceX96: BigInt(slot0.sqrtPriceX96),
    tick: Number(slot0.tick),
    liquidity: BigInt(liquidity),
  };
}

export async function readToken(
  provider: JsonRpcProvider,
  address: string,
): Promise<TokenInfo> {
  // Token metadata never changes — cache for 30 days.
  return cached(`erc20:${address.toLowerCase()}`, 30 * 86400, async () => {
    const c = new Contract(address, ERC20_ABI, provider);
    const [symbol, decimals] = await Promise.all([c.symbol(), c.decimals()]);
    return { address, symbol, decimals: Number(decimals) };
  });
}

/** Read both tokens of a pool in one shot. */
export async function readBothTokens(
  provider: JsonRpcProvider,
  immut: PoolImmutables,
): Promise<{ token0: TokenInfo; token1: TokenInfo }> {
  const [token0, token1] = await Promise.all([
    readToken(provider, immut.token0),
    readToken(provider, immut.token1),
  ]);
  return { token0, token1 };
}
