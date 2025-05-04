#!/usr/bin/env node
import "dotenv/config";

import { getProvider, SupportedChain } from "./chain/provider";
import { readImmutables, readState, readBothTokens } from "./lens/pool";
import { sqrtPriceX96ToPrice } from "./lens/ticks";

function usage(): never {
  process.stderr.write(`usage: lens <pool-address> [--chain mainnet|arbitrum|base|optimism|polygon]\n`);
  process.exit(1);
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.length === 0) usage();

  let pool: string | null = null;
  let chain: SupportedChain = "mainnet";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--chain") chain = argv[++i] as SupportedChain;
    else if (!pool) pool = argv[i];
  }
  if (!pool) usage();

  const provider = getProvider(chain);
  const immut = await readImmutables(provider, pool);
  const state = await readState(provider, pool);
  const { token0, token1 } = await readBothTokens(provider, immut);

  const rawPrice = sqrtPriceX96ToPrice(state.sqrtPriceX96);
  const decimalAdjusted = rawPrice / 10 ** (token1.decimals - token0.decimals);

  console.log(`pool          ${pool}`);
  console.log(`chain         ${chain}`);
  console.log(`pair          ${token0.symbol} / ${token1.symbol}`);
  console.log(`fee           ${immut.fee / 10000}%`);
  console.log(`tick          ${state.tick}`);
  console.log(`price         ${decimalAdjusted.toPrecision(8)} ${token1.symbol} per ${token0.symbol}`);
  console.log(`liquidity     ${state.liquidity.toString()}`);
}

main().catch((err) => {
  process.stderr.write(`error: ${err.message ?? err}\n`);
  process.exit(1);
});
