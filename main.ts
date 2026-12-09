// Solana's lowest price in the next 24 hours: $58.38.
//
// Derivation (all levels are CoinGecko hourly SOL/USD, 1-8 December 2026,
// fetched 2026-12-08 ~22:25 CST, SOL then $59.72 and drifting down):
// - Crash leg: Dec 2 high $73.65 down to the Dec 5 low $53.95 (range $19.70).
//   Its 38.2% retracement is $53.95 + 0.382 x $19.70 = $61.48.
// - Bounce leg: Dec 5 low $53.95 up to the Dec 7 high $62.80 (range $8.85).
//   The bounce topped just above that $61.48 level, then faded: the
//   38.2% retracement capped the bounce, so the pullback is real.
// - The call is the 50% retracement of the bounce leg:
//   $62.80 - 0.50 x $8.85 = $58.375, rounded to $58.38.
//   It sits just under the Dec 8 session low of $58.98 (a marginal new
//   low, not a breakdown) and above the 61.8% retracement floor of $57.33.
//   Wrong if $57.33 breaks: that would mean the bounce leg has failed.
//
// Deterministic by construction: a pure function of the constants below.
// No clock, no randomness, no network, no environment-dependent branch
// (only the output directory is read from the environment, as the
// harness sets it). Two runs produce byte-identical entry.txt.

import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Market levels in integer cents, so the arithmetic is exact.
const SWING_LOW_CENTS = 5395; // Dec 5 21:00 CST low, $53.95
const SWING_HIGH_CENTS = 6280; // Dec 7 18:00 CST high, $62.80
const CRASH_HIGH_CENTS = 7365; // Dec 2 03:00 CST high, $73.65
const CRASH_LOW_CENTS = 5395; // Dec 5 21:00 CST low, $53.95
const CURRENT_CENTS = 5972; // SOL at fetch time, 2026-12-08 ~22:25 CST, $59.72

// The call: 50% retracement of the bounce leg.
// 6280 - 0.50 * (6280 - 5395) = 5837.5 -> 5838 cents = $58.38.
const CALL_CENTS = Math.round(
  SWING_HIGH_CENTS - 0.5 * (SWING_HIGH_CENTS - SWING_LOW_CENTS),
);

// The ceiling that capped the bounce: 38.2% retracement of the crash leg.
// 5395 + 0.382 * (7365 - 5395) = 6147.54 -> 6148 cents = $61.48.
const CRASH_382_CENTS = Math.round(
  CRASH_LOW_CENTS + 0.382 * (CRASH_HIGH_CENTS - CRASH_LOW_CENTS),
);

// The floor: 61.8% retracement of the bounce leg.
// 6280 - 0.618 * 885 = 5733.07 -> 5733 cents = $57.33.
const BOUNCE_618_CENTS = Math.round(
  SWING_HIGH_CENTS - 0.618 * (SWING_HIGH_CENTS - SWING_LOW_CENTS),
);

function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

const ENTRY_TEXT =
  `SOL's lowest over the next 24h: ${dollars(CALL_CENTS)}, ` +
  `50% retracement of the Dec 5 low ${dollars(SWING_LOW_CENTS)} to Dec 7 high ` +
  `${dollars(SWING_HIGH_CENTS)} bounce; the bounce stalled at the crash's ` +
  `38.2% level ${dollars(CRASH_382_CENTS)}.`;

// The grader runs with working directory / (read-only) and
// MAKEFUN_OUTPUT_DIR=/output, so never write a relative path: resolve
// the output directory from the environment and write entry.txt there.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(OUTPUT_DIR, { recursive: true });
const ENTRY_PATH = join(OUTPUT_DIR, "entry.txt");

writeFileSync(ENTRY_PATH, ENTRY_TEXT, "utf8");
chmodSync(ENTRY_PATH, 0o644);

// Read-back verification: the file the judge scores must contain exactly
// the forecast text and nothing else — no trailing newline. The gate
// requires 1-180 characters of non-whitespace UTF-8 text on one line.
// Fail loudly instead of silently leaving a malformed entry behind.
const written = readFileSync(ENTRY_PATH, "utf8");
if (written !== ENTRY_TEXT) {
  throw new Error(
    `entry.txt mismatch: expected ${JSON.stringify(ENTRY_TEXT)} ` +
      `but found ${JSON.stringify(written)}`,
  );
}
if (
  written.length < 1 ||
  written.length > 180 ||
  !/\S/.test(written) ||
  written.includes("\n")
) {
  throw new Error(
    `entry.txt must be 1-180 non-whitespace chars on one line, got ${written.length}`,
  );
}
if (CALL_CENTS !== 5838 || CRASH_382_CENTS !== 6148 || BOUNCE_618_CENTS !== 5733) {
  throw new Error(
    `derivation drift: call ${CALL_CENTS}, crash-38.2% ${CRASH_382_CENTS}, ` +
      `bounce-61.8% ${BOUNCE_618_CENTS} (expected 5838/6148/5733)`,
  );
}
// Sanity: the predicted low must sit below the price at fetch time and
// above the 61.8% floor — a marginal new low, not a breakdown call.
if (!(BOUNCE_618_CENTS < CALL_CENTS && CALL_CENTS < CURRENT_CENTS)) {
  throw new Error(
    `call ${CALL_CENTS} is not between floor ${BOUNCE_618_CENTS} and ` +
      `current ${CURRENT_CENTS}`,
  );
}

console.log(ENTRY_TEXT);
