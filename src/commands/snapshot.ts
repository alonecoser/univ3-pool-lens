import { JsonRpcProvider } from "ethers";

import { snapshotAt, diffSnapshots } from "../lens/snapshot";
import { readBothTokens } from "../lens/pool";

export interface SnapshotCmdOpts {
  pool: string;
  fromBlock: number;
  toBlock: number;
  json?: boolean;
}

export async function snapshotCommand(
  provider: JsonRpcProvider,
  opts: SnapshotCmdOpts,
): Promise<void> {
  const [before, after] = await Promise.all([
    snapshotAt(provider, opts.pool, opts.fromBlock),
    snapshotAt(provider, opts.pool, opts.toBlock),
  ]);
  const diff = diffSnapshots(before, after);
  const tokens = await readBothTokens(provider, before.immutables);

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          ...diff,
          before: { ...diff.before, state: { ...diff.before.state, sqrtPriceX96: diff.before.state.sqrtPriceX96.toString(), liquidity: diff.before.state.liquidity.toString() } },
          after: { ...diff.after, state: { ...diff.after.state, sqrtPriceX96: diff.after.state.sqrtPriceX96.toString(), liquidity: diff.after.state.liquidity.toString() } },
          liquidityDelta: diff.liquidityDelta.toString(),
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log(`${tokens.token0.symbol} / ${tokens.token1.symbol}    ${before.immutables.fee / 10000}%`);
  console.log(`from block    ${opts.fromBlock} (ts ${before.timestamp})`);
  console.log(`to   block    ${opts.toBlock} (ts ${after.timestamp})`);
  console.log(`elapsed       ${after.timestamp - before.timestamp}s`);
  console.log(``);
  console.log(`tick          ${before.state.tick} -> ${after.state.tick}  (Δ ${diff.tickDelta})`);
  console.log(`liquidity     ${before.state.liquidity} -> ${after.state.liquidity}`);
  console.log(`              Δ ${diff.liquidityDelta.toString()}`);
  console.log(`price drift   ${diff.priceDriftPct.toFixed(4)}%`);
}
