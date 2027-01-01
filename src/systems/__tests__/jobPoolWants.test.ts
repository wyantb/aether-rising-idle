import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { FAITH_BUYS } from '../../data/faithBuys.js';
import { getBuildingQueueCapState } from '../engineLogic.js';
import { createTestWorld } from './testWorld.js';

const MINES = ['copper_mine', 'tin_mine'];
const CITY = ['lumberjack', 'quarry', ...MINES, 'brazier'];

/**
 * A raw pool over one of each building, with its two miners on the job and a
 * brazier, short of stock, on the queue when Building Queue is owned.
 */
const cityEngine = (buys: ('raw_job_pool' | 'building_queue')[] = ['raw_job_pool', 'building_queue']): GameEngine => {
  const engine = new GameEngine(createTestWorld({
    population: 20,
    buildings: [...Array<string>(6).fill('lumberjack'), 'quarry', ...MINES],
    unlockedBuildings: CITY,
    researchedTechs: ['mining'],
    resources: { food: 500 },
  }));
  engine.getState().prestige.faithPower = buys.reduce((sum, id) => sum + FAITH_BUYS[id].cost, 0);
  for (const id of buys) {engine.purchaseFaithBuy(id);}
  engine.getMaxStorage = () => 100000;
  // `getState` is a shallow copy, so the queue goes in through a load.
  engine.loadState({ ...engine.getState(), buildingQueue: buys.includes('building_queue') ? ['brazier'] : [] });
  engine.setJobPoolEnabled('raw', true);
  // Lumber has slots to spare and stone keeps its first worker only, so the mines are all the pool wants more of.
  engine.setJobPoolRatio('raw', 'stone', 0);
  engine.setJobPoolRatio('raw', 'copper', 100);
  engine.setJobPoolRatio('raw', 'tin', 100);
  engine.assignJobPoolWorkers('raw', 6);

  return engine;
};

const wants = (engine: GameEngine): string[] => engine.getJobPoolWants('raw').map((want) => want.buildingId).sort();

describe('pool wants', () => {
  it('lists the buildings of full jobs a queued building is short of', () => {
    expect.assertions(2);
    const engine = cityEngine();
    expect(engine.getState().jobs['copper_miner']!.workers).toBe(engine.getState().jobs['copper_miner']!.capacity);
    expect(wants(engine)).toEqual([...MINES].sort());
  });

  it('is listed without Building Queue, for a falling stock', () => {
    expect.assertions(2);
    const engine = cityEngine(['raw_job_pool']);
    expect(wants(engine)).toEqual([]);

    const rates = engine.getTickRates();
    engine.getTickRates = () => ({ ...rates, copper: -1 });
    expect(wants(engine)).toEqual(['copper_mine']);
  });

  it('drops a building once enough are queued, and everything when the pool is off', () => {
    expect.assertions(2);
    const engine = cityEngine();
    const amount = engine.getJobPoolWants('raw').find((want) => want.buildingId === 'copper_mine')!.amount;
    for (let i = 0; i < amount; i++) {engine.queueBuilding('copper_mine');}
    expect(wants(engine)).toEqual(['tin_mine']);

    engine.setJobPoolEnabled('raw', false);
    expect(wants(engine)).toEqual([]);
  });

  it('wants nothing from a job the pool has no use for another worker in', () => {
    expect.assertions(1);
    const engine = cityEngine();
    engine.assignJobPoolWorkers('raw', -6);

    expect(wants(engine)).toEqual([]);
  });
});

describe('queueing from a job row', () => {
  it('queues the job\'s building, and needs Building Queue', () => {
    expect.assertions(3);
    const engine = cityEngine();
    expect(engine.queueJobBuilding('copper_miner')).toBe(true);
    expect(engine.getBuildingQueue()).toEqual(['brazier', 'copper_mine']);

    expect(cityEngine(['raw_job_pool']).queueJobBuilding('copper_miner')).toBe(false);
  });

  it('says why a building cannot be queued', () => {
    expect.assertions(4);
    const engine = cityEngine();
    expect(engine.getJobQueueBlock('copper_miner')).toBeUndefined();
    expect(engine.getJobQueueBlock('iron_miner')).toBe('locked');

    // With no sheds, storage stops a run of queued copies long before the queue is full.
    for (let i = 0; i < 6; i++) {engine.queueBuilding('copper_mine');}
    expect(engine.getJobQueueBlock('copper_miner')).toBe('storage');

    const room = getBuildingQueueCapState(engine.getState()) - engine.getBuildingQueue().length;
    for (let i = 0; i < room; i++) {engine.queueBuilding('brazier');}
    expect(engine.getJobQueueBlock('lumberjack')).toBe('full');
  });
});

describe('queueing from a pool row', () => {
  it('queues one of each wanted building a press, up to its amount, then the fully staffed ones', () => {
    expect.assertions(3);
    const engine = cityEngine();
    const target = Object.fromEntries(engine.getJobPoolWants('raw').map((want) => [want.buildingId, want.amount]));
    const queued = (id: string): number => engine.getBuildingQueue().filter((entry) => entry === id).length;
    const presses = Math.max(...Object.values(target));

    const got: number[][] = [];
    const expected: number[][] = [];
    for (let press = 1; press <= presses; press++) {
      engine.queueJobPoolBuildings('raw');
      got.push(MINES.map(queued));
      expected.push(MINES.map((id) => Math.min(press, target[id]!)));
    }

    expect(got).toEqual(expected);
    expect(wants(engine)).toEqual([]);
    expect(engine.getJobPoolQueuePlan('raw')).toContain('copper_mine');
  });

  it('counts copies already queued towards the amount', () => {
    expect.assertions(1);
    const engine = cityEngine();
    const amount = (): number => engine.getJobPoolWants('raw').find((want) => want.buildingId === 'copper_mine')?.amount ?? 0;
    const before = amount();
    engine.queueBuilding('copper_mine');

    expect(amount()).toBe(before - 1);
  });

  it('stops at the room left in the queue, and leaves the queue alone until pressed', () => {
    expect.assertions(3);
    const engine = cityEngine();
    const cap = getBuildingQueueCapState(engine.getState());
    for (let i = engine.getBuildingQueue().length; i < cap - 1; i++) {engine.queueBuilding('brazier');}

    expect(engine.getJobPoolQueuePlan('raw').length).toBe(1);
    expect(engine.getBuildingQueue().length).toBe(cap - 1);
    engine.queueJobPoolBuildings('raw');
    expect(engine.getBuildingQueue().length).toBe(cap);
  });

  it('queues nothing when nothing is wanted or fully staffed', () => {
    expect.assertions(2);
    const engine = cityEngine();
    engine.assignJobPoolWorkers('raw', -6);

    expect(engine.getJobPoolQueuePlan('raw')).toEqual([]);
    expect(engine.queueJobPoolBuildings('raw')).toBe(false);
  });
});
