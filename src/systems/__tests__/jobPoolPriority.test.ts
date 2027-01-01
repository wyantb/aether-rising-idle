import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { FAITH_BUYS } from '../../data/faithBuys.js';
import { BUILDING_TYPES, getBuildingScaledCost } from '../../data/buildings.js';
import { JOB_POOLS } from '../../data/jobPools.js';
import { CAPPED_RESOURCES } from '../../data/resources.js';
import { createEnvelope, decodeEnvelopeText, deserializePayload, serializeState } from '../saveSystem.js';
import { parseJobPoolConfig } from '../jobPoolConfig.js';
import type { JobPoolCondition } from '../../types/worldState.js';
import { createTestWorld, type WorldOverrides } from './testWorld.js';

const FORGE = 'temple_of_the_grand_forge';
const UNKNOWN = 'monument_of_the_unknown';
const MUSE = 'temple_of_the_muse';
const SHORT = JOB_POOLS['raw']!.builtInPriorities![0]!.id;
const [ROCKET, ALL_THREE, FORGE_ONLY, OTHERS, LEARNED] = JOB_POOLS['manufactured']!.builtInPriorities!.map((entry) => entry.id);

const engineWith = (buys: ('raw_job_pool' | 'manufactured_job_pool' | 'building_queue')[], overrides: WorldOverrides = {}): GameEngine => {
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

    expect(ids(engine, 'manufactured')).toEqual([ROCKET, ALL_THREE, FORGE_ONLY, OTHERS, LEARNED]);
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
    expect.assertions(7);
    const engine = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    const state = engine.getState();
    const active = (): string | undefined => engine.getActiveJobPoolPriority('manufactured')?.id;

    expect(active()).toBeUndefined();
    state.researchedTechnologies.push('learned_society');
    expect(active()).toBe(LEARNED);
    state.monuments[MUSE]!.building = true;
    expect(active()).toBe(OTHERS);
    state.monuments[FORGE]!.building = true;
    expect(active()).toBe(FORGE_ONLY);
    state.monuments[UNKNOWN]!.building = true;
    expect(active()).toBe(ALL_THREE);
    state.rocket.building = true;
    expect(active()).toBe(ROCKET);
    engine.updateJobPoolPriority('manufactured', ROCKET!, { enabled: false });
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

describe('the config file', () => {
  it('round trips ratios and priorities in order, leaving the switch alone', () => {
    expect.assertions(4);
    const source = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    source.setJobPoolRatio('manufactured', 'clay', 3);
    source.moveJobPoolPriority('manufactured', FORGE_ONLY!, -1);
    const config = parseJobPoolConfig(JSON.stringify(source.getJobPoolConfig(), null, 2))!;

    const target = engineWith(['raw_job_pool', 'manufactured_job_pool']);
    target.setJobPoolEnabled('manufactured', true);
    target.deleteJobPoolPriority('manufactured', ROCKET!);
    target.applyJobPoolConfig(config);

    expect(target.getJobPoolRatios('manufactured')['clay']).toBe(3);
    expect(ids(target, 'manufactured')).toEqual([ROCKET, FORGE_ONLY, ALL_THREE, OTHERS, LEARNED]);
    expect(target.isJobPoolOn('manufactured')).toBe(true);
    expect(target.getJobPoolConfig()).toEqual(source.getJobPoolConfig());
  });

  it('refuses text that is not a job pool setup', () => {
    expect.assertions(3);
    const config = engineWith(['raw_job_pool', 'manufactured_job_pool']).getJobPoolConfig();

    expect(parseJobPoolConfig('nonsense')).toBeUndefined();
    expect(parseJobPoolConfig(JSON.stringify({ ...config, format: 'other' }))).toBeUndefined();
    expect(parseJobPoolConfig(JSON.stringify({ ...config, pools: { nope: { ratios: {} } } }))).toBeUndefined();
  });
});
