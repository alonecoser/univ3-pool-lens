// Run with: npx ts-node test/ticks.test.ts
//
// Tiny home-grown test harness — fine for the volume of testing we have.

import {
  priceToTick,
  tickToPrice,
  nearestUsableTick,
  humanPriceToTick,
  tickToHumanPrice,
  MIN_TICK,
  MAX_TICK,
} from "../src/lens/ticks";

let passed = 0;
let failed = 0;

function expect(actual: unknown, expected: unknown, label: string): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passed++;
  } else {
    failed++;
    console.error(`✗ ${label}`);
    console.error(`  expected ${JSON.stringify(expected)}`);
    console.error(`  got      ${JSON.stringify(actual)}`);
  }
}

function close(actual: number, expected: number, eps: number, label: string): void {
  const ok = Math.abs(actual - expected) <= eps;
  if (ok) {
    passed++;
  } else {
    failed++;
    console.error(`✗ ${label}`);
    console.error(`  expected ${expected} ± ${eps}`);
    console.error(`  got      ${actual}`);
  }
}

// price=1 maps to tick 0
expect(priceToTick(1), 0, "priceToTick(1) -> 0");

// 1.0001^10 should round-trip via priceToTick
close(priceToTick(1.0001 ** 10), 10, 0, "priceToTick(1.0001^10) ≈ 10");

// tickToPrice(0) is exactly 1
expect(tickToPrice(0), 1, "tickToPrice(0) -> 1");

// nearestUsableTick should snap
expect(nearestUsableTick(123, 60), 120, "nearestUsableTick(123, 60) -> 120");
expect(nearestUsableTick(150, 60), 180, "nearestUsableTick(150, 60) -> 180");
expect(nearestUsableTick(-150, 60), -180, "nearestUsableTick(-150, 60) -> -180");
expect(nearestUsableTick(-30, 60), -60, "nearestUsableTick(-30, 60) — ties away from zero");

// ── Regression: negative-tick rounding (b33eb18) ──
// Math.round rounds -0.5 toward +∞ (i.e. to 0), which produced the wrong
// nearest usable tick for negative ticks sitting exactly at a half-spacing
// boundary.  The fix uses sign-aware "round half away from zero" instead.
//
// Verify all negative half-spacing boundaries round *away* from zero:

// spacing 60: -30 / 60 = -0.5 → must round to -1 * 60 = -60 (not 0)
expect(nearestUsableTick(-30, 60), -60, "regression: -30 / 60 ties away from zero");

// spacing 10: -5 / 10 = -0.5
expect(nearestUsableTick(-5, 10), -10, "regression: -5 / 10 ties away from zero");

// spacing 200: -100 / 200 = -0.5
expect(nearestUsableTick(-100, 200), -200, "regression: -100 / 200 ties away from zero");

// spacing 1: -0.5 is impossible (integer tick), but -1 / 2 = -0.5 with spacing 2
expect(nearestUsableTick(-1, 2), -2, "regression: -1 / 2 ties away from zero");

// Symmetry: positive ties should still round away from zero (toward +∞)
expect(nearestUsableTick(30, 60), 60, "regression: +30 / 60 ties away from zero (positive)");
expect(nearestUsableTick(5, 10), 10, "regression: +5 / 10 ties away from zero (positive)");

// Non-tie negative ticks should still round to nearest
expect(nearestUsableTick(-29, 60), 0, "regression: -29 / 60 rounds toward zero");
expect(nearestUsableTick(-31, 60), -60, "regression: -31 / 60 rounds away from zero");
expect(nearestUsableTick(-89, 60), -60, "regression: -89 / 60 rounds toward zero");
expect(nearestUsableTick(-91, 60), -120, "regression: -91 / 60 rounds away from zero");

// Larger negative half-spacing boundary
expect(nearestUsableTick(-500, 200), -600, "regression: -500 / 200 = -2.5 → -600");

// Exact multiples should stay put
expect(nearestUsableTick(-60, 60), -60, "regression: -60 / 60 = exact multiple");
expect(nearestUsableTick(-120, 60), -120, "regression: -120 / 60 = exact multiple");

// spacing validation
try {
  nearestUsableTick(0, 0);
  failed++;
  console.error("✗ nearestUsableTick(0, 0) should throw");
} catch {
  passed++;
}
try {
  nearestUsableTick(0, -10);
  failed++;
  console.error("✗ nearestUsableTick(0, -10) should throw");
} catch {
  passed++;
}

// nearestUsableTick should clamp at MIN_TICK / MAX_TICK
expect(
  nearestUsableTick(MIN_TICK - 100, 60),
  Math.round((MIN_TICK - 100) / 60) * 60 + 60,
  "nearestUsableTick clamps at MIN_TICK",
);

// human price round-trip — say WETH/USDC at $4000
//   token0 = WETH (18 dec), token1 = USDC (6 dec)
//   $4000 USDC per ETH human -> raw = 4000 * 10^(6-18) = 4e-9
const t = humanPriceToTick(4000, 18, 6);
close(tickToHumanPrice(t, 18, 6), 4000, 0.5, "WETH/USDC round-trip");

// invalid inputs throw
try {
  priceToTick(0);
  failed++;
  console.error("✗ priceToTick(0) should throw");
} catch {
  passed++;
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
