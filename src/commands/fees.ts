import { JsonRpcProvider } from "ethers";

import { readImmutables, readState, readBothTokens } from "../lens/pool";
import { estimateFeeYield } from "../lens/fees";
import { CHAINS } from "../chain/config";
import { SupportedChain } from "../chain/provider";

export interface FeesCmdOpts {
  pool: string;
  chain: SupportedChain;
  windowSeconds?: number;
  json?: boolean;
}

const ONE_DAY = 86400;

export async function feesCommand(
  provider: JsonRpcProvider,
  opts: FeesCmdOpts,
): Promise<void> {
  const cfg = CHAINS[opts.chain];
  const windowSeconds = opts.windowSeconds ?? ONE_DAY;
  const blocksBack = Math.floor(windowSeconds / cfg.avgBlockSeconds);

  const nowBlock = await provider.getBlockNumber();
  const refBlock = nowBlock - blocksBack;

  const [immut, state, tokens] = await Promise.all([
    readImmutables(provider, opts.pool),
    readState(provider, opts.pool),
    readBothTokens(provider, await readImmutables(provider, opts.pool)),
  ]);

  const liveLiq = Number(state.liquidity);
  const yieldEst = await estimateFeeYield(
    provider,
    opts.pool,
    liveLiq,
    refBlock,
    nowBlock,
  );

  if (opts.json) {
    console.log(JSON.stringify({ ...yieldEst, refBlock, nowBlock }, null, 2));
    return;
  }

  console.log(`${tokens.token0.symbol} / ${tokens.token1.symbol}    ${immut.fee / 10000}%`);
  console.log(`window        ${(yieldEst.windowSeconds / 3600).toFixed(1)}h`);
  console.log(`fees in win   ${yieldEst.fees24h.toExponential(3)} (raw L-units)`);
  console.log(`fee APR       ${(yieldEst.feeApr * 100).toFixed(2)}% (very rough)`);
  console.log(``);
  console.log(`note: this is a sanity-check estimate. For real numbers, use a subgraph.`);
}
