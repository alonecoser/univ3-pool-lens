import { JsonRpcProvider } from "ethers";

import { readImmutables, readState, readBothTokens } from "../lens/pool";
import { sqrtPriceX96ToPrice, tickToPrice } from "../lens/ticks";
import { spacingForFee } from "../lens/feeTier";
import { impermanentLoss, sampleILCurve } from "../lens/il";
import { renderHistogram } from "../util/histogram";

export interface RangeCmdOpts {
  pool: string;
  tickLower: number;
  tickUpper: number;
  json?: boolean;
}

export async function rangeCommand(
  provider: JsonRpcProvider,
  opts: RangeCmdOpts,
): Promise<void> {
  const immut = await readImmutables(provider, opts.pool);
  const state = await readState(provider, opts.pool);
  const { token0, token1 } = await readBothTokens(provider, immut);

  const spacing = immut.tickSpacing || spacingForFee(immut.fee);
  if (opts.tickLower % spacing !== 0 || opts.tickUpper % spacing !== 0) {
    process.stderr.write(
      `note: range bounds will be aligned to tickSpacing ${spacing}\n`,
    );
  }

  const entryPriceRaw = sqrtPriceX96ToPrice(state.sqrtPriceX96);
  const lowerPriceRaw = tickToPrice(opts.tickLower);
  const upperPriceRaw = tickToPrice(opts.tickUpper);

  const decimalAdj = 10 ** (token1.decimals - token0.decimals);
  const lowerHuman = lowerPriceRaw / decimalAdj;
  const upperHuman = upperPriceRaw / decimalAdj;
  const entryHuman = entryPriceRaw / decimalAdj;

  // IL at -50% / -25% / +25% / +50% from entry (raw price scale)
  const movements = [-0.5, -0.25, 0, 0.25, 0.5];
  const ilRows = movements.map((m) => {
    const p = entryPriceRaw * (1 + m);
    let il = 0;
    try {
      il = impermanentLoss(
        {
          tickLower: opts.tickLower,
          tickUpper: opts.tickUpper,
          entryPriceRaw,
        },
        p,
      );
    } catch (e) {
      il = NaN;
    }
    return { move: m, price: p / decimalAdj, il };
  });

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          pool: opts.pool,
          range: {
            tickLower: opts.tickLower,
            tickUpper: opts.tickUpper,
            priceLower: lowerHuman,
            priceUpper: upperHuman,
          },
          entryPrice: entryHuman,
          ilProjections: ilRows,
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log(`${token0.symbol} / ${token1.symbol}    ${immut.fee / 10000}%`);
  console.log(
    `range  [${lowerHuman.toPrecision(6)} .. ${upperHuman.toPrecision(6)}] ${token1.symbol}/${token0.symbol}`,
  );
  console.log(`entry  ${entryHuman.toPrecision(6)} ${token1.symbol}/${token0.symbol}`);
  console.log("");
  console.log("IL projection (vs 50/50 hold):");
  for (const r of ilRows) {
    const sign = r.move >= 0 ? "+" : "";
    const ilPct = (r.il * 100).toFixed(2);
    console.log(
      `  ${sign}${(r.move * 100).toFixed(0)}%  →  price ${r.price.toPrecision(6)}  IL ${ilPct}%`,
    );
  }

  // ASCII curve
  const samples = sampleILCurve(
    { tickLower: opts.tickLower, tickUpper: opts.tickUpper, entryPriceRaw },
    entryPriceRaw * 0.5,
    entryPriceRaw * 1.5,
    24,
  );
  console.log("\nIL curve (-50% to +50%):");
  console.log(
    renderHistogram(
      samples.map((s) => ({
        label: (s.price / decimalAdj).toPrecision(4),
        // shift so that 0% IL renders as the longest bar
        value: 1 + s.il,
      })),
      { width: 32 },
    ),
  );
}
