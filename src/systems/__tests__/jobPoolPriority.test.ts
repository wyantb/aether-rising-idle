import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { FAITH_BUYS } from '../../data/faithBuys.js';
import { BUILDING_TYPES, getBuildingScaledCost } from '../../data/buildings.js';
import { JOB_POOLS } from '../../data/jobPools.js';
import { MONUMENTS } from '../../data/monuments.js';
import { ROCKET } from '../../data/rocket.js';
import { CAPPED_RESOURCES } from '../../data/resources.js';
import { createEnvelope, decodeEnvelopeText, deserializePayload, serializeState } from '../saveSystem.js';
import { parseJobPoolConfig } from '../jobPoolConfig.js';
import type { JobPoolCondition } from '../../types/worldState.js';
import { createTestWorld, type WorldOverrides } from './testWorld.js';

const FORGE = 'temple_of_the_grand_forge';
const UNKNOWN = 'monument_of_the_unknown';
const MUSE = 'temple_of_the_muse';
const SHORT = JOB_POOLS['raw']!.builtInPriorities![0]!.id;
const [ROCKET_ID, ALL_THREE, FORGE_MUSE, FORGE_ONLY, OTHERS, LEARNED] = JOB_POOLS['manufactured']!.builtInPriorities!.map((entry) => entry.id);

const engineWith = (buys: ('raw_job_pool' | 'manufactured_job_pool' | 'cultural_job_pool' | 'building_queue')[], overrides: WorldOverrides = {}): GameEngine => {
  const engine = new GameEngine(createTestWorld({ population: 5, ...overrides }));
  engine.getState().prestige.faithPower = buys.reduce((sum, id) => sum + FAITH_BUYS[id].cost, 0);
  for (const id of buys) {engine.purchaseFaithBuy(id);}

  return engine;
};

const ids = (engine: GameEngine, poolId: string): string[] => engine.getJobPoolPriorities(poolId).map((entry) => entry.id);

// `getState` is a shallow copy, so the queue goes in through a load.
const setQueue = (engine: GameEngine, buildingQueue: string[]): void => {
  engine.loadState({ ...engine.getState(), buildingQueue });
};

/** An engine with a queued copper-costing building and storage for all of it. */
const queuedEngine = (): GameEngine => {
  const engine = engineWith(['raw_job_pool', 'building_queue']);
  const state = engine.getState();
  const cost = getBuildingScaledCost(BUILDING_TYPES.find((type) => type.id === 'brazier')!, 0, new Set());
  engine.getMaxStorage = () => 100000;
  for (const key of CAPPED_RESOURCES) {state.resources[key] = cost[key];}
  setQueue(engine, ['brazier']);

  return engine;
};

describe('built-in priorities', () => {
  it.each([
    ['pool first', ['raw_job_pool', 'building_queue'] as const],
    ['queue first', ['building_queue', 'raw_job_pool'] as const],
  ])('hands the copper/tin one out once both are owned, %s', (_, order) => {
    expect.assertions(3);
    const engine = engineWith([order[0]]);
    expect(ids(engine, 'raw')).toEqual([]);

    engine.getState().prestige.faithPower = FAITH_BUYS[order[1]].cost;
    engine.purchaseFaithBuy(order[1]);

    expect(ids(engine, 'raw')).toEqual([SHORT]);
    expect(engine.getJobPoolPriorities('raw')[0]!.ratios['copper']).toBeGreaterThan(engine.getJobPoolRatios('raw')['copper']!);
  });

  it('copies the ratios the player has, and stays deleted after a reload', () => {
    expect.assertions(3);
    const engine = engineWith(['raw_job_pool']);
    engine.setJobPoolRatio('raw', 'wood', 7);
    engine.getState().prestige.faithPower = FAITH_BUYS['building_queue'].cost;
    engine.purchaseFaithBuy('building_queue');

    expect(engine.getJobPoolPriorities('raw')[0]!.ratios['wood']).toBe(7);

    engine.deleteJobPoolPriority('raw', SHORT);
    engine.loadState(deserializePayload(serializeState(engine.getState())));

    expect(ids(engine, 'raw')).toEqual([]);
    expect(engine.getJobPoolRatios('raw')['wood']).toBe(7);
  });

  it('reaches a save that owns the pools already', () => {
    expect.assertions(2);
    const engine = new GameEngine(createTestWorld({ population: 5 }));
    const state = engine.getState();
    state.prestige.purchases['manufactured_job_pool'] = 1;
    expect(ids(engine, 'manufactured')).toEqual([]);

    engine.loadState(deserializePayload(serializeState(state)));

    expect(ids(engine, 'manufactured')).toEqual([ROCKET_ID, ALL_THREE, FORGE_MUSE, FORGE_ONLY, OTHERS, LEARNED]);
  });
});

describe('the short of condition', () => {
  it('holds only while a queued building needs more than is on hand', () => {
    expect.assertions(3);
    const engine = queuedEngine();
    expect(engine.getActiveJobPoolPriority('raw')).toBeUndefined();

    engine.getState().resources.tin -= 1;
    expect(engine.getActiveJobPoolPriority('raw')?.id).toBe(SHORT);

    setQueue(engine, []);
    expect(engine.getActiveJobPoolPriority('raw')).toBeUndefined();
  });

  it('checks every queued copy at its own price, not only the front', () => {
    expect.assertions(2);
    const engine = queuedEngine();
    setQueue(engine, ['hut', 'brazier']);
    expect(engine.getActiveJobPoolPriority('raw')).toBeUndefined();

    setQueue(engine, ['brazier', 'brazier']);
    expect(engine.getActiveJobPoolPriority('raw')?.id).toBe(SHORT);
  });

  it('ignores a building that costs more than storage holds', () => {
    expect.assertions(1);
    const engine = queuedEngine();
    engine.getState().resources.copper = 0;
    engine.getMaxStorage = () => 1;

    expect(engine.getActiveJobPoolPriority('raw')).toBeUndefined();
  });
});

describe('monument, research and project conditions', () => {
  it('uses the topmost one that holds', () => {
    expect.assertions(8);
    const engine = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    const state = engine.getState();
    const active = (): string | undefined => engine.getActiveJobPoolPriority('manufactured')?.id;

    expect(active()).toBeUndefined();
    state.researchedTechnologies.push('learned_society');
    expect(active()).toBe(LEARNED);
    state.monuments[MUSE]!.building = true;
    expect(active()).toBe(OTHERS);
    state.monuments[FORGE]!.building = true;
    expect(active()).toBe(FORGE_MUSE);
    state.monuments[MUSE]!.building = false;
    expect(active()).toBe(FORGE_ONLY);
    state.monuments[UNKNOWN]!.building = true;
    expect(active()).toBe(ALL_THREE);
    state.rocket.building = true;
    expect(active()).toBe(ROCKET_ID);
    engine.updateJobPoolPriority('manufactured', ROCKET_ID!, { enabled: false });
    expect(active()).toBe(ALL_THREE);
  });

  it('never holds with nothing picked', () => {
    expect.assertions(3);
    const engine = engineWith(['raw_job_pool']);
    const id = engine.addJobPoolPriority('raw')!;

    const empty: JobPoolCondition[] = [
      { kind: 'buildingAll', monumentIds: [] },
      { kind: 'buildingAny', monumentIds: [] },
      { kind: 'researched', techIds: [] },
    ];

    for (const condition of empty) {
      engine.updateJobPoolPriority('raw', id, { condition });
      expect(engine.getActiveJobPoolPriority('raw')).toBeUndefined();
    }
  });

  it('loads a save holding a condition that has no equivalent, without that priority', () => {
    expect.assertions(2);
    const engine = engineWith(['raw_job_pool']);
    const payload = JSON.parse(JSON.stringify(serializeState(engine.getState())));
    payload.settings.jobPools.raw = {
      ratios: {},
      priorities: [{ id: 'old', name: 'Old', enabled: true, condition: { kind: 'noMonument', monumentId: null }, ratios: {} }],
    };
    const loaded = decodeEnvelopeText(JSON.stringify(createEnvelope(payload)));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {engine.loadState(deserializePayload(loaded.envelope.state));}

    expect(ids(engine, 'raw')).toEqual([]);
  });
});

describe('placement', () => {
  it('places by the active priority, and by the pool ratios otherwise', () => {
    expect.assertions(2);
    const engine = engineWith(['raw_job_pool'], {
      population: 10,
      buildings: ['lumberjack', 'lumberjack', 'lumberjack', 'lumberjack', 'lumberjack', 'quarry', 'quarry', 'quarry', 'quarry', 'quarry'],
      resources: { wood: 10, stone: 10, food: 500 },
    });
    engine.setJobPoolEnabled('raw', true);
    engine.setJobPoolRatio('raw', 'stone', 0);
    engine.assignJobPoolWorkers('raw', 5);
    expect(engine.getState().jobs['lumberjack']!.workers).toBe(4);

    const id = engine.addJobPoolPriority('raw')!;
    engine.setJobPoolPriorityRatio('raw', id, 'wood', 0);
    engine.setJobPoolPriorityRatio('raw', id, 'stone', 60);
    engine.updateJobPoolPriority('raw', id, { condition: { kind: 'researched', techIds: ['mining'] } });
    engine.getState().researchedTechnologies.push('mining');
    engine.runTicks(1);

    expect(engine.getState().jobs['quarrier']!.workers).toBe(4);
  });
});

const SEES_ALL = [
  ...MONUMENTS.flatMap((monument) => monument.requiresTechs), ...ROCKET.requiresTechs, 'learned_society', 'mining',
];

describe('priorities that name what the player has not seen', () => {
  const listed = (engine: GameEngine): string[] => engine.getVisibleJobPoolPriorities('manufactured').map((entry) => entry.id);

  it('are hidden until each is seen, and exported either way', () => {
    expect.assertions(4);
    const engine = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    const seen = engine.getState().prestige.discoveredTechnologies;
    expect(listed(engine)).toEqual([]);

    seen.push(...MONUMENTS.find((monument) => monument.id === MUSE)!.requiresTechs);
    expect(listed(engine)).toEqual([OTHERS]);

    const result = parseJobPoolConfig(JSON.stringify(engine.getJobPoolConfig()));
    expect(result.ok && result.config.pools['manufactured']!.priorities.length).toBe(6);

    seen.push(...SEES_ALL);
    expect(listed(engine)).toEqual([ROCKET_ID, ALL_THREE, FORGE_MUSE, FORGE_ONLY, OTHERS, LEARNED]);
  });

  it('keep their place when a listed one is moved past them', () => {
    expect.assertions(2);
    const engine = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    const seen = engine.getState().prestige.discoveredTechnologies;
    seen.push(...MONUMENTS.find((monument) => monument.id === MUSE)!.requiresTechs, 'learned_society');
    expect(listed(engine)).toEqual([OTHERS, LEARNED]);

    engine.moveJobPoolPriority('manufactured', LEARNED!, -1);
    expect(ids(engine, 'manufactured')).toEqual([ROCKET_ID, ALL_THREE, FORGE_MUSE, FORGE_ONLY, LEARNED, OTHERS]);
  });
});

describe('the config file', () => {
  it('round trips ratios and priorities in order, leaving the switch alone', () => {
    expect.assertions(4);
    const source = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    source.getState().prestige.discoveredTechnologies.push(...SEES_ALL);
    source.setJobPoolRatio('manufactured', 'clay', 3);
    source.moveJobPoolPriority('manufactured', FORGE_ONLY!, -1);
    const result = parseJobPoolConfig(JSON.stringify(source.getJobPoolConfig(), null, 2));
    const config = result.ok ? result.config : source.getJobPoolConfig();

    const target = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    target.setJobPoolEnabled('manufactured', true);
    target.deleteJobPoolPriority('manufactured', ROCKET_ID!);
    target.applyJobPoolConfig(config);

    expect(target.getJobPoolRatios('manufactured')['clay']).toBe(3);
    expect(ids(target, 'manufactured')).toEqual([ROCKET_ID, ALL_THREE, FORGE_ONLY, FORGE_MUSE, OTHERS, LEARNED]);
    expect(target.isJobPoolOn('manufactured')).toBe(true);
    expect(target.getJobPoolConfig()).toEqual(source.getJobPoolConfig());
  });

  it('always reads back what the game writes', () => {
    expect.assertions(2);
    const engine = engineWith(['raw_job_pool', 'manufactured_job_pool', 'building_queue']);
    // Names the game no longer knows, as an older save could hold them.
    engine.getState().settings.jobPools['manufactured']!.ratios = { clay: 5, Clay: 100 };
    engine.addJobPoolPriority('raw');

    const result = parseJobPoolConfig(JSON.stringify(engine.getJobPoolConfig()));
    expect(result.ok).toBe(true);
    expect(parseJobPoolConfig(JSON.stringify(engineWith([]).getJobPoolConfig())).ok).toBe(true);
  });

  it('refuses a file with anything wrong in it, and says where', () => {
    const good = engineWith(['raw_job_pool', 'manufactured_job_pool']).getJobPoolConfig();
    const pool = good.pools['manufactured']!;
    const priority = pool.priorities[0]!;
    const withPool = (changes: object): string =>
      JSON.stringify({ ...good, pools: { ...good.pools, manufactured: { ...pool, ...changes } } });
    const withPriority = (changes: object): string => withPool({ priorities: [{ ...priority, ...changes }] });

    const cases: [string, string][] = [
      ['nonsense', 'JSON'],
      [JSON.stringify({ ...good, format: 'other' }), 'format'],
      [JSON.stringify({ ...good, extra: 1 }), 'extra'],
      [JSON.stringify({ ...good, pools: { nope: pool } }), 'pools.nope'],
      [withPool({ ratios: { Clay: 100 } }), 'Clay'],
      [withPool({ ratios: {} }), 'ratios'],
      [withPool({ ratios: { clay: 101 } }), 'clay'],
      [withPool({ ratios: { clay: -1 } }), 'clay'],
      [withPool({ ratios: { clay: '5' } }), 'clay'],
      [withPool({ priorities: undefined }), 'priorities'],
      [withPool({ builtInsAdded: undefined }), 'builtInsAdded'],
      [withPool({ builtInsAdded: ['nope'] }), 'nope'],
      [withPool({ priorities: [priority, priority] }), 'twice'],
      [withPriority({ ratios: { wood: 1 } }), 'wood'],
      [withPriority({ extra: 1 }), 'extra'],
      [withPriority({ condition: { kind: 'noMonument', monumentId: null } }), 'condition'],
      [withPriority({ condition: { kind: 'buildingAny', monumentIds: ['nope'] } }), 'nope'],
      [withPriority({ condition: { kind: 'researched', techIds: ['nope'] } }), 'nope'],
      [withPriority({ condition: { kind: 'short', resources: ['wood'] } }), 'wood'],
    ];

    expect.assertions(cases.length);
    for (const [text, where] of cases) {
      const result = parseJobPoolConfig(text);
      expect(result.ok ? '' : result.error).toContain(where);
    }
  });
});

describe('the cultural pool', () => {
  it('uses the Muse ratios while the Muse is being built, and its own otherwise', () => {
    expect.assertions(3);
    const engine = engineWith(['raw_job_pool', 'manufactured_job_pool', 'cultural_job_pool']);
    const muse = JOB_POOLS['cultural']!.builtInPriorities![0]!;
    expect(ids(engine, 'cultural')).toEqual([muse.id]);
    expect(engine.getActiveJobPoolPriority('cultural')).toBeUndefined();

    engine.getState().monuments[MUSE]!.building = true;
    expect(engine.getActiveJobPoolPriority('cultural')?.ratios).toEqual(muse.ratios);
  });
});

describe('restoring the default job pools', () => {
  it('resets ratios and priorities and leaves the switches', () => {
    expect.assertions(4);
    const engine = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    const fresh = engineWith(['raw_job_pool', 'manufactured_job_pool']).getJobPoolPriorities('manufactured');
    engine.setJobPoolEnabled('manufactured', false);
    engine.setJobPoolRatio('manufactured', 'clay', 3);
    engine.deleteJobPoolPriority('manufactured', ROCKET_ID!);
    engine.updateJobPoolPriority('manufactured', ALL_THREE!, { enabled: false, name: 'Mine' });
    engine.addJobPoolPriority('manufactured');

    engine.restoreDefaultJobPools();

    expect(engine.getJobPoolRatios('manufactured')).toEqual(JOB_POOLS['manufactured']!.defaultRatios);
    expect(engine.getJobPoolPriorities('manufactured')).toEqual(fresh);
    expect(engine.getState().settings.jobPools['manufactured']?.enabled).toBe(false);
    expect(ids(engine, 'manufactured')).toEqual([ROCKET_ID, ALL_THREE, FORGE_MUSE, FORGE_ONLY, OTHERS, LEARNED]);
  });
});

describe('ratios stored by 0.4.2', () => {
  const OLD_RAW = { wood: 50, stone: 50, copper: 2, tin: 2, iron_ore: 0, coal: 0, lime: 0, sand: 0, zinc: 0 };

  /** A save written by `gameVersion`, without the upgrade mark, holding these raw ratios. */
  const load = (gameVersion: string, ratios: Record<string, number>): ReturnType<typeof deserializePayload> => {
    const payload = JSON.parse(JSON.stringify(serializeState(engineWith(['raw_job_pool']).getState())));
    delete payload.settings.jobPoolRatiosUpgraded;
    payload.settings.jobPools.raw = { enabled: true, ratios };
    const loaded = decodeEnvelopeText(JSON.stringify({ ...createEnvelope(payload), gameVersion }));

    return deserializePayload(loaded.ok ? loaded.envelope.state : payload);
  };

  it('become the current defaults when they are exactly the old ones', () => {
    expect.assertions(2);
    const state = load('0.4.2', OLD_RAW);

    expect(state.settings.jobPools['raw']!.ratios).toEqual(JOB_POOLS['raw']!.defaultRatios);
    expect(state.settings.jobPoolRatiosUpgraded).toBe(true);
  });

  it('stay when any differs, or the save is from another version', () => {
    expect.assertions(2);
    expect(load('0.4.2', { ...OLD_RAW, wood: 51 }).settings.jobPools['raw']!.ratios['wood']).toBe(51);
    expect(load('0.4.1', OLD_RAW).settings.jobPools['raw']!.ratios).toEqual(OLD_RAW);
  });

  it('cover the cultural pool too', () => {
    expect.assertions(1);
    const payload = JSON.parse(JSON.stringify(serializeState(engineWith([]).getState())));
    delete payload.settings.jobPoolRatiosUpgraded;
    payload.settings.jobPools.cultural = { ratios: { plays: 100, painting: 17, sculpture: 17, curios: 11 } };
    const loaded = decodeEnvelopeText(JSON.stringify({ ...createEnvelope(payload), gameVersion: '0.4.2' }));

    expect(loaded.ok ? loaded.envelope.state.settings?.jobPools['cultural']?.ratios : undefined)
      .toEqual(JOB_POOLS['cultural']!.defaultRatios);
  });

  it('stay when set by hand after the upgrade', () => {
    expect.assertions(1);
    const engine = new GameEngine(load('0.4.2', OLD_RAW));
    for (const [resource, ratio] of Object.entries(OLD_RAW)) {engine.setJobPoolRatio('raw', resource, ratio);}
    const saved = decodeEnvelopeText(JSON.stringify({ ...createEnvelope(serializeState(engine.getState())), gameVersion: '0.4.2' }));

    expect(saved.ok ? deserializePayload(saved.envelope.state).settings.jobPools['raw']!.ratios : undefined)
      .toEqual({ ...OLD_RAW, food: 0 });
  });
});
