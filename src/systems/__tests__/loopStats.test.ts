import { describe, expect, it } from 'vitest';
import { getFaithPowerPerHour, getHighestResearchPeriod, getLoopFaithPower } from '../loopStats.js';
import { SECONDS_PER_DAY } from '../calendar.js';
import { TECH_PERIODS, TECHNOLOGIES } from '../../data/technologies.js';
import type { Technology } from '../../data/technologies.js';
import type { StoryLogEntry } from '../../types/worldState.js';

const loop = (rebirthNumber: number, cumulativeFaithPower?: number): StoryLogEntry => ({
  id: `loop-${rebirthNumber}`,
  type: 'rebirth',
  text: '',
  gameTime: 0,
  rebirthNumber,
  stats: {
    finalPopulation: 1,
    peakPopulation: 1,
    gameDays: 1,
    cumulativeGameDays: 1,
    ...(cumulativeFaithPower !== undefined ? { cumulativeFaithPower } : {}),
  },
});

describe('loop stats', () => {
  it('takes a loop\'s Faith Power as the rise in the running total', () => {
    expect.assertions(2);
    const log = [loop(2, 9), loop(1, 4)];

    expect(getLoopFaithPower(log[0]!, log)).toBe(5);
    expect(getLoopFaithPower(log[1]!, log)).toBe(4);
  });

  it('has no loop Faith Power without both totals', () => {
    expect.assertions(2);

    expect(getLoopFaithPower(loop(3, 9), [loop(3, 9)])).toBeUndefined();
    expect(getLoopFaithPower(loop(2, 9), [loop(2, 9), loop(1)])).toBeUndefined();
  });

  it('rates Faith Power per real hour at normal speed, with no rate for no time', () => {
    expect.assertions(2);
    const twoHoursOfDays = 2 * 3600 / SECONDS_PER_DAY;

    expect(getFaithPowerPerHour(9, twoHoursOfDays)).toBeCloseTo(4.5);
    expect(getFaithPowerPerHour(9, 0)).toBeUndefined();
  });

  it('picks the latest researched period, skipping granted techs', () => {
    expect.assertions(2);
    const researchable = (Object.values(TECHNOLOGIES) as Technology[]).filter((tech) => !tech.grantedOnly);
    const latest = researchable.reduce((a, b) =>
      TECH_PERIODS[b.period].order > TECH_PERIODS[a.period].order ? b : a);

    expect(getHighestResearchPeriod([latest.id, researchable[0]!.id])).toBe(latest.period);
    expect(getHighestResearchPeriod([])).toBeUndefined();
  });
});
