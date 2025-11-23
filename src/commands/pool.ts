import { JsonRpcProvider } from "ethers";

import { readImmutables, readState, readBothTokens } from "../lens/pool";
import { sqrtPriceX96ToPrice } from "../lens/ticks";
import { shortAddress } from "../util/format";

export interface PoolCmdOpts {
  pool: string;
  block?: number;
  json?: boolean;
}

export async function poolCommand(
  provider: JsonRpcProvider,
  opts: PoolCmdOpts,
): Promise<void> {
  const immut = await readImmutables(provider, opts.pool);
  const state = await readState(provider, opts.pool);
  const { token0, token1 } = await readBothTokens(provider, immut);

  const rawPrice = sqrtPriceX96ToPrice(state.sqrtPriceX96);
  const price = rawPrice / 10 ** (token1.decimals - token0.decimals);

  if (opts.json) {
    // Pretty-print the JSON for human eyeballing; if anyone wants compact JSON
    // they can pipe through `jq -c`.
    console.log(
      JSON.stringify(
        {
          pool: opts.pool,
          token0,
          token1,
          fee: immut.fee,
          tickSpacing: immut.tickSpacing,
          tick: state.tick,
          sqrtPriceX96: state.sqrtPriceX96.toString(),
          liquidity: state.liquidity.toString(),
          price,
          block: opts.block ?? null,
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log(`${token0.symbol} / ${token1.symbol}    fee ${immut.fee / 10000}%`);
  console.log(`address       ${shortAddress(opts.pool)}`);
  console.log(`tick          ${state.tick}`);
  console.log(
    `price         ${price.toPrecision(8)} ${token1.symbol} per ${token0.symbol}`,
  );
  console.log(`liquidity     ${state.liquidity.toString()}`);
}
