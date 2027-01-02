import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { getAetherEfficiencyState } from '../manaSystem.js';
import type { WorldState } from '../../types/worldState.js';

/** A diviner and a cantor among a pool rich or thin in aether. */
const world = (worldMana: number, extra: Partial<Parameters<typeof createTestWorld>[0]> = {}): WorldState => {
  const result = createTestWorld({
    population: 20,
    buildings: ['scrying_pavilion', 'infusion_chantry', 'sanctum'],
    researchedTechs: ['divination_heavens', 'influenced_infusions'],
    workers: { diviner: 1, infusion_cantor: 1, acolyte: 1 },
    ...extra,
  });

  result.worldMana = worldMana;
  result.lastPulseTime = 1e9;

  return result;
};

describe('job effectiveness', () => {
  it('is null for an unstaffed job and for a job that makes goods', () => {
    expect.assertions(2);
    const engine = new GameEngine(world(1e6, { workers: { lumberjack: 1 } }));

    expect(engine.getJobEffectiveness('diviner')).toBeNull();
    expect(engine.getJobEffectiveness('lumberjack')).toBeNull();
  });

  it('follows the faith efficiency of the cantors', () => {
    expect.assertions(1);
    const engine = new GameEngine(world(1e6, {
      species: { elf: { faithEfficiency: 60 } },
      jobSpecies: { infusion_cantor: { elf: 1 } },
    }));

    expect(engine.getJobEffectiveness('infusion_cantor'))
      .toEqual({ stats: ['faithEfficiency'], effect: 'influence', factor: 0.6 });
  });

  it('counts the stats and faith efficiency of the acolytes', () => {
    expect.assertions(2);
    const engine = new GameEngine(world(1e6, {
      species: { elf: { intelligence: 100, dexterity: 100, faithEfficiency: 60 } },
      jobSpecies: { acolyte: { elf: 1 } },
    }));
    const result = engine.getJobEffectiveness('acolyte')!;

    expect(result.stats).toEqual(['intelligence', 'dexterity', 'faithEfficiency']);
    expect(result.factor).toBeCloseTo(0.6, 6);
  });

  it('is whole for a working diviner and nothing for a starved one', () => {
    expect.assertions(2);

    expect(new GameEngine(world(1e6)).getJobEffectiveness('diviner')!.factor).toBe(1);
    expect(new GameEngine(world(1)).getJobEffectiveness('diviner')!.factor).toBe(0);
  });

  it('follows the aether efficiency once the diviner powers a job', () => {
    expect.assertions(2);
    const engine = new GameEngine(world(60, { researchedTechs: ['divination_oil'] }));
    const efficiency = getAetherEfficiencyState(engine.getState(), 'diviner');

    expect(efficiency).toBeLessThan(1);
    expect(engine.getJobEffectiveness('diviner')!.factor).toBe(efficiency);
  });
});
