/**
 * The Channelling Blessings rules that read the world and change nothing: the
 * rate the staffed acolytes build at, the bill of a Blessing, and the influence
 * a tick's bill is drawn from. The engine owns the writes. See
 * `game_design/blessings.md`.
 */
import { BLESSING_PROJECT, BLESSING_BASE_INFLUENCE_COST, BLESSING_PROGRESS_PER_SECOND, BLESSING_SOURCE_INFLUENCES, BLESSING_COST_MULTIPLIER } from '../data/blessings.js';
import type { InfluenceKey } from '../data/monuments.js';
import { NEUTRAL_STATS } from '../data/species.js';
import type { WorldState } from '../types/worldState.js';
import type { Stats } from '../data/species.js';
import { isTechnologyResearchedState } from './engineLogic.js';
import { getAverageStats, getJobFactor, getStatFactor } from './stats.js';
import { JOB_STATS } from '../data/jobs.js';

/** Whether the Rites of Blessing tech is researched, so the project shows in the City Center. */
export function isBlessingAvailableState(state: WorldState): boolean {
  return isTechnologyResearchedState(state, BLESSING_PROJECT.requiresTech);
}

/**
 * How well acolytes of these stats work: the job's stat factor times, as a
 * secondary mechanic, their faith efficiency.
 */
export function getAcolyteFactor(stats: Stats): number {
  return (JOB_STATS['acolyte'] ? getJobFactor(JOB_STATS['acolyte'], stats) : 1)
    * getStatFactor(stats.faithEfficiency);
}

/**
 * The fraction of one Blessing the staffed acolytes build each second: every
 * worker adds `BLESSING_PROGRESS_PER_SECOND` scaled by `getAcolyteFactor`.
 */
export function getBlessingRatePerSecond(state: WorldState): number {
  const job = state.jobs['acolyte'];

  if (!job || job.workers <= 0) {return 0;}

  const stats = getAverageStats(job.species, (speciesId) =>
    state.species[speciesId]?.stats ?? NEUTRAL_STATS);

  return job.workers * getAcolyteFactor(stats) * BLESSING_PROGRESS_PER_SECOND;
}

/** The influence bill of the next copy: the base bill times `BLESSING_COST_MULTIPLIER` per copy already made. */
export function getBlessingCostState(state: WorldState): number {
  return BLESSING_BASE_INFLUENCE_COST * BLESSING_COST_MULTIPLIER ** state.blessings.completed;
}

/**
 * The influence a tick's bill is drawn from: the non-world influence with the
 * largest live stock (the first listed wins a tie).
 */
export function getBlessingSourceState(state: WorldState): InfluenceKey {
  let best = BLESSING_SOURCE_INFLUENCES[0]!;

  for (const key of BLESSING_SOURCE_INFLUENCES) {
    if ((state.resources[key] ?? 0) > (state.resources[best] ?? 0)) {best = key;}
  }

  return best;
}

/** What Channelling Blessings is doing right now. */
export type BlessingStatus = 'paused' | 'unstaffed' | 'waiting' | 'building';

/**
 * The influence one tick's progress costs at the current rate, never more than
 * the copy has left. Zero with no staffed acolyte.
 */
export function getBlessingTickDraw(state: WorldState, tickSeconds: number): { delta: number; draw: number } {
  const remaining = 1 - state.blessings.progress;
  const delta = Math.max(0, Math.min(remaining, getBlessingRatePerSecond(state) * tickSeconds));

  return { delta, draw: getBlessingCostState(state) * delta };
}

/** Whether the project is paused, has no acolyte, is waiting on influence, or is building. */
export function getBlessingStatusState(state: WorldState, tickSeconds: number): BlessingStatus {
  if (!state.blessings.building) {return 'paused';}

  const { delta, draw } = getBlessingTickDraw(state, tickSeconds);

  if (delta <= 0) {return 'unstaffed';}

  return state.resources[getBlessingSourceState(state)] < draw ? 'waiting' : 'building';
}
