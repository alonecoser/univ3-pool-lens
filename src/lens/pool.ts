import { Contract, JsonRpcProvider } from "ethers";
import { UNISWAP_V3_POOL_ABI } from "../abi/UniswapV3Pool";
import { ERC20_ABI } from "../abi/ERC20";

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
  return {
    address: pool,
    token0,
    token1,
    fee: Number(fee),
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
  const c = new Contract(address, ERC20_ABI, provider);
  const [symbol, decimals] = await Promise.all([c.symbol(), c.decimals()]);
  return { address, symbol, decimals: Number(decimals) };
}
