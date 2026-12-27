/**
 * Offline time boost: banked real time the player spends to run the game
 * faster or to jump it forward. Every spend converts at a rate below 1, so the
 * game time gained is the bank spent times the rate.
 */

const MINUTE_MS = 60_000;

/** The most boost the bank holds before any Faith buy. */
export const MAX_OFFLINE_BANK_MS = 24 * 60 * MINUTE_MS;

/** How much each Time Bank buy adds to the bank's cap. */
export const OFFLINE_BANK_PER_BUY_MS = 12 * 60 * MINUTE_MS;

/** The most boost the bank holds with `buys` Time Bank buys. */
export const getOfflineBankCapMs = (buys: number): number => MAX_OFFLINE_BANK_MS + buys * OFFLINE_BANK_PER_BUY_MS;

/**
 * The longest gap a running game catches up by processing ticks straight
 * away; time lost beyond it goes to the bank instead.
 */
export const CATCHUP_MAX_MS = 2.5 * MINUTE_MS;

/** Running faster: `speed` ticks per interval, paid from the bank at `rate`. */
export const BOOST_SPEEDS: readonly { speed: number; rate: number }[] = [
  { speed: 2, rate: 0.85 },
  { speed: 3, rate: 0.7 },
];

/** Jumping ahead: `minutes` of game time at once, paid from the bank at `rate`. */
export const BOOST_JUMPS: readonly { minutes: number; rate: number }[] = [
  { minutes: 2.5, rate: 0.6 },
  { minutes: 5, rate: 0.6 },
  { minutes: 10, rate: 0.55 },
];

/** The bank a jump of `minutes` game minutes costs, in milliseconds. */
export const getJumpCostMs = (minutes: number, rate: number): number => minutes * MINUTE_MS / rate;
