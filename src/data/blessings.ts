import type { InfluenceKey } from './monuments.js';

/**
 * Channelling Blessings: a project built in the City Center by the staffed
 * acolytes. A finished Blessing is a charge the avatar carries into the
 * next loop. See `game_design/blessings.md`.
 */

/**
 * The Channelling Blessings def: the job whose workers build it. A project that
 * is switched on while this job has no workers makes no
 * progress, which raises the `unstaffed_project` job warning.
 */
export const BLESSING_PROJECT = {
  id: 'channelling_blessings',
  jobId: 'acolyte',
  /** The tech that opens the project. */
  requiresTech: 'rites_of_blessing',
} as const;

/**
 * The fraction of one Blessing a acolyte of neutral faith efficiency (100)
 * completes each second. A worker scales it by `faithEfficiency / 100`.
 */
export const BLESSING_PROGRESS_PER_SECOND = 0.0005;

/** The influence bill of the first copy. */
export const BLESSING_BASE_INFLUENCE_COST = 1_500_000_000;

/** Each further copy's bill is this many times the last one's: copy N (0-based) costs `base × 10^N`. */
export const BLESSING_COST_MULTIPLIER = 10;

/**
 * The influences a Blessing can draw from: the non-world influences (cultural, production, scientific, aetheric). Each
 * tick's bill comes from whichever holds the most at that moment.
 */
export const BLESSING_SOURCE_INFLUENCES: readonly InfluenceKey[] = [
  'cultural_influence',
  'production_influence',
  'scientific_influence',
  'aetheric_influence',
];

/** Progress within this of a whole copy counts as finished, so float drift never strands a copy. */
export const BLESSING_COMPLETE_EPSILON = 1e-9;
