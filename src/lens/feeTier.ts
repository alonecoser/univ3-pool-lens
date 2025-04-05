// Mapping from fee (in 1e-6) to the canonical tick spacing.
// Numbers come from the V3 factory's feeAmountTickSpacing mapping.
export const FEE_TIER_SPACING: Record<number, number> = {
  100: 1,
  500: 10,
  3000: 60,
  10000: 200,
};

export function spacingForFee(fee: number): number {
  const s = FEE_TIER_SPACING[fee];
  if (s === undefined) {
    throw new Error(
      `unknown fee tier ${fee} — pass a custom tickSpacing if this is a non-standard pool`,
    );
  }
  return s;
}
