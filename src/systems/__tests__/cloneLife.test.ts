import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { CLONE_FOOD_COST_STEP, CLONE_POPULATION_PER_COST_STEP, getCloneFoodCost } from '../population.js';
import { createTestWorld } from './testWorld.js';

/** A world with food in store, room to grow and a loop that began with humans and elves. */
const makeEngine = (population: number, capacity: number, food: number): GameEngine => {
  const state = createTestWorld({ population, maxPopulation: capacity, resources: { food } });
  state.species['human']!.startingCount = 1;
  state.species['elf']!.startingCount = 1;

  return new GameEngine(state);
};

describe('Clone Life', () => {
  it('costs one step per full group of people, never less than one', () => {
    expect.assertions(4);
    const group = CLONE_POPULATION_PER_COST_STEP;
    expect(getCloneFoodCost(1)).toBe(CLONE_FOOD_COST_STEP);
    expect(getCloneFoodCost(group)).toBe(CLONE_FOOD_COST_STEP);
    expect(getCloneFoodCost(group * 2 - 1)).toBe(CLONE_FOOD_COST_STEP);
    expect(getCloneFoodCost(group * 10)).toBe(CLONE_FOOD_COST_STEP * 10);
  });

  it('spends the food and adds one of the picked species to the default job', () => {
    expect.assertions(7);
    const engine = makeEngine(CLONE_POPULATION_PER_COST_STEP, 100, 400);
    const cost = engine.getCloneCost();
    const birthless = engine.getState().birthlessRolls;
    const defaultJob = engine.getState().jobs[engine.getState().defaultJob]!;

    expect(engine.cloneLife('elf')).toBe(true);
    expect(engine.getPopulation()).toBe(CLONE_POPULATION_PER_COST_STEP + 1);
    expect(engine.getState().species['elf']!.count).toBe(1);
    expect(defaultJob.species['elf']).toBe(1);
    expect(engine.getState().resources.food).toBe(400 - cost);
    expect(engine.getState().peakPopulation).toBe(CLONE_POPULATION_PER_COST_STEP + 1);
    expect(engine.getState().birthlessRolls).toBe(birthless);
  });

  it('refuses a species the loop did not start with', () => {
    expect.assertions(3);
    const engine = makeEngine(5, 100, 400);

    expect(engine.cloneLife('gnome')).toBe(false);
    expect(engine.getPopulation()).toBe(5);
    expect(engine.getState().resources.food).toBe(400);
  });

  it('refuses without room or the full cost, spending nothing', () => {
    expect.assertions(4);
    const full = makeEngine(5, 5, 400);
    expect(full.cloneLife('human')).toBe(false);
    expect(full.getState().resources.food).toBe(400);

    const short = makeEngine(5, 100, CLONE_FOOD_COST_STEP - 1);
    expect(short.cloneLife('human')).toBe(false);
    expect(short.getState().resources.food).toBe(CLONE_FOOD_COST_STEP - 1);
  });
});
