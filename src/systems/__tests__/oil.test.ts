import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { getJobWarnings } from '../jobWarnings.js';
import { JOBS } from '../../data/jobs.js';
import { isSkillHidden } from '../../data/skills.js';
import { RESOURCES } from '../../data/resources.js';
import { STORIES } from '../../data/story.js';
import { TICKS_PER_SECOND } from '../ticks.js';
import type { WorldState } from '../../types/worldState.js';

const OIL_TECHS = ['coal_mining', 'steam_parts', 'steam_engine', 'diviner_dedication', 'divination_heavens', 'divination_deep', 'drill_oil'];

interface OilWorldOptions {
  drillers?: number;
  engineers?: number;
  diviners?: number;
  pool?: number;
  oil?: number;
  engineerOn?: boolean;
}

/** A world with a derrick, an engine house, a pavilion and the oil techs. */
const oilWorld = ({ drillers = 1, engineers = 1, diviners = 1, pool = 1000, oil = 0, engineerOn = true }: OilWorldOptions = {}): WorldState => {
  const world = createTestWorld({
    population: 10,
    buildings: ['steam_drill_derrick', 'steam_engine_house', 'scrying_pavilion'],
    researchedTechs: OIL_TECHS,
    workers: { oil_driller: drillers, steam_engineer: engineers, diviner: diviners },
    resources: { coal: 100, steam_parts: 100, oil },
  });
  world.worldMana = pool;
  world.lastPulseTime = 1e9;
  world.prestige.boostPreferences = {
    steam_engineer: { drill_oil: engineerOn },
  };

  return world;
};

const oilRate = (engine: GameEngine): number => engine.getTickRates().oil;

describe('the Fusion Age oil line', () => {

  it('fires a story beat once when Drill for Oil is researched', () => {
    expect.assertions(2);
    const engine = new GameEngine(createTestWorld({
      researchedTechs: ['professional_explorers', 'steam_engine', 'divination_heavens', 'divination_deep'],
      resources: { research: 1e9 },
    }));

    expect(engine.hasStoryEntry(STORIES.divineOil.id)).toBe(false);
    engine.researchTechnology('drill_oil');
    expect(engine.hasStoryEntry(STORIES.divineOil.id)).toBe(true);
  });

  it('grants the hidden knows_oil_dissipates skill when Drill for Oil is researched', () => {
    expect.assertions(3);
    const engine = new GameEngine(createTestWorld({
      researchedTechs: ['professional_explorers', 'steam_engine', 'divination_heavens', 'divination_deep'],
      resources: { research: 1e9 },
    }));

    expect(engine.hasSkill('knows_oil_dissipates')).toBe(false);
    engine.researchTechnology('drill_oil');
    expect(engine.hasSkill('knows_oil_dissipates')).toBe(true);
    expect(isSkillHidden('knows_oil_dissipates')).toBe(true);
  });

  it('takes a world that holds a tech the catalog lacks, and unqueues it', () => {
    expect.assertions(3);
    const world = oilWorld();
    world.researchedTechnologies.push('divination_oil');
    world.prestige.discoveredTechnologies = ['divination_oil'];
    world.prestige.purchases = { instinctive_memory: 1, queue_all_research: 1 };
    world.prestige.skills.push('instinctive_memory');
    world.researchQueue = ['divination_oil'];
    const engine = new GameEngine(world);

    expect(engine.getResearchQueue()).toEqual([]);
    expect(engine.getState().researchedTechnologies).toContain('divination_oil');
    expect(oilRate(engine)).toBeGreaterThan(0);
  });

  it('gives the oil driller no production without a steam engineer', () => {
    expect.assertions(1);
    expect(oilRate(new GameEngine(oilWorld({ engineers: 0 })))).toBe(0);
  });

  it('gives no oil while the engineer has the oil option off', () => {
    expect.assertions(1);
    expect(oilRate(new GameEngine(oilWorld({ engineerOn: false })))).toBe(0);
  });

  it('produces oil at the catalog rate with no diviner at all', () => {
    expect.assertions(1);
    expect(oilRate(new GameEngine(oilWorld({ diviners: 0 })))).toBeCloseTo(JOBS['oil_driller']!.production.oil!, 5);
  });

  it('warns a staffed driller that lacks a booster', () => {
    expect.assertions(2);
    const unpowered = new GameEngine(oilWorld({ engineers: 0 }));
    const powered = new GameEngine(oilWorld());

    expect(getJobWarnings(unpowered.getState()).some((w) => w.kind === 'unpowered_driller')).toBe(true);
    expect(getJobWarnings(powered.getState()).some((w) => w.kind === 'unpowered_driller')).toBe(false);
  });
});

describe('oil dissipation', () => {
  it('halves an idle stock over the half-life', () => {
    expect.assertions(1);
    const engine = new GameEngine(oilWorld({ drillers: 0, oil: 400 }));

    engine.runTicks(RESOURCES.oil.halfLifeSeconds * TICKS_PER_SECOND);
    expect(engine.getState().resources.oil).toBeCloseTo(200, 3);
  });

  it('reports the dissipation in the rate, so a full stock of idle oil shows a loss', () => {
    expect.assertions(2);
    const engine = new GameEngine(oilWorld({ drillers: 0, oil: 400 }));
    const share = 1 - 0.5 ** (1 / (RESOURCES.oil.halfLifeSeconds * TICKS_PER_SECOND));

    expect(oilRate(engine)).toBeCloseTo(-400 * share, 6);
    expect(engine.getResourceBreakdown('oil').consumers.some((c) => c.label === 'Dissipation')).toBe(true);
  });

  it('settles drilled oil where production balances dissipation', () => {
    expect.assertions(2);
    const engine = new GameEngine(oilWorld());
    const share = 1 - 0.5 ** (1 / (RESOURCES.oil.halfLifeSeconds * TICKS_PER_SECOND));
    const equilibrium = JOBS['oil_driller']!.production.oil! / share;

    // Keep the engineer's upkeep topped up.
    for (let i = 0; i < 40; i++) {
      Object.assign(engine.getState().resources, { coal: 100, steam_parts: 100 });
      engine.runTicks(50);
    }
    expect(equilibrium).toBeLessThan(500);
    expect(engine.getState().resources.oil).toBeCloseTo(equilibrium, 1);
  });

  it('drains a small stock to nothing instead of shrinking forever', () => {
    expect.assertions(1);
    const engine = new GameEngine(oilWorld({ drillers: 0, oil: 0.5 }));

    engine.runTicks(5000);
    expect(engine.getState().resources.oil).toBe(0);
  });

  it('leaves stable resources alone', () => {
    expect.assertions(1);
    const engine = new GameEngine(oilWorld({ drillers: 0 }));
    engine.getState().resources.stone = 100;

    engine.runTicks(50);
    expect(engine.getState().resources.stone).toBeCloseTo(100, 5);
  });
});
