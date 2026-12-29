import { describe, expect, it } from 'vitest';
import { getHighestResearchPeriod, getLoopFaithPower } from '../loopStats.js';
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

  it('picks the latest researched period, skipping granted techs', () => {
    expect.assertions(2);
    const researchable = (Object.values(TECHNOLOGIES) as Technology[]).filter((tech) => !tech.grantedOnly);
    const latest = researchable.reduce((a, b) =>
      TECH_PERIODS[b.period].order > TECH_PERIODS[a.period].order ? b : a);

    expect(getHighestResearchPeriod([latest.id, researchable[0]!.id])).toBe(latest.period);
    expect(getHighestResearchPeriod([])).toBeUndefined();
  });
});
