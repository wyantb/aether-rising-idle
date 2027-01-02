import { describe, expect, it } from 'vitest';
import GameEngine, { REBIRTH_SPRING_DAY_TIME } from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { getChallenge } from '../../data/challenges.js';
import { REBIRTH_STATS } from '../rebirth.js';
import { STAT_NAMES } from '../../data/species.js';

const CHALLENGE = getChallenge('cloned_population')!;
const LIMIT = CHALLENGE.reward.limit;
const BONUS = CHALLENGE.capstone!.statRollBonus!;

const world = (completions: number, active = false): GameEngine => {
  const engine = new GameEngine(createTestWorld({ buildings: Array<string>(10).fill('insula') }));
  engine.getState().prestige.challengeCompletions[CHALLENGE.id] = completions;
  engine.getState().prestige.activeChallenge = active ? CHALLENGE.id : null;

  return engine;
};

describe('cloned population challenge', () => {
  it('stops births while active, and leaves cloning open', () => {
    expect.assertions(4);

    const engine = world(0, true);
    const start = engine.getPopulation();
    engine.getState().resources.food = 1e6;
    engine.runTicks(5000);

    expect(engine.getPopulation()).toBe(start);
    engine.getState().resources.food = 1e6;
    expect(engine.cloneLife('human')).toBe(true);
    expect(engine.getPopulation()).toBe(start + 1);

    const control = world(0);
    control.getState().resources.food = 1e6;
    control.runTicks(5000);
    expect(control.getPopulation()).toBeGreaterThan(start);
  });

  it('boosts farmers per completion, up to the limit', () => {
    expect.assertions(4);

    const factor = (engine: GameEngine, job: string): number =>
      engine.getJobProductionBoosts(job, 'food').challenge;
    const per = CHALLENGE.reward.perCompletion;

    expect(factor(world(2), 'farmer')).toBeCloseTo(1 + 2 * per);
    expect(factor(world(LIMIT + 3), 'farmer')).toBeCloseTo(1 + LIMIT * per);
    expect(factor(world(2), 'settler')).toBe(1);
    expect(world(2).getJobProductionFactors('farmer', 'food'))
      .toContainEqual({ label: CHALLENGE.shortName, factor: 1 + 2 * per });
  });

  it('adds the capstone bonus to every rollable stat of each species the loop started with', () => {
    expect.assertions(STAT_NAMES.length);

    const engine = new GameEngine(createTestWorld({
      researchedTechs: ['astronomy'],
      buildings: ['observatory'],
      monuments: { temple_of_the_grand_forge: 1 },
      friendlyVillages: 1,
      gameTime: REBIRTH_SPRING_DAY_TIME,
    }));
    engine.getState().prestige.challengeCompletions[CHALLENGE.id] = LIMIT;
    // Nobody was bred, so nothing rolls.
    const human = engine.getState().species['human']!;
    human.startingCount = human.count;
    const before = { ...human.stats };
    engine.beginRebirth();
    const after = engine.getPendingRebirth()!.after['human']!;

    for (const stat of STAT_NAMES) {
      const rolls = (REBIRTH_STATS as readonly string[]).includes(stat);
      expect(after[stat]).toBe(before[stat] + (rolls ? BONUS : 0));
    }
  });
});
