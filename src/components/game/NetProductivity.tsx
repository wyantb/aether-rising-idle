import { For } from 'solid-js';
import type { Component } from 'solid-js';
import { RESOURCES } from '../../data/resources.js';
import type { ResourceEnum } from '../../data/resources.js';
import { JOB_STATS } from '../../data/jobs.js';
import { NEUTRAL_STATS, STAT_LABELS } from '../../data/species.js';
import { getAverageStats, getWeightedStatFactor, PRIMARY_WEIGHT, SECONDARY_WEIGHT } from '../../systems/stats.js';
import type { WorldState } from '../../types/worldState.js';
import { TICKS_PER_SECOND } from '../../systems/ticks.js';

/** One multiplier on a job's output, with what it comes from. */
export interface ProductivityFactor {
  label: string;
  factor: number;
}

/** A per-tick amount as a per-second figure. */
export const perSecond = (perTick: number): string => (perTick * TICKS_PER_SECOND).toFixed(2);

/** The stat multipliers the people on a job give it: the primary stat's, then the secondary's. */
export const getJobStatFactors = (
  jobId: string,
  species: Record<string, number>,
  state: WorldState,
): ProductivityFactor[] => {
  const jobStats = JOB_STATS[jobId];
  if (!jobStats) {return [];}

  const avg = getAverageStats(species, (speciesId) => state.species[speciesId]?.stats ?? NEUTRAL_STATS);
  const weighted = [
    { stat: jobStats.primary, weight: PRIMARY_WEIGHT },
    { stat: jobStats.secondary, weight: SECONDARY_WEIGHT },
  ];

  return weighted.flatMap(({ stat, weight }) => (stat
    ? [{ label: `from ${STAT_LABELS[stat]}`, factor: getWeightedStatFactor(avg[stat], weight) }]
    : []));
};

/**
 * One worker's output of one resource: the base rate, a line for each
 * multiplier and the result. The job tooltip and the resource details dialog
 * share it, and differ only in how finely they split the multipliers.
 */
const NetProductivity: Component<{
  resource: ResourceEnum;
  basePerTick: number;
  factors: ProductivityFactor[];
}> = (props) => (
  <>
    <div class="tooltip-stat">Income (per worker):</div>
    <div class="tooltip-stat">{`${perSecond(props.basePerTick)} ${RESOURCES[props.resource].name}/sec`}</div>
    <For each={props.factors}>
      {(entry) => <div class="tooltip-stat">{`× ${entry.factor.toFixed(2)} (${entry.label})`}</div>}
    </For>
    <div class="tooltip-stat">
      {`= ${perSecond(props.factors.reduce((total, entry) => total * entry.factor, props.basePerTick))}/sec`}
    </div>
  </>
);

export default NetProductivity;
