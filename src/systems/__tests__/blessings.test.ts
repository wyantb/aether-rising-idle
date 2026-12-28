import { describe, expect, it } from 'vitest';
import GameEngine, { REBIRTH_SPRING_DAY_TIME } from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import type { WorldOverrides } from './testWorld.js';
import { deserializePayload, serializeState } from '../saveSystem.js';
import { isTechRememberedState } from '../engineLogic.js';
import { BLESSING_BASE_INFLUENCE_COST, BLESSING_PROGRESS_PER_SECOND, BLESSING_SOURCE_INFLUENCES } from '../../data/blessings.js';
import { DEFAULT_BLESSING_EQUIPMENT } from '../../data/equipment.js';
import { getSpecies } from '../../data/species.js';
import { TECHNOLOGIES } from '../../data/technologies.js';
import { TICKS_PER_SECOND } from '../ticks.js';
import { REBIRTH_STATS } from '../rebirth.js';

const TICK_SECONDS = 1 / TICKS_PER_SECOND;
const FORGE = 'temple_of_the_grand_forge';

/** A world with `workers` staffed acolytes, building toggled on, and ample influence. */
const blessingWorld = (
  workers: number,
  extra: WorldOverrides = {},
  mutate?: (world: ReturnType<typeof createTestWorld>) => void,
) => {
  const world = createTestWorld({
    population: Math.max(5, workers + 2),
    buildings: Array.from({ length: workers }, () => 'sanctum'),
    workers: { 'acolyte': workers },
    researchedTechs: ['rites_of_blessing'],
    ...extra,
  });

  world.blessings.building = true;
  for (const key of BLESSING_SOURCE_INFLUENCES) {
    world.resources[key] = 1e12;
  }
  mutate?.(world);

  return world;
};

/** Run one tick on a world and on a control with the build toggled off; return both engines. */
const tickWithControl = (build: () => ReturnType<typeof blessingWorld>) => {
  const engine = new GameEngine(build());
  const controlWorld = build();

  controlWorld.blessings.building = false;

  const control = new GameEngine(controlWorld);

  engine.runTicks(1);
  control.runTicks(1);

  return { engine, control };
};

describe('the faith efficiency stat', () => {

  it('is never raised by the rebirth roll, like aether efficiency', () => {
    expect.assertions(1);
    expect(REBIRTH_STATS).not.toContain('faithEfficiency');
  });

  it('loads from a save written before the stat existed with the catalog value', () => {
    expect.assertions(1);
    const engine = new GameEngine(createTestWorld({ population: 5 }));
    const payload = serializeState(engine.getState());

    for (const entry of Object.values(payload.species ?? {})) {
      delete entry.stats.faithEfficiency;
    }

    const loaded = deserializePayload(payload);

    expect(loaded.species['elf']!.stats.faithEfficiency).toBe(getSpecies('elf')!.baseStats.faithEfficiency);
  });
});

describe('the acolyte hut and its techs', () => {

  it('raises the Sanctum limit by one with each level of the Rites of Blessing tech', () => {
    expect.assertions(4);
    const limit = (level: number) => {
      const world = createTestWorld({ researchedTechs: level > 0 ? ['rites_of_blessing'] : [] });

      if (level > 0) {world.techLevels['rites_of_blessing'] = level;}

      return new GameEngine(world).getBuildingCap('sanctum');
    };

    expect(limit(1)).toBe(1);
    expect(limit(2)).toBe(2);
    expect(limit(3)).toBe(3);
    expect(limit(6)).toBe(6);
  });

  it('charges the level price from research and counts as researched from level 1', () => {
    expect.assertions(4);
    const world = createTestWorld({ skills: ['faith_production_knowledge'], researchedTechs: [...TECHNOLOGIES['rites_of_blessing'].prereqs] });

    const tech = TECHNOLOGIES['rites_of_blessing'];

    world.resources.research = tech.researchCost * (1 + tech.scaleFactor!) - 1;
    world.cityCenter.storage.research = 1e9;

    const engine = new GameEngine(world);

    expect(engine.isTechnologyResearched('rites_of_blessing')).toBe(false);
    expect(engine.researchTechnology('rites_of_blessing')).toBe(true);
    expect(engine.isTechnologyResearched('rites_of_blessing')).toBe(true);
    // One research short of the level 2 price.
    expect(engine.canAffordResearch('rites_of_blessing')).toBe(false);
  });

  it('keeps the tech in the researched list once, however many levels', () => {
    expect.assertions(1);
    const world = createTestWorld({ skills: ['faith_production_knowledge'], researchedTechs: [...TECHNOLOGIES['rites_of_blessing'].prereqs] });

    world.resources.research = 1e9;
    world.cityCenter.storage.research = 1e9;

    const engine = new GameEngine(world);

    engine.researchTechnology('rites_of_blessing');
    engine.researchTechnology('rites_of_blessing');

    expect(engine.getState().researchedTechnologies.filter((id) => id === 'rites_of_blessing')).toHaveLength(1);
  });
});

describe('the Blessing rate', () => {
  it('is the staffed workers times their faith efficiency over 100', () => {
    expect.assertions(1);
    const elf = getSpecies('elf')!.baseStats.faithEfficiency;
    const gnome = getSpecies('gnome')!.baseStats.faithEfficiency;
    const engine = new GameEngine(blessingWorld(2, {
      species: { elf: { faithEfficiency: elf }, gnome: { faithEfficiency: gnome } },
      jobSpecies: { 'acolyte': { elf: 1, gnome: 1 } },
    }));

    expect(engine.getBlessingRatePerSecond())
      .toBeCloseTo(BLESSING_PROGRESS_PER_SECOND * (elf + gnome) / 100, 12);
  });

  it('is zero with no acolyte at work, and the project reports it', () => {
    expect.assertions(2);
    const engine = new GameEngine(blessingWorld(0));

    expect(engine.getBlessingRatePerSecond()).toBe(0);
    expect(engine.getBlessingStatus()).toBe('unstaffed');
  });

  it('adds a tick of progress to the copy, scaled by faith efficiency', () => {
    expect.assertions(1);
    const engine = new GameEngine(blessingWorld(1, {
      species: { human: { faithEfficiency: 50 } },
    }));

    engine.runTicks(1);

    expect(engine.getBlessingProgress()).toBeCloseTo(BLESSING_PROGRESS_PER_SECOND * 0.5 * TICK_SECONDS, 12);
  });
});

describe('the Blessing bill', () => {
  it('draws the tick\'s share from the single largest non-world influence', () => {
    expect.assertions(4);
    const build = () => blessingWorld(1, {}, (world) => {
      world.resources.cultural_influence = 3e12;
      world.resources.production_influence = 2e12;
      world.resources.scientific_influence = 1e12;
    });
    const { engine, control } = tickWithControl(build);
    const draw = BLESSING_BASE_INFLUENCE_COST * BLESSING_PROGRESS_PER_SECOND * TICK_SECONDS;
    const spent = (key: typeof BLESSING_SOURCE_INFLUENCES[number]) =>
      control.getState().resources[key] - engine.getState().resources[key];

    expect(engine.getBlessingSource()).toBe('cultural_influence');
    expect(spent('cultural_influence')).toBeCloseTo(draw, 3);
    expect(spent('production_influence')).toBe(0);
    expect(spent('scientific_influence')).toBe(0);
  });

  it('follows whichever influence is largest at that moment', () => {
    expect.assertions(2);
    const build = () => blessingWorld(1, {}, (world) => {
      world.resources.cultural_influence = 1e12;
      world.resources.production_influence = 1e12;
      world.resources.scientific_influence = 5e12;
    });
    const { engine, control } = tickWithControl(build);

    expect(engine.getBlessingSource()).toBe('scientific_influence');
    expect(control.getState().resources.scientific_influence - engine.getState().resources.scientific_influence)
      .toBeGreaterThan(0);
  });

  it('draws from aetheric influence when it is the largest', () => {
    expect.assertions(2);
    const build = () => blessingWorld(1, {}, (world) => {
      world.resources.aetheric_influence = 9e12;
    });
    const { engine, control } = tickWithControl(build);

    expect(engine.getBlessingSource()).toBe('aetheric_influence');
    expect(control.getState().resources.aetheric_influence - engine.getState().resources.aetheric_influence)
      .toBeGreaterThan(0);
  });

  it('makes no progress when the largest stock cannot cover the tick, even if the three together could', () => {
    expect.assertions(3);
    const draw = BLESSING_BASE_INFLUENCE_COST * BLESSING_PROGRESS_PER_SECOND * TICK_SECONDS;
    const engine = new GameEngine(blessingWorld(1, {}, (world) => {
      world.resources.cultural_influence = draw * 0.9;
      world.resources.production_influence = draw * 0.8;
      world.resources.scientific_influence = draw * 0.7;
      world.resources.aetheric_influence = draw * 0.6;
    }));

    engine.runTicks(1);

    expect(engine.getBlessingProgress()).toBe(0);
    expect(engine.getState().resources.cultural_influence).toBeCloseTo(draw * 0.9, 6);
    expect(engine.getBlessingStatus()).toBe('waiting');
  });
});

describe('the Blessing toggle', () => {
  it('turns itself off when a copy finishes, drawing only what was left', () => {
    expect.assertions(4);
    const tick = BLESSING_PROGRESS_PER_SECOND * TICK_SECONDS;
    const world = blessingWorld(1, {}, (w) => {
      w.resources.cultural_influence = 1e12;
      w.blessings.progress = 1 - tick / 4;
    });
    const engine = new GameEngine(world);

    engine.runTicks(1);

    expect(engine.getBlessingsCompleted()).toBe(1);
    expect(engine.getBlessingProgress()).toBe(0);
    expect(engine.isBlessingBuilding()).toBe(false);
    expect(1e12 - engine.getState().resources.cultural_influence)
      .toBeCloseTo(BLESSING_BASE_INFLUENCE_COST * (tick / 4), 3);
  });

  it('keeps its progress when paused and makes none while paused', () => {
    expect.assertions(3);
    const engine = new GameEngine(blessingWorld(1));

    engine.runTicks(3);

    const progress = engine.getBlessingProgress();

    expect(progress).toBeGreaterThan(0);
    expect(engine.setBlessingBuilding(false)).toBe(false);

    engine.runTicks(3);

    expect(engine.getBlessingProgress()).toBe(progress);
  });

  it('cannot be turned on before the tech is researched', () => {
    expect.assertions(2);
    const engine = new GameEngine(createTestWorld({ population: 5 }));

    expect(engine.setBlessingBuilding(true)).toBe(false);
    expect(engine.isBlessingBuilding()).toBe(false);
  });
});

describe('Blessings across time travel', () => {
  const travel = (engine: GameEngine) => {
    expect(engine.beginRebirth()).toBe(true);
    // Finished Blessings are there to spend before time travel.
    if (engine.getUnallocatedBlessings() > 0) {
      engine.setEquipmentAllocation(DEFAULT_BLESSING_EQUIPMENT, 1);
    }
    expect(engine.confirmRebirth()).toBe(true);
  };

  const gatedWorld = (completed: number) => {
    const world = blessingWorld(1, { monuments: { [FORGE]: 1 }, gameTime: REBIRTH_SPRING_DAY_TIME, friendlyVillages: 1 }, (w) => {
      w.blessings.completed = completed;
      w.blessings.progress = 0.4;
    });

    return new GameEngine(world);
  };

  it('spends this loop\'s finished copies at time travel and resets the project', () => {
    expect.assertions(5);
    const engine = gatedWorld(1);

    travel(engine);

    expect(engine.getBlessingsCompleted()).toBe(0);
    expect(engine.getBlessingProgress()).toBe(0);
    expect(engine.isBlessingBuilding()).toBe(false);
  });

  it('saves and loads the project', () => {
    expect.assertions(3);
    const engine = gatedWorld(2);
    const loaded = deserializePayload(serializeState(engine.getState()));

    expect(loaded.blessings).toEqual({ completed: 2, progress: 0.4, building: true });

    const payload = serializeState(engine.getState());

    delete payload.blessings;

    expect(deserializePayload(payload).blessings).toEqual({ completed: 0, progress: 0, building: false });
    expect(engine.isBlessingAvailable()).toBe(true);
  });
});

describe('Rites of Blessing levels and Instinctive Memory', () => {
  const memoryWorld = (research = 0) => {
    const world = createTestWorld({
      skills: ['faith_production_knowledge', 'instinctive_memory', 'faith_instinct', 'research_skill'],
      researchedTechs: [...TECHNOLOGIES['rites_of_blessing'].prereqs],
      monuments: { [FORGE]: 1 },
      gameTime: REBIRTH_SPRING_DAY_TIME,
      friendlyVillages: 1,
    });

    world.resources.research = research;
    world.cityCenter.storage.research = 1e9;

    return new GameEngine(world);
  };

  it('can queue level 1 only: a researched level never goes back on the queue', () => {
    expect.assertions(4);
    const engine = memoryWorld();

    expect(engine.canQueueTechnology('rites_of_blessing')).toBe(true);
    expect(engine.queueTechnology('rites_of_blessing')).toBe(true);

    engine.getState().resources.research = TECHNOLOGIES['rites_of_blessing'].researchCost;
    engine.runTicks(1);

    expect(engine.getTechLevel('rites_of_blessing')).toBe(1);
    expect(engine.canQueueTechnology('rites_of_blessing')).toBe(false);
  });

  it('does not track levels across loops: the next loop re-offers level 1 at the base price', () => {
    expect.assertions(9);
    const engine = memoryWorld(1e9);

    engine.researchTechnology('rites_of_blessing');
    engine.researchTechnology('rites_of_blessing');

    expect(engine.getTechLevel('rites_of_blessing')).toBe(2);
    expect(engine.getDiscoveredTechnologies().filter((id) => id === 'rites_of_blessing')).toHaveLength(1);
    expect(engine.beginRebirth()).toBe(true);
    expect(engine.confirmRebirth()).toBe(true);

    expect(engine.getState().techLevels).toEqual({});
    expect(engine.getTechLevel('rites_of_blessing')).toBe(0);
    expect(isTechRememberedState(engine.getState(), 'rites_of_blessing')).toBe(true);
    expect(engine.getTechResearchCost('rites_of_blessing')).toBe(TECHNOLOGIES['rites_of_blessing'].researchCost);
    expect(engine.canQueueTechnology('rites_of_blessing')).toBe(true);
  });

  it('saves and loads the level, and reads a researched tech with no level as level 1', () => {
    expect.assertions(3);
    const engine = memoryWorld(1e9);

    engine.researchTechnology('rites_of_blessing');
    engine.researchTechnology('rites_of_blessing');

    const payload = serializeState(engine.getState());

    expect(deserializePayload(payload).techLevels).toEqual({ rites_of_blessing: 2 });

    delete payload.techLevels;

    const loaded = deserializePayload(payload);

    expect(loaded.techLevels).toEqual({});
    expect(new GameEngine(loaded).getTechLevel('rites_of_blessing')).toBe(1);
  });
});

describe('the idle acolyte warning', () => {
  const idleWarnings = (workers: number, building: boolean) => {
    const world = blessingWorld(workers, {}, (w) => {
      w.blessings.building = building;
    });

    return new GameEngine(world).getJobWarnings().filter((w) => w.kind === 'idle_acolyte');
  };

  it('warns with a staffed acolyte and the project toggled off', () => {
    expect.assertions(2);
    const warnings = idleWarnings(1, false);

    expect(warnings).toHaveLength(1);
    expect(warnings[0]!.jobId).toBe('acolyte');
  });

  it('does not warn while the project is toggled on', () => {
    expect.assertions(1);
    expect(idleWarnings(1, true)).toHaveLength(0);
  });

  it('does not warn with no staffed acolyte', () => {
    expect.assertions(2);
    expect(idleWarnings(0, false)).toHaveLength(0);
    expect(new GameEngine(createTestWorld({ buildings: ['sanctum'] }))
      .getJobWarnings()).toHaveLength(0);
  });

  it('warns again when a finished copy turns the toggle off', () => {
    expect.assertions(2);
    const tick = BLESSING_PROGRESS_PER_SECOND * TICK_SECONDS;
    const engine = new GameEngine(blessingWorld(1, {}, (w) => {
      w.blessings.progress = 1 - tick / 4;
    }));

    expect(engine.getJobWarnings().filter((w) => w.kind === 'idle_acolyte')).toHaveLength(0);

    engine.runTicks(1);

    expect(engine.getJobWarnings().filter((w) => w.kind === 'idle_acolyte')).toHaveLength(1);
  });
});
