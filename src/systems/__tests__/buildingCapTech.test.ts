import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { getBuildingType } from '../../data/buildings.js';
import { createTestWorld, type WorldOverrides } from './testWorld.js';

const engineWith = (overrides: WorldOverrides = {}): GameEngine => new GameEngine(createTestWorld(overrides));

describe('next tech that raises a building limit', () => {
  it('names the lowest tier not yet researched', () => {
    expect.assertions(2);
    const [first, second] = getBuildingType('shed')!.maxBuildingUpgrades!;
    const engine = engineWith();
    expect(engine.getNextBuildingCapTech('shed')).toBe(first!.requiresTech);
    engine.getState().researchedTechnologies.push(first!.requiresTech);
    expect(engine.getNextBuildingCapTech('shed')).toBe(second!.requiresTech);
  });

  it('is null once every tier is researched', () => {
    expect.assertions(1);
    const engine = engineWith();
    engine.getState().researchedTechnologies.push(
      ...getBuildingType('shed')!.maxBuildingUpgrades!.map((upgrade) => upgrade.requiresTech),
    );
    expect(engine.getNextBuildingCapTech('shed')).toBeNull();
  });

  it('follows an infinite tech until the worn equipment caps its level', () => {
    expect.assertions(2);
    const world = (copies: number) => {
      const state = createTestWorld({ skills: ['mana_knowledge'] });
      state.researchedTechnologies.push('steam_engine', 'aether_crystallization');
      state.equipment = { aether_crystallizer: copies };

      return new GameEngine(state);
    };
    expect(world(2).getNextBuildingCapTech('crystallization_hall')).toBe('aether_crystallization');
    expect(world(1).getNextBuildingCapTech('crystallization_hall')).toBeNull();
  });
});
