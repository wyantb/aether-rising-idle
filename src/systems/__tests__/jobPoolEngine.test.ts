import { describe, expect, it } from 'vitest';
import GameEngine, { REBIRTH_SPRING_DAY_TIME } from '../gameEngine.js';
import { FAITH_BUYS } from '../../data/faithBuys.js';
import { JOBS } from '../../data/jobs.js';
import { RESOURCES } from '../../data/resources.js';
import { SPECIES } from '../../data/species.js';
import { JOB_POOLS, JOB_POOL_IDS, MAX_JOB_POOL_RATIO, getJobPoolMembers, getPoolOfJob } from '../../data/jobPools.js';
import { deserializePayload, serializeState } from '../saveSystem.js';
import { createTestWorld, type WorldOverrides } from './testWorld.js';

const POOL = 'raw';
const BUY = JOB_POOLS[POOL]!.buyId;
const LUMBER = JOBS['lumberjack']!;
const QUARRY = JOBS['quarrier']!;

const poolEngine = (overrides: WorldOverrides = {}, on = true): GameEngine => {
  const engine = new GameEngine(createTestWorld({
    population: 12,
    buildings: [LUMBER.buildingId!, LUMBER.buildingId!, LUMBER.buildingId!, QUARRY.buildingId!, QUARRY.buildingId!, QUARRY.buildingId!],
    resources: { wood: 10, stone: 10, food: 500 },
    ...overrides,
  }));
  engine.getState().prestige.purchases[BUY] = 1;
  if (on) {engine.setJobPoolEnabled(POOL, true);}

  return engine;
};

const workers = (engine: GameEngine, jobId: string): number => engine.getState().jobs[jobId]!.workers;

describe('job pool membership', () => {
  it('manages the jobs with a building and a raw output, and none of the opted-out ones', () => {
    expect.assertions(5);
    const ids = getJobPoolMembers(POOL).map((member) => member.jobId);

    expect(ids).toContain('lumberjack');
    expect(ids).toContain('quarrier');
    expect(ids).toContain('farmer');
    expect(ids).not.toContain('oil_driller');
    expect(getPoolOfJob('merchant')).toBeUndefined();
  });
});

describe('the Faith buy', () => {
  it('opens the pool for a one-time price', () => {
    expect.assertions(3);
    const engine = new GameEngine(createTestWorld({ population: 5 }));
    engine.getState().prestige.faithPower = FAITH_BUYS[BUY].cost;

    expect(engine.isJobPoolOwned(POOL)).toBe(false);
    expect(engine.purchaseFaithBuy(BUY)).toBe(true);
    expect(engine.isJobPoolOwned(POOL)).toBe(true);
  });
});

describe('two splits that each ask for the other', () => {
  // Elves and humans differ, so the yield per worker moves with each job's headcount.
  const mixedEngine = (): GameEngine => {
    const world = createTestWorld({
      population: 9,
      species: Object.fromEntries(SPECIES.map((species) => [species.id, species.baseStats])),
      buildings: [...Array<string>(12).fill(LUMBER.buildingId!), ...Array<string>(12).fill(QUARRY.buildingId!)],
      workers: { lumberjack: 5, quarrier: 4 },
      resources: { food: 500 },
    });
    world.species['human']!.count = 3;
    world.species['elf']!.count = 6;
    const engine = new GameEngine(world);
    engine.getState().prestige.purchases[BUY] = 1;
    engine.setJobPoolEnabled(POOL, true);
    engine.setJobPoolRatio(POOL, 'wood', 100);
    engine.setJobPoolRatio(POOL, 'stone', 100);
    engine.balanceWorkers();

    return engine;
  };

  // Emptied as it goes, so full storage never decides the split.
  const runEmpty = (engine: GameEngine, ticks: number): void => {
    const { resources } = engine.getState();
    resources['wood'] = 0;
    resources['stone'] = 0;
    engine.runTicks(ticks);
  };

  it('stay on one of them, and still move when a ratio changes', () => {
    expect.assertions(41);
    const engine = mixedEngine();
    runEmpty(engine, 20);
    const settled = workers(engine, 'lumberjack');

    for (let pass = 0; pass < 40; pass++) {
      runEmpty(engine, 5);
      expect(workers(engine, 'lumberjack')).toBe(settled);
    }

    engine.setJobPoolRatio(POOL, 'wood', 10);
    runEmpty(engine, 20);
    expect(workers(engine, 'lumberjack')).toBeLessThan(settled);
  });
});

describe('a consumer starved of a pool resource', () => {
  const MIXER = JOBS['concrete_mixer_job']!;
  const LIME = JOBS['lime_miner']!;

  it('still counts, so the pool staffs what it needs and holds it there', () => {
    expect.assertions(62);
    const engine = poolEngine({
      buildings: [
        MIXER.buildingId!,
        ...Array<string>(4).fill(LIME.buildingId!),
        ...Array<string>(4).fill(QUARRY.buildingId!),
      ],
      workers: { concrete_mixer_job: 2, lime_miner: 1, quarrier: 4 },
      resources: { stone: 100, food: 500 },
      researchedTechs: [RESOURCES['lime'].unlocksTech!],
    });
    const need = MIXER.consumption['lime']! * 2;
    // One miner digs less than the two mixers burn.
    expect(LIME.production['lime']!).toBeLessThan(need);

    engine.runTicks(100);
    const settled = workers(engine, 'lime_miner');

    expect(settled * LIME.production['lime']!).toBeGreaterThanOrEqual(need);
    // Every pass after, including those where the warning has cleared.
    for (let pass = 0; pass < 60; pass++) {
      engine.runTicks(5);
      expect(workers(engine, 'lime_miner')).toBe(settled);
    }
  });
});

describe('a new loop', () => {
  const nextLoop = (engine: GameEngine): void => {
    engine.beginRebirth();
    engine.confirmRebirth();
  };
  const ownedEngine = (): GameEngine => {
    const engine = new GameEngine(createTestWorld({ population: 5, gameTime: REBIRTH_SPRING_DAY_TIME, monuments: { temple_of_the_grand_forge: 1 }, friendlyVillages: 1 }));
    engine.getState().prestige.purchases[BUY] = 1;

    return engine;
  };

  it('switches on an owned pool the player never switched, and no pool that is not owned', () => {
    expect.assertions(4);
    const engine = ownedEngine();
    expect(engine.isJobPoolOn(POOL)).toBe(false);
    nextLoop(engine);

    expect(engine.getState().prestige.rebirthCount).toBe(1);
    expect(engine.isJobPoolOn(POOL)).toBe(true);
    expect(engine.getState().settings.jobPools[JOB_POOLS['manufactured']!.id]).toBeUndefined();
  });

  it('switches it on after its ratios were set without touching the switch', () => {
    expect.assertions(2);
    const engine = ownedEngine();
    engine.setJobPoolRatio(POOL, 'stone', 3);
    nextLoop(engine);

    expect(engine.isJobPoolOn(POOL)).toBe(true);
    expect(engine.getJobPoolRatios(POOL)['stone']).toBe(3);
  });

  it('leaves a pool the player switched off switched off', () => {
    expect.assertions(2);
    const engine = ownedEngine();
    engine.setJobPoolEnabled(POOL, true);
    engine.setJobPoolEnabled(POOL, false);
    nextLoop(engine);

    expect(engine.getState().prestige.rebirthCount).toBe(1);
    expect(engine.isJobPoolOn(POOL)).toBe(false);
  });
});

describe('assigning through the pool', () => {
  it('refuses a pool that is off or not owned, and fills the managed jobs when on', () => {
    expect.assertions(4);
    const off = poolEngine({}, false);
    expect(off.assignJobPoolWorkers(POOL, 2)).toBe(false);

    const engine = poolEngine();
    expect(engine.assignJobPoolWorkers(POOL, 4)).toBe(true);
    expect(engine.getJobPoolWorkers(POOL)).toBe(4);
    expect(workers(engine, 'lumberjack') + workers(engine, 'quarrier')).toBe(4);
  });

  it('splits an even ratio close to evenly and keeps every job inside its capacity', () => {
    expect.assertions(3);
    const engine = poolEngine();
    engine.assignJobPoolWorkers(POOL, 6);
    const state = engine.getState();

    expect(Math.abs(workers(engine, 'lumberjack') - workers(engine, 'quarrier'))).toBeLessThanOrEqual(1);
    expect(workers(engine, 'lumberjack')).toBeLessThanOrEqual(state.jobs['lumberjack']!.capacity);
    expect(workers(engine, 'quarrier')).toBeLessThanOrEqual(state.jobs['quarrier']!.capacity);
  });

  it('is limited by the capacity of its jobs and by the people with no job', () => {
    expect.assertions(3);
    const engine = poolEngine({ population: 40 });
    engine.assignJobPoolWorkers(POOL, 100);

    expect(engine.getJobPoolWorkers(POOL)).toBe(engine.getJobPoolCapacity(POOL));

    const small = poolEngine({ population: 3 });
    small.assignJobPoolWorkers(POOL, 100);
    expect(small.getJobPoolWorkers(POOL)).toBe(3);
    expect(small.getState().jobs[small.getState().defaultJob]!.workers).toBe(0);
  });

  it('takes workers back out, and sends them to the default job', () => {
    expect.assertions(2);
    const engine = poolEngine();
    engine.assignJobPoolWorkers(POOL, 6);
    engine.assignJobPoolWorkers(POOL, -4);

    expect(engine.getJobPoolWorkers(POOL)).toBe(2);
    expect(engine.getState().jobs[engine.getState().defaultJob]!.workers).toBe(10);
  });

  it('locks the managed jobs while it is on, and frees them when it is off', () => {
    expect.assertions(3);
    const engine = poolEngine();
    expect(engine.assignWorkers('lumberjack', 1)).toBe(false);
    engine.setJobPoolEnabled(POOL, false);
    expect(engine.assignWorkers('lumberjack', 1)).toBe(true);
    expect(workers(engine, 'lumberjack')).toBe(1);
  });
});

describe('what the pool balances', () => {
  it('brings a resource another job drains back to break even, ahead of the ratios', () => {
    expect.assertions(2);
    const drain = JOBS['ceramist']!;
    const engine = poolEngine({
      buildings: [LUMBER.buildingId!, LUMBER.buildingId!, QUARRY.buildingId!, QUARRY.buildingId!, drain.buildingId!],
      workers: { ceramist: 1 },
    });
    engine.setJobPoolRatio(POOL, 'stone', 0);
    engine.assignJobPoolWorkers(POOL, 2);

    expect(workers(engine, 'quarrier')).toBeGreaterThanOrEqual(1);
    expect(engine.getResourceRates().stone).toBeGreaterThanOrEqual(-1e-9);
  });

  it('skips a resource whose storage is full when it hands out the excess', () => {
    expect.assertions(2);
    const engine = poolEngine();
    const state = engine.getState();
    state.resources.stone = engine.getMaxStorage('stone');
    engine.assignJobPoolWorkers(POOL, 3);

    expect(workers(engine, 'quarrier')).toBe(0);
    expect(workers(engine, 'lumberjack')).toBe(3);
  });

  it('follows a changed ratio on the next tick', () => {
    expect.assertions(2);
    const engine = poolEngine();
    engine.assignJobPoolWorkers(POOL, 4);
    engine.setJobPoolRatio(POOL, 'wood', 0);
    engine.runTicks(1);

    expect(workers(engine, 'quarrier')).toBe(3);
    expect(workers(engine, 'lumberjack')).toBe(1);
  });

  it('puts the workers on a mine as soon as its building is built', () => {
    expect.assertions(2);
    const engine = poolEngine({ buildings: [LUMBER.buildingId!] });
    engine.setJobPoolRatio(POOL, 'stone', 10);
    engine.assignJobPoolWorkers(POOL, 1);
    expect(workers(engine, 'lumberjack')).toBe(1);

    const state = engine.getState();
    state.jobs['quarrier']!.capacity = 2;
    state.buildingCounts[QUARRY.buildingId!] = 1;
    engine.runTicks(30);

    expect(workers(engine, 'quarrier') + workers(engine, 'lumberjack')).toBe(1);
  });
});

describe('settings', () => {
  it('leaves the workers where they are when switched off, and keeps the ratios', () => {
    expect.assertions(3);
    const engine = poolEngine();
    engine.setJobPoolRatio(POOL, 'wood', 7);
    engine.assignJobPoolWorkers(POOL, 4);
    const before = workers(engine, 'lumberjack');
    engine.setJobPoolEnabled(POOL, false);
    engine.runTicks(60);

    expect(workers(engine, 'lumberjack')).toBe(before);
    expect(engine.getJobPoolWorkers(POOL)).toBe(4);
    expect(engine.getJobPoolRatios(POOL)['wood']).toBe(7);
  });

  it('starts with the pool defaults and carries the switch and ratios through a save', () => {
    expect.assertions(3);
    const engine = poolEngine({}, false);
    expect(engine.getJobPoolRatios(POOL)).toEqual(JOB_POOLS[POOL]!.defaultRatios);

    engine.setJobPoolEnabled(POOL, true);
    engine.setJobPoolRatio(POOL, 'stone', 3);
    engine.setJobPoolBalance('workers');
    const loaded = deserializePayload(serializeState(engine.getState()));

    expect(loaded.settings.jobPools[POOL]).toEqual({ enabled: true, ratios: { ...JOB_POOLS[POOL]!.defaultRatios, stone: 3 } });
    expect(loaded.settings.jobPoolBalance).toBe('workers');
  });

  it('loads a save written before job pools existed', () => {
    expect.assertions(2);
    const payload = serializeState(poolEngine().getState()) as unknown as Record<string, unknown>;
    delete (payload['settings'] as Record<string, unknown>)['jobPools'];
    delete (payload['settings'] as Record<string, unknown>)['jobPoolBalance'];
    const loaded = deserializePayload(payload as unknown as ReturnType<typeof serializeState>);

    expect(loaded.settings.jobPools).toEqual({});
    expect(loaded.settings.jobPoolBalance).toBe('income');
  });

  it('keeps the settings in a hard reset but not the assigned workers', () => {
    expect.assertions(2);
    const engine = poolEngine();
    engine.assignJobPoolWorkers(POOL, 4);
    engine.resetState();

    expect(engine.getState().settings.jobPools[POOL]?.enabled).toBe(true);
    expect(engine.getJobPoolWorkers(POOL)).toBe(0);
  });
});

describe('ticking', () => {
  it('gives the same result in one batch as tick by tick', () => {
    expect.assertions(2);
    const make = (): GameEngine => {
      const engine = poolEngine({ resources: { wood: 0, stone: 0, food: 500 } });
      engine.setJobPoolRatio(POOL, 'stone', 3);
      engine.assignJobPoolWorkers(POOL, 6);

      return engine;
    };
    const batched = make();
    const single = make();
    batched.runTicks(400);
    for (let i = 0; i < 400; i++) {single.runTicks(1);}

    expect(workers(batched, 'lumberjack')).toBe(workers(single, 'lumberjack'));
    expect(batched.getState().resources.wood).toBeCloseTo(single.getState().resources.wood);
  });

  it('does not move workers back and forth once the split has settled', () => {
    expect.assertions(1);
    const engine = poolEngine({ resources: { wood: 0, stone: 0, food: 500 } });
    engine.assignJobPoolWorkers(POOL, 6);
    engine.runTicks(100);
    const seen = new Set<number>();
    for (let i = 0; i < 300; i++) {
      engine.runTicks(1);
      seen.add(workers(engine, 'lumberjack'));
    }

    expect(seen.size).toBe(1);
  });
});

describe('ratios', () => {
  it('are whole numbers from 0 to 100, on the way in and when an older save held more', () => {
    expect.assertions(3);
    const engine = poolEngine();
    engine.setJobPoolRatio(POOL, 'wood', 250);
    engine.setJobPoolRatio(POOL, 'stone', 3.6);
    expect(engine.getJobPoolRatios(POOL)).toMatchObject({ wood: MAX_JOB_POOL_RATIO, stone: 4 });

    engine.getState().settings.jobPools[POOL]!.ratios['wood'] = 4000;
    expect(engine.getJobPoolRatios(POOL)['wood']).toBe(MAX_JOB_POOL_RATIO);
    engine.getState().settings.jobPools[POOL]!.ratios['wood'] = -5;
    expect(engine.getJobPoolRatios(POOL)['wood']).toBe(0);
  });
});

describe('the cultural pool', () => {
  it('manages the cultural jobs only, needs the raw buy, and no job has two pools', () => {
    expect.assertions(5);
    const ids = getJobPoolMembers('cultural').map((member) => member.jobId);

    expect(ids).toContain('playwright');
    expect(ids).not.toContain('bronze_caster');
    expect(getPoolOfJob('playwright')?.id).toBe('cultural');
    expect(getPoolOfJob('bronze_caster')?.id).toBe('manufactured');

    const engine = new GameEngine(createTestWorld({ population: 5 }));
    engine.getState().prestige.faithPower = FAITH_BUYS[JOB_POOLS['cultural']!.buyId].cost;
    expect(engine.purchaseFaithBuy(JOB_POOLS['cultural']!.buyId)).toBe(false);
  });
});

describe('the manufactured pool', () => {
  const MFG = 'manufactured';
  const CASTER = JOBS['bronze_caster']!;
  const mfgEngine = (resources: Record<string, number>): GameEngine => {
    const engine = new GameEngine(createTestWorld({
      population: 10,
      buildings: [CASTER.buildingId!, CASTER.buildingId!, CASTER.buildingId!],
      resources: { food: 500, ...resources },
    }));
    engine.getState().prestige.purchases[JOB_POOLS[MFG]!.buyId] = 1;
    engine.setJobPoolEnabled(MFG, true);

    return engine;
  };

  it('needs the raw pool bought first', () => {
    expect.assertions(3);
    const engine = new GameEngine(createTestWorld({ population: 5 }));
    engine.getState().prestige.faithPower = FAITH_BUYS[JOB_POOLS[MFG]!.buyId].cost;
    expect(engine.purchaseFaithBuy(JOB_POOLS[MFG]!.buyId)).toBe(false);
    engine.getState().prestige.purchases[BUY] = 1;
    expect(engine.purchaseFaithBuy(JOB_POOLS[MFG]!.buyId)).toBe(true);
    expect(engine.isJobPoolOwned(MFG)).toBe(true);
  });

  it('manages the plain manufacturing jobs, not the cultural ones or the philosopher', () => {
    expect.assertions(4);
    const ids = getJobPoolMembers(MFG).map((member) => member.jobId);

    expect(ids).toContain('bronze_caster');
    expect(ids).not.toContain('playwright');
    expect(ids).not.toContain('philosopher');
    expect(ids).not.toContain('infuser');
  });

  it('staffs a job without checking that its inputs are in stock', () => {
    expect.assertions(1);
    const starved = mfgEngine({ copper: 0, tin: 0 });
    starved.assignJobPoolWorkers(MFG, 3);

    expect(starved.getJobPoolWorkers(MFG)).toBe(3);
  });
});

describe('pool membership', () => {
  it('puts every job in at most one pool, and the scribe in the research pool, not the cultural one', () => {
    expect.assertions(3);
    const pooled = JOB_POOL_IDS.flatMap((poolId) => getJobPoolMembers(poolId).map((member) => member.jobId));

    expect(new Set(pooled).size).toBe(pooled.length);
    expect(getPoolOfJob('scribe')?.id).toBe('research');
    expect(getJobPoolMembers('research').find((member) => member.jobId === 'scribe')?.resource).toBe('manuscript');
  });
});

describe('discourse', () => {
  it('leaves the salon host, the one job that only makes discourse, to the player', () => {
    expect.assertions(1);

    expect(getPoolOfJob('salon_host')).toBeUndefined();
  });
});

describe('restoring default ratios', () => {
  it('puts every managed resource back to the pool default, 0 where none is listed', () => {
    expect.assertions(3);
    const engine = poolEngine();
    const wood = JOB_POOLS[POOL]!.defaultRatios['wood'] ?? 0;
    engine.setJobPoolRatio(POOL, 'wood', wood === 7 ? 8 : 7);
    engine.setJobPoolRatio(POOL, 'iron_ore', 33);
    engine.resetJobPoolRatios(POOL);

    expect(engine.getJobPoolRatios(POOL)['wood']).toBe(wood);
    expect(engine.getJobPoolRatios(POOL)['iron_ore']).toBe(JOB_POOLS[POOL]!.defaultRatios['iron_ore'] ?? 0);
    expect(engine.getJobPoolRatios(POOL)['stone']).toBe(JOB_POOLS[POOL]!.defaultRatios['stone'] ?? 0);
  });
});

describe('research pool', () => {
  const RES = 'research';
  const LIBRARY = JOBS['librarian']!;
  const CLUB = JOBS['researcher']!;
  const ACADEMIA = JOBS['philosopher']!;

  const researchEngine = (overrides: WorldOverrides = {}): GameEngine => {
    const engine = new GameEngine(createTestWorld({
      population: 30,
      buildings: [LIBRARY.buildingId!, LIBRARY.buildingId!, CLUB.buildingId!, ACADEMIA.buildingId!],
      resources: { food: 500, paper: 500, clay: 500, discourse: 100 },
      ...overrides,
    }));
    engine.getState().prestige.purchases[JOB_POOLS[RES]!.buyId] = 1;
    engine.setJobPoolEnabled(RES, true);

    return engine;
  };

  it('manages the five research jobs and leaves the astronomer and the aether jobs alone', () => {
    expect.assertions(8);
    const ids = getJobPoolMembers(RES).map((member) => member.jobId);

    expect(ids).toContain('philosopher');
    expect(ids).toContain('researcher');
    expect(ids).toContain('research_assistant');
    expect(ids).toContain('librarian');
    expect(ids).toContain('chief');
    expect(ids).not.toContain('astronomer');
    expect(ids).not.toContain('shaman');
    expect(getPoolOfJob('explorer')).toBeUndefined();
  });

  it('puts the philosophers first by their ratio and never takes discourse below zero', () => {
    expect.assertions(3);
    const engine = researchEngine({ resources: { food: 500, paper: 500, clay: 500, discourse: 0 } });
    engine.assignJobPoolWorkers(RES, 12);

    expect(workers(engine, 'philosopher')).toBe(Math.min(engine.getState().jobs['philosopher']!.capacity, 12));
    expect(engine.getJobPoolWorkers(RES)).toBeGreaterThan(0);
    expect(engine.getResourceRates().discourse).toBeGreaterThanOrEqual(-1e-9);
  });

  it('drops the scribes while manuscripts are full, unless research is full too', () => {
    expect.assertions(3);
    const scribeBuilding = JOBS['scribe']!.buildingId!;
    const fullScribes = (researchFull: boolean): number => {
      const engine = researchEngine({
        buildings: [LIBRARY.buildingId!, CLUB.buildingId!, ACADEMIA.buildingId!, scribeBuilding, scribeBuilding],
        resources: { food: 500, paper: 500, clay: 500, discourse: 1000 },
        researchedTechs: ['manuscript_binding', 'librarianship'],
      });
      engine.setJobPoolRatio(RES, 'scribe', 100);
      engine.assignJobPoolWorkers(RES, 12);
      const state = engine.getState();
      state.resources.manuscript = engine.getMaxStorage('manuscript');
      state.resources.research = researchFull ? engine.getMaxStorage('research') : 0;
      engine.runTicks(25);

      return workers(engine, 'scribe');
    };

    expect(JOBS['scribe']!.capacity).toBeDefined();
    expect(fullScribes(false)).toBe(0);
    expect(fullScribes(true)).toBeGreaterThan(0);
  });

  it('does at least as well as a hand split of the same people, and keeps discourse up', () => {
    expect.assertions(2);
    const buildings = [LIBRARY.buildingId!, LIBRARY.buildingId!, CLUB.buildingId!, ACADEMIA.buildingId!, JOBS['research_assistant']!.buildingId!, JOBS['chief']!.buildingId!];
    const world = (): WorldOverrides => ({
      population: 30,
      buildings,
      resources: { food: 500, paper: 500, clay: 500, discourse: 100 },
      workers: { chief: 1, librarian: 2 },
      researchedTechs: ['librarianship'],
    });
    const hand = new GameEngine(createTestWorld(world()));
    const handResearch = hand.getResourceRates().research;

    const engine = researchEngine(world());
    engine.runTicks(25);
    const pooled = engine.getResourceRates();

    expect(pooled.research).toBeGreaterThanOrEqual(handResearch - 1e-6);
    expect(pooled.discourse).toBeGreaterThanOrEqual(-1e-9);
  });
});

describe('the raw pool feeding the people', () => {
  const FARM = JOBS['farmer']!;

  // Forty people trade, so the pool has mouths to feed beyond its own: the
  // unemployed forage their own keep.
  const MARKET = JOBS['merchant']!;
  const farmEngine = (food: number, pooled: number, farms = 30): GameEngine => {
    const engine = poolEngine({
      buildings: [
        ...Array<string>(farms).fill(FARM.buildingId!),
        ...Array<string>(30).fill(LUMBER.buildingId!),
        ...Array<string>(40).fill(MARKET.buildingId!),
      ],
      workers: { merchant: 40 },
      population: 80,
      resources: { food: 0, wood: 0 },
    });
    engine.getState().resources.food = food * engine.getMaxStorage('food');
    engine.assignJobPoolWorkers(POOL, pooled);
    engine.runTicks(1);

    return engine;
  };

  const foodRate = (engine: GameEngine): number => engine.getTickRates().food;

  const setFood = (engine: GameEngine, share: number): void => {
    engine.getState().resources.food = share * engine.getMaxStorage('food');
    engine.runTicks(20);
  };

  it('gains food with the fewest farmers while under the ease-off mark', () => {
    expect.assertions(2);
    const engine = farmEngine(0.5, 30);

    expect(foodRate(engine)).toBeGreaterThan(0);
    engine.getState().jobs['farmer']!.workers -= 1;
    expect(foodRate(engine)).toBeLessThanOrEqual(0);
  });

  it('loses food slowly near the cap, and builds up again only under the refill mark', () => {
    expect.assertions(6);
    const engine = farmEngine(0.5, 30);
    const filling = workers(engine, 'farmer');

    setFood(engine, 0.95);
    const draining = workers(engine, 'farmer');
    expect(draining).toBeLessThan(filling);
    expect(foodRate(engine)).toBeLessThan(0);

    setFood(engine, 0.85);
    expect(workers(engine, 'farmer')).toBe(draining);

    setFood(engine, 0.75);
    expect(workers(engine, 'farmer')).toBe(filling);
    expect(foodRate(engine)).toBeGreaterThan(0);

    setFood(engine, 0.85);
    expect(workers(engine, 'farmer')).toBe(filling);
  });

  it('farms before any other job when workers are few', () => {
    expect.assertions(2);
    const engine = farmEngine(0.5, 2);

    expect(workers(engine, 'farmer')).toBe(2);
    expect(workers(engine, 'lumberjack')).toBe(0);
  });

  it('puts extra workers on food for a food ratio, but not near the cap', () => {
    expect.assertions(2);
    const engine = farmEngine(0.5, 30);
    const plain = workers(engine, 'farmer');
    engine.setJobPoolRatio(POOL, 'food', MAX_JOB_POOL_RATIO);
    engine.runTicks(20);

    expect(workers(engine, 'farmer')).toBeGreaterThan(plain);

    setFood(engine, 0.95);
    expect(workers(engine, 'farmer')).toBeLessThan(plain);
  });

  it('warns when short of people or farm slots, not while easing off', () => {
    expect.assertions(4);

    expect(farmEngine(0.5, 30).isJobPoolShortOfFood(POOL)).toBe(false);
    expect(farmEngine(0.5, 1).isJobPoolShortOfFood(POOL)).toBe(true);
    expect(farmEngine(0.5, 30, 1).isJobPoolShortOfFood(POOL)).toBe(true);
    expect(farmEngine(0.95, 30).isJobPoolShortOfFood(POOL)).toBe(false);
  });
});
