import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { BUILDING_TYPES } from '../../data/buildings.js';
import { CHALLENGES } from '../../data/challenges.js';
import { TECHNOLOGIES } from '../../data/technologies.js';

const STORAGE_BUILDINGS = BUILDING_TYPES.filter((type) => type.storageBonus);

const capsWith = (buildings: string[]) => {
  const world = createTestWorld({ buildings, researchedTechs: Object.keys(TECHNOLOGIES) });
  Object.assign(world.prestige.purchases, {
    foundation_storage: 1,
    hoarding: 2,
    foundation_research_cap: 1,
    scholarship: 3,
  });
  world.prestige.challengeCompletions = Object.fromEntries(CHALLENGES
    .filter((challenge) => challenge.reward.storageResource)
    .map((challenge) => [challenge.id, 2]));

  return new GameEngine(world);
};

describe('per-copy storage', () => {
  it('is what one more copy adds to each cap, every multiplier included', () => {
    const base = ['pottery_studio', 'pottery_studio'];
    const without = capsWith(base);
    const added = STORAGE_BUILDINGS.map((type) => {
      const engine = capsWith([...base, type.id]);

      return { engine, perCopy: engine.getPerCopyStorage(type.id) };
    });
    expect.assertions(added.reduce((sum, { perCopy }) => sum + perCopy.length, 0));

    for (const { engine, perCopy } of added) {
      for (const [resource, amount] of perCopy) {
        expect(engine.getMaxStorage(resource) - without.getMaxStorage(resource)).toBeCloseTo(amount);
      }
    }
  });
});
