import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { FAITH_BUYS, type BuildingOptimizationGroup, type SimpleFaithBuyId } from '../../data/faithBuys.js';
import { BUILDING_FOR_JOB, JOBS } from '../../data/jobs.js';
import { RESOURCES, type ResourceEnum } from '../../data/resources.js';
import { SKILLS } from '../../data/skills.js';
import { createTestWorld, type WorldOverrides } from './testWorld.js';

const buyFor = (group: BuildingOptimizationGroup): SimpleFaithBuyId =>
  (Object.values(FAITH_BUYS).find((entry) => entry.buildingOptimization?.group === group)!).id;

const perBuilding = (group: BuildingOptimizationGroup, level: number): number =>
  FAITH_BUYS[buyFor(group)].buildingOptimization!.perBuilding[level - 1]!;

const copies = (jobId: string, count: number): string[] => Array<string>(count).fill(BUILDING_FOR_JOB[jobId]!);

const world = (overrides: WorldOverrides, group?: BuildingOptimizationGroup, level = 0): GameEngine => {
  const state = createTestWorld(overrides);
  if (group) {state.prestige.purchases[buyFor(group)] = level;}

  return new GameEngine(state);
};

const stocked = Object.fromEntries(Object.keys(RESOURCES).map((key) => [key, 50]));

/** One job's output and upkeep of a resource, per second. */
const contribution = (engine: GameEngine, jobId: string, resource: ResourceEnum) => {
  const { producers, consumers } = engine.getResourceBreakdown(resource);
  const name = JOBS[jobId]!.name;

  return {
    produced: producers.find((entry) => entry.label === name)?.value ?? 0,
    consumed: consumers.find((entry) => entry.label === name)?.value ?? 0,
  };
};

describe('Building Optimization Faith buys', () => {
  it('are offered only once the Basic Restart Challenge is completed, and charge their levels in turn', () => {
    expect.assertions(8);
    const id = buyFor('raw');
    const costs = FAITH_BUYS[id].levelCosts!;
    const engine = world({});
    engine.getState().prestige.faithPower = costs[0]! + costs[1]!;

    expect(engine.getFaithTabOptions().upgrades).not.toContain(id);
    expect(engine.canAffordFaithBuy(id)).toBe(false);

    engine.getState().prestige.skills.push(SKILLS.basic_restart_completed.id);
    expect(engine.getFaithTabOptions().upgrades).toContain(id);
    expect(engine.purchaseFaithBuy(id)).toBe(true);
    expect(engine.getFaithPower()).toBe(costs[1]);
    expect(engine.purchaseFaithBuy(id)).toBe(true);
    expect(engine.getFaithPower()).toBe(0);
    expect(engine.getFaithTabOptions().upgrades).not.toContain(id);
  });

  it.each([
    ['raw', 'iron_miner', 'iron_ore', 10, 1],
    ['raw', 'iron_miner', 'iron_ore', 11, 2],
    ['manufactured', 'iron_caster', 'iron', 7, 2],
    ['culture', 'playwright', 'plays', 4, 1],
  ] as const)('%s: %s gains the per-building bonus for each of its buildings', (group, jobId, resource, count, level) => {
    expect.assertions(4);
    const overrides: WorldOverrides = { workers: { [jobId]: 2 }, buildings: copies(jobId, count), resources: stocked };
    const base = contribution(world(overrides), jobId, resource);
    const boosted = contribution(world(overrides, group, level), jobId, resource);
    const factor = 1 + count * perBuilding(group, level);

    expect(base.produced).toBeGreaterThan(0);
    expect(boosted.produced).toBeCloseTo(base.produced * factor);
    expect(world(overrides, group, level).getJobProductionBoosts(jobId, resource).optimization).toBeCloseTo(factor);
    // Upkeep is not scaled.
    const input = Object.keys(JOBS[jobId]!.consumption)[0] as ResourceEnum | undefined;
    expect(input ? contribution(world(overrides, group, level), jobId, input).consumed : 0)
      .toBeCloseTo(input ? contribution(world(overrides), jobId, input).consumed : 0);
  });

  it('realizes the boosted output on a tick', () => {
    expect.assertions(1);
    const overrides: WorldOverrides = { workers: { iron_miner: 2 }, buildings: copies('iron_miner', 10) };
    const base = world(overrides);
    const boosted = world(overrides, 'raw', 2);
    base.runTicks(1);
    boosted.runTicks(1);

    expect(boosted.getState().resources.iron_ore)
      .toBeCloseTo(base.getState().resources.iron_ore * (1 + 10 * perBuilding('raw', 2)));
  });

  it('leaves the farmer alone', () => {
    expect.assertions(1);
    const engine = world({ workers: { farmer: 2 }, buildings: copies('farmer', 5) }, 'raw', 2);

    expect(engine.getJobProductionBoosts('farmer', 'food').optimization).toBe(1);
  });

  it('boosts the dramaturge\'s own influence and not what it grants', () => {
    expect.assertions(3);
    const overrides: WorldOverrides = {
      workers: { dramaturge: 2, playwright: 2 },
      buildings: copies('dramaturge', 3),
      researchedTechs: ['drama_guild'],
      resources: stocked,
    };
    const base = world(overrides);
    const boosted = world(overrides, 'culture', 1);

    expect(contribution(base, 'dramaturge', 'cultural_influence').produced).toBeGreaterThan(0);
    expect(contribution(boosted, 'dramaturge', 'cultural_influence').produced)
      .toBeCloseTo(contribution(base, 'dramaturge', 'cultural_influence').produced * (1 + 3 * perBuilding('culture', 1)));
    expect(contribution(boosted, 'playwright', 'plays').produced)
      .toBeCloseTo(contribution(base, 'playwright', 'plays').produced);
  });

  it('gives a smith nothing, and does not strengthen its tools', () => {
    expect.assertions(3);
    const overrides: WorldOverrides = {
      workers: { brazier_tender: 2, lumberjack: 2 },
      buildings: copies('brazier_tender', 6),
      researchedTechs: ['bronze_axe'],
      resources: stocked,
    };
    const base = world(overrides);
    const boosted = world(overrides, 'manufactured', 2);

    expect(base.getJobProductionBoosts('lumberjack', 'wood').tool).toBeGreaterThan(1);
    expect(boosted.getJobProductionBoosts('lumberjack', 'wood').tool)
      .toBeCloseTo(base.getJobProductionBoosts('lumberjack', 'wood').tool);
    expect(boosted.getJobProductionBoosts('brazier_tender', 'bronze').optimization).toBe(1);
  });

  it('only marks jobs that have a building of their own and make no food', () => {
    const marked = Object.keys(JOBS).filter((id) => JOBS[id]!.buildingOptimization);
    expect.assertions(1 + 2 * marked.length);

    expect(marked.length).toBeGreaterThan(0);
    for (const id of marked) {
      expect(BUILDING_FOR_JOB[id]).toBeTruthy();
      expect(JOBS[id]!.production).not.toHaveProperty('food');
    }
  });
});
