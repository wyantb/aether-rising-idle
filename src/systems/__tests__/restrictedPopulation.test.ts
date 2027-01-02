import { describe, expect, it } from 'vitest';
import GameEngine, { REBIRTH_LIVES, REBIRTH_SPRING_DAY_TIME } from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { getChallenge } from '../../data/challenges.js';
import { getBuildingType } from '../../data/buildings.js';
import { MONUMENT_STEPS } from '../../data/monuments.js';
import { ROCKET } from '../../data/rocket.js';
import { TECHNOLOGIES } from '../../data/technologies.js';
import type { ResourceEnum } from '../../data/resources.js';
import { deserializePayload, serializeState } from '../saveSystem.js';

const CHALLENGE = getChallenge('restricted_population')!;
const CAPS = CHALLENGE.rules.populationCaps!;
const LIMIT = CHALLENGE.reward.limit;
const PER = CHALLENGE.reward.perCompletion;
const CAPSTONE = CHALLENGE.capstone!;

/** A world ready to time travel and to launch, with `completions` of the challenge done. */
const world = (completions: number, overrides: Parameters<typeof createTestWorld>[0] = {}): GameEngine => {
  const state = createTestWorld({
    researchedTechs: ['astronomy', ...ROCKET.requiresTechs],
    buildings: ['observatory'],
    monuments: { temple_of_the_grand_forge: 1 },
    friendlyVillages: 1,
    gameTime: REBIRTH_SPRING_DAY_TIME,
    skills: ['quest_for_power'],
    ...overrides,
  });
  state.prestige.challengeCompletions[CHALLENGE.id] = completions;
  for (const stage of ROCKET.stages) {
    state.rocket.stages[stage.id] = { progress: MONUMENT_STEPS };
  }
  for (const [key, amount] of Object.entries(ROCKET.launchCost)) {
    state.resources[key as ResourceEnum] = amount * 2;
    state.cityCenter.storage[key as keyof typeof state.cityCenter.storage] = 1e9;
  }

  return new GameEngine(state);
};

const total = (lives: Record<string, number>): number => Object.values(lives).reduce((sum, n) => sum + n, 0);

describe('restricted population challenge', () => {
  it('caps housing by completions while active, holding the last cap', () => {
    expect.assertions(CAPS.length + 2);

    for (let done = 0; done <= CAPS.length; done++) {
      const engine = world(done, { buildings: Array<string>(100).fill('insula') });
      engine.getState().prestige.activeChallenge = CHALLENGE.id;

      expect(engine.getPopulationCapacity()).toBe(CAPS[Math.min(done, CAPS.length - 1)]);
    }
    expect(world(0, { buildings: Array<string>(100).fill('insula') }).getPopulationCapacity())
      .toBeGreaterThan(CAPS[0]!);
  });

  it('adds City Center housing, lives and species lives per completion', () => {
    expect.assertions(4);

    const base = world(0).getPopulationCapacity();
    const engine = world(2);
    Object.assign(engine.getState().rebirthPool, { human: REBIRTH_LIVES, elf: 1, gnome: 0 });

    expect(engine.getPopulationCapacity()).toBe(base + 2 * PER);
    expect(engine.getStartingLives()).toBe(REBIRTH_LIVES + 2 * PER);
    expect(engine.getRebirthPool()).toEqual({ human: REBIRTH_LIVES + 2 * PER, elf: 1 + 2 * PER, gnome: 0 });
    expect(world(LIMIT + 3).getStartingLives()).toBe(REBIRTH_LIVES + LIMIT * PER);
  });

  it('never starts a loop with more lives than the run allows', () => {
    expect.assertions(5);

    const done = CAPS.length - 1;
    const cap = CAPS[done]!;
    const engine = world(done);
    engine.beginRebirth();

    engine.setComposition({ human: cap + 1 });
    expect(engine.getStartingLives(CHALLENGE.id)).toBe(cap);
    expect(engine.confirmRebirth(CHALLENGE.id)).toBe(false);
    engine.setComposition({ human: cap });
    expect(engine.confirmRebirth(CHALLENGE.id)).toBe(true);
    expect(engine.getPopulation()).toBe(cap);

    // A normal loop taken during the challenge holds to the same cap.
    engine.getState().gameTime = REBIRTH_SPRING_DAY_TIME;
    expect(engine.getStartingLives()).toBe(cap);
  });

  it('pre-fills a normal loop during the challenge within the cap', () => {
    expect.assertions(1);

    const done = CAPS.length - 1;
    const engine = world(done);
    engine.getState().prestige.activeChallenge = CHALLENGE.id;
    engine.getState().prestige.lastComposition = { human: REBIRTH_LIVES + done * PER };
    engine.beginRebirth();

    expect(total(engine.getState().pendingRebirth!.composition)).toBe(CAPS[done]);
  });

  it('grants the capstone skill and boosts on the completion that reaches the limit', () => {
    expect.assertions(6);

    const before = world(LIMIT - 2);
    before.getState().prestige.activeChallenge = CHALLENGE.id;
    before.launchRocket();
    expect(before.hasSkill(CAPSTONE.grantsSkill!)).toBe(false);

    const engine = world(LIMIT - 1);
    engine.getState().prestige.activeChallenge = CHALLENGE.id;
    const raw = engine.getChallengeMultiplier('rawMaterial');
    engine.launchRocket();

    expect(engine.hasSkill(CAPSTONE.grantsSkill!)).toBe(true);
    expect(engine.getChallengeMultiplier('rawMaterial')).toBeCloseTo(raw * (1 + CAPSTONE.productionBoosts!.rawMaterial!));
    expect(engine.getChallengeMultiplier('manufactured')).toBeCloseTo(1 + CAPSTONE.productionBoosts!.manufactured!);
    expect(engine.getChallengeMultiplier('aetherManufactured')).toBeCloseTo(1 + CAPSTONE.productionBoosts!.aetherManufactured!);
    expect(engine.getResourceBreakdown('research').multipliers)
      .toContainEqual({ label: 'Challenges', value: 1 + CAPSTONE.productionBoosts!.research! });
  });

  it('banks the capstone Faith Power once, on the completion that reaches the limit', () => {
    expect.assertions(6);

    // What a launch banks, against what the same launch banks outside the challenge.
    const banked = (done: number, active: boolean) => {
      const engine = world(done);
      engine.getState().prestige.activeChallenge = active ? CHALLENGE.id : null;
      const { faithPower, faithPowerEarned = 0 } = engine.getState().prestige;
      engine.launchRocket();
      const after = engine.getState().prestige;

      return { spendable: after.faithPower - faithPower, earned: (after.faithPowerEarned ?? 0) - faithPowerEarned };
    };

    const each = CHALLENGE.faithPowerPerCompletion ?? 0;

    for (const [done, expected] of [[LIMIT - 2, each], [LIMIT - 1, each + CAPSTONE.faithPower!], [LIMIT, each]] as const) {
      const plain = banked(done, false);
      const challenged = banked(done, true);

      expect(challenged.spendable - plain.spendable).toBe(expected);
      expect(challenged.earned - plain.earned).toBe(expected);
    }
  });

  it('boosts the research a tick yields', () => {
    expect.assertions(1);

    const gained = (done: number): number => {
      const engine = world(done, { population: 5, researchedTechs: [] });
      engine.getState().resources.research = 0;
      engine.runTicks(1);

      return engine.getState().resources.research;
    };

    expect(gained(LIMIT) / gained(0)).toBeCloseTo(1 + CAPSTONE.productionBoosts!.research!);
  });

  it('adds capstone housing to farms and insulae', () => {
    expect.assertions(2);

    const upgrade = (building: 'farm' | 'insula', tech: string): number =>
      getBuildingType(building)!.housingBonusUpgrades!.find((u) => u.requiresTech === tech)!.housing;
    const buildings = ['farm', 'insula'];
    const plain = world(0, { buildings }).getPopulationCapacity();

    expect(world(0, { buildings, researchedTechs: ['smallholdings'] }).getPopulationCapacity())
      .toBe(plain + upgrade('farm', TECHNOLOGIES.smallholdings.id));
    expect(world(0, { buildings, researchedTechs: ['crowded_insulae'] }).getPopulationCapacity())
      .toBe(plain + upgrade('insula', TECHNOLOGIES.crowded_insulae.id));
  });

  it('keeps the cap through a save and load', () => {
    expect.assertions(2);

    const done = CAPS.length - 1;
    const engine = world(done, { buildings: ['insula', 'insula'] });
    engine.getState().prestige.activeChallenge = CHALLENGE.id;
    const loaded = new GameEngine(deserializePayload(serializeState(engine.getState())));

    expect(loaded.getState().prestige.activeChallenge).toBe(CHALLENGE.id);
    expect(loaded.getPopulationCapacity()).toBe(CAPS[done]);
  });
});
