import { TECH_PERIODS, TECHNOLOGIES } from '../data/technologies.js';
import type { PeriodId, Technology } from '../data/technologies.js';
import type { StoryLogEntry } from '../types/worldState.js';
import { SECONDS_PER_DAY } from './calendar.js';

/**
 * The latest period among the researched technologies. Techs granted from
 * outside (village unlocks) were not researched, so they do not count.
 */
export const getHighestResearchPeriod = (researched: readonly string[]): PeriodId | undefined => {
  let highest: PeriodId | undefined;

  for (const id of researched) {
    const tech = (TECHNOLOGIES as Record<string, Technology>)[id];

    if (!tech || tech.grantedOnly) {continue;}
    if (!highest || TECH_PERIODS[tech.period].order > TECH_PERIODS[highest].order) {
      highest = tech.period;
    }
  }

  return highest;
};

/**
 * All the Faith Power earned during one loop: the running total on its
 * rebirth entry less the total on the loop before. That counts monument,
 * rocket and challenge grants along with the time travel gain. Undefined when
 * either total is not in the log.
 */
export const getLoopFaithPower = (
  entry: StoryLogEntry,
  log: readonly StoryLogEntry[],
): number | undefined => {
  const total = entry.stats?.cumulativeFaithPower;

  if (total === undefined || entry.rebirthNumber === undefined) {return undefined;}
  if (entry.rebirthNumber === 1) {return total;}

  const previous = log.find(
    (other) => other.type === 'rebirth' && other.rebirthNumber === entry.rebirthNumber! - 1,
  )?.stats?.cumulativeFaithPower;

  return previous === undefined ? undefined : total - previous;
};

/**
 * Faith Power per hour of real time at normal speed, over the game-days given.
 * Undefined with no time played, where there is no rate to speak of.
 */
export const getFaithPowerPerHour = (faithPower: number, gameDays: number): number | undefined =>
  gameDays > 0 ? faithPower / (gameDays * SECONDS_PER_DAY / 3600) : undefined;
