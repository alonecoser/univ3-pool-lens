// Library entry point — re-export the bits useful to other projects.

export {
  readImmutables,
  readState,
  readToken,
  readBothTokens,
  type PoolImmutables,
  type PoolState,
  type TokenInfo,
} from "./lens/pool";

export {
  priceToTick,
  tickToPrice,
  humanPriceToTick,
  tickToHumanPrice,
  nearestUsableTick,
  sqrtPriceX96ToPrice,
  MIN_TICK,
  MAX_TICK,
} from "./lens/ticks";

export {
  readTickRange,
  readTickRangeBatched,
  activeLiquidityProfile,
  type TickLiquidity,
} from "./lens/liquidity";

export {
  impermanentLoss,
  sampleILCurve,
  type RangePosition,
} from "./lens/il";

export { estimateFeeYield, type FeeYieldEstimate } from "./lens/fees";
export { snapshotAt, diffSnapshots, type PoolSnapshot, type SnapshotDiff } from "./lens/snapshot";

export { spacingForFee, FEE_TIER_SPACING } from "./lens/feeTier";

export { getProvider, type SupportedChain } from "./chain/provider";
export { CHAINS, type ChainConfig } from "./chain/config";
