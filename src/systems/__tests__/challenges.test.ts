import { describe, expect, it } from 'vitest';
import GameEngine, { REBIRTH_SPRING_DAY_TIME } from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { CHALLENGES, CHALLENGE_SKILL_ID, getChallenge } from '../../data/challenges.js';
import type { ChallengeDef } from '../../data/challenges.js';
import { MONUMENT_STEPS } from '../../data/monuments.js';
import { JOBS } from '../../data/jobs.js';
import { AETHER_MANUFACTURED_RESOURCES, RESOURCES } from '../../data/resources.js';
import type { ResourceEnum } from '../../data/resources.js';
import { ROCKET } from '../../data/rocket.js';
import { STORIES } from '../../data/story.js';
import { getSkill } from '../../data/skills.js';
import { deserializePayload, serializeState } from '../saveSystem.js';
import { getChallengeMultiplierState, getChallengeResearchTargetState, getStoryChallengeLabel, isChallengeUnlockedState } from '../challenges.js';
import type { WorldState } from '../../types/worldState.js';

const CHALLENGE = getChallenge('basic_restart')!;
const INFINITE = CHALLENGES.find((challenge) => challenge.tab === 'infinite')!;
const researchGoal = (INFINITE.goal as Extract<ChallengeDef['goal'], { type: 'acquireResearch' }>);

/** A world past the time travel gate with the rocket built and fuelled. */
const launchReadyWorld = (overrides: Parameters<typeof createTestWorld>[0] = {}): WorldState => {
  const world = createTestWorld({
    researchedTechs: ['astronomy', ...ROCKET.requiresTechs],
    buildings: ['observatory'],
    monuments: { temple_of_the_grand_forge: 1 },
    friendlyVillages: 1,
    gameTime: REBIRTH_SPRING_DAY_TIME,
    ...overrides,
  });

  for (const stage of ROCKET.stages) {
    world.rocket.stages[stage.id] = { progress: MONUMENT_STEPS };
  }

  for (const [key, amount] of Object.entries(ROCKET.launchCost)) {
    world.resources[key as ResourceEnum] = amount * 2;
    world.cityCenter.storage[key as keyof typeof world.cityCenter.storage] = 1e9;
  }

  return world;
};

/** Meet the infinite challenge's unlock requirements. */
const unlockInfinite = (engine: GameEngine): void => {
  for (const req of INFINITE.unlockRequirements ?? []) {
    engine.getState().prestige.challengeCompletions[req.challenge] = req.challengeCount;
  }
};

const withSkill = (): GameEngine => {
  const engine = new GameEngine(launchReadyWorld());
  engine.getState().prestige.skills.push(CHALLENGE_SKILL_ID);

  return engine;
};

describe('challenges', () => {
  it('launching the rocket grants Quest for Power', () => {
    expect.assertions(3);

    const engine = new GameEngine(launchReadyWorld());

    expect(engine.hasSkill(ROCKET.launchSkillId)).toBe(false);
    expect(engine.launchRocket()).toBe(true);
    expect(engine.hasSkill(ROCKET.launchSkillId)).toBe(true);
  });

  it('refuses a challenge loop without the skill, and starts one with it', () => {
    expect.assertions(4);

    const bare = new GameEngine(launchReadyWorld());
    bare.beginRebirth();
    expect(bare.canStartChallenge(CHALLENGE.id)).toBe(false);
    expect(bare.confirmRebirth(CHALLENGE.id)).toBe(false);

    const engine = withSkill();
    engine.beginRebirth();
    expect(engine.confirmRebirth(CHALLENGE.id)).toBe(true);
    expect(engine.getState().prestige.activeChallenge).toBe(CHALLENGE.id);
  });

  it('applies the standard reset but keeps skills, Faith Power and buys', () => {
    expect.assertions(8);

    const engine = withSkill();
    const state = engine.getState();
    state.resources.aether_crystals = 50;
    state.equipment = { aether_siphon: 1 };
    state.prestige.influenceHistory = { production_influence: [100] };
    state.prestige.purchases = { yield: 2 };
    engine.beginRebirth();
    const faithPower = engine.getState().prestige.faithPower;
    engine.setAetherFloor(1);
    engine.confirmRebirth(CHALLENGE.id);

    const next = engine.getState();
    expect(next.resources.aether_crystals).toBe(0);
    expect(next.aetherFloor).toBe(0);
    expect(next.equipment).toEqual({});
    expect(next.prestige.influenceHistory['production_influence'] ?? []).toEqual([]);
    expect(next.prestige.skills).toContain(CHALLENGE_SKILL_ID);
    expect(next.prestige.faithPower).toBe(faithPower);
    expect(next.prestige.purchases['yield']).toBe(2);
    expect(next.prestige.rebirthCount).toBe(1);
  });

  it('keeps the challenge through a normal loop and hides starting another', () => {
    expect.assertions(3);

    const engine = withSkill();
    engine.getState().prestige.activeChallenge = CHALLENGE.id;

    engine.beginRebirth();
    expect(engine.confirmRebirth()).toBe(true);
    expect(engine.getState().prestige.activeChallenge).toBe(CHALLENGE.id);
    expect(engine.canStartChallenge(CHALLENGE.id)).toBe(false);
  });

  it('completes on launch: counts it and clears the challenge', () => {
    expect.assertions(3);

    const engine = withSkill();
    engine.getState().prestige.activeChallenge = CHALLENGE.id;

    expect(engine.launchRocket()).toBe(true);
    expect(engine.getChallengeCompletions(CHALLENGE.id)).toBe(1);
    expect(engine.getState().prestige.activeChallenge).toBeNull();
  });

  it('logs the first-completion beat after the launch beat', () => {
    expect.assertions(1);

    const engine = withSkill();
    engine.getState().prestige.activeChallenge = CHALLENGE.id;
    engine.launchRocket();

    // The log is newest first.
    expect(engine.getState().storyLog.slice(0, 2).map((entry) => entry.id))
      .toEqual([STORIES.basicRestart1.id, ROCKET.launchStoryTriggerId]);
  });

  it('logs no first-completion beat for a world already past that count', () => {
    expect.assertions(2);

    const engine = withSkill();
    engine.getState().prestige.activeChallenge = CHALLENGE.id;
    engine.getState().prestige.challengeCompletions[CHALLENGE.id] = 1;
    engine.launchRocket();

    expect(engine.getChallengeCompletions(CHALLENGE.id)).toBe(2);
    expect(engine.hasStoryEntry(STORIES.basicRestart1.id)).toBe(false);
  });

  it('records the challenge in progress in the loop entry stats', () => {
    expect.assertions(3);

    const engine = withSkill();
    engine.getState().prestige.activeChallenge = CHALLENGE.id;
    engine.beginRebirth();

    const stats = engine.getState().storyLog.find((entry) => entry.type === 'rebirth')!.stats!;
    expect(stats.challenge).toBe(CHALLENGE.id);
    expect(stats.challengesCompleted).toBeUndefined();
    expect(getStoryChallengeLabel(stats)).toBe(CHALLENGE.shortName);
  });

  it('records a challenge completed during the run in the loop entry stats', () => {
    expect.assertions(3);

    const engine = withSkill();
    engine.getState().prestige.activeChallenge = CHALLENGE.id;
    engine.launchRocket();
    engine.beginRebirth();

    const stats = engine.getState().storyLog.find((entry) => entry.type === 'rebirth')!.stats!;
    expect(stats.challengesCompleted).toEqual([CHALLENGE.id]);
    expect(stats.challenge).toBeUndefined();
    expect(getStoryChallengeLabel(stats)).toBe(`${CHALLENGE.shortName} Completed`);
  });

  it('reads the multiplier from the def and doubles the bonus at the limit', () => {
    expect.assertions(4);

    const world = launchReadyWorld();
    const { category, perCompletion, limit, atLimitCompletedBoost } = CHALLENGE.reward;

    world.prestige.challengeCompletions[CHALLENGE.id] = 3;
    expect(getChallengeMultiplierState(world, category)).toBeCloseTo(1 + 3 * perCompletion);

    world.prestige.challengeCompletions[CHALLENGE.id] = limit;
    expect(getChallengeMultiplierState(world, category)).toBeCloseTo(1 + limit * perCompletion * atLimitCompletedBoost);

    world.prestige.challengeCompletions[CHALLENGE.id] = limit + 5;
    expect(getChallengeMultiplierState(world, category)).toBeCloseTo(1 + limit * perCompletion * atLimitCompletedBoost);

    expect(getChallengeMultiplierState(world, 'rawMaterial')).toBe(1);
  });

  it('banks flat Faith Power on each completion and keeps counting past the reward limit', () => {
    expect.assertions(4);

    const engine = withSkill();
    const { prestige } = engine.getState();
    const fp = CHALLENGE.faithPowerPerCompletion!;
    prestige.challengeCompletions[CHALLENGE.id] = CHALLENGE.reward.limit;
    prestige.activeChallenge = CHALLENGE.id;
    const before = prestige.faithPower;
    const earnedBefore = prestige.faithPowerEarned ?? 0;

    expect(engine.launchRocket()).toBe(true);
    expect(engine.getChallengeCompletions(CHALLENGE.id)).toBe(CHALLENGE.reward.limit + 1);
    expect(prestige.faithPower).toBeGreaterThanOrEqual(before + fp);
    expect(prestige.faithPowerEarned).toBeGreaterThanOrEqual(earnedBefore + fp);
  });

  it('multiplies the research cap per completion, on top of the Faith buys', () => {
    expect.assertions(3);

    const { storageResource, perCompletion } = INFINITE.reward;
    const world = launchReadyWorld();
    const base = new GameEngine(world).getMaxStorage(storageResource!);

    world.prestige.challengeCompletions[INFINITE.id] = 3;
    const engine = new GameEngine(world);
    expect(engine.getMaxStorage(storageResource!)).toBeCloseTo(base * (1 + 3 * perCompletion));

    world.prestige.purchases['foundation_research_cap'] = 1;
    const withFaith = new GameEngine(world).getMaxStorage(storageResource!);
    world.prestige.challengeCompletions[INFINITE.id] = 0;
    const faithOnly = new GameEngine(world).getMaxStorage(storageResource!);
    expect(withFaith).toBeCloseTo(faithOnly * (1 + 3 * perCompletion));

    const entries = new GameEngine({ ...world, prestige: { ...world.prestige, challengeCompletions: { [INFINITE.id]: 3 } } })
      .getStorageBreakdown(storageResource!);
    expect(entries.reduce((sum, entry) => sum + entry.value, 0)).toBeCloseTo(withFaith);
  });

  it('can start a challenge again past its reward limit', () => {
    expect.assertions(1);

    const engine = withSkill();
    engine.getState().prestige.challengeCompletions[CHALLENGE.id] = CHALLENGE.reward.limit;

    expect(engine.canStartChallenge(CHALLENGE.id)).toBe(true);
  });

  it('offers a challenge only once its unlock requirements hold', () => {
    expect.assertions(4);

    const req = INFINITE.unlockRequirements![0]!;
    const engine = withSkill();

    expect(engine.canStartChallenge(INFINITE.id)).toBe(false);

    engine.getState().prestige.challengeCompletions[req.challenge] = req.challengeCount - 1;
    expect(engine.canStartChallenge(INFINITE.id)).toBe(false);

    engine.getState().prestige.challengeCompletions[req.challenge] = req.challengeCount;
    expect(engine.canStartChallenge(INFINITE.id)).toBe(true);
    engine.beginRebirth();
    expect(engine.confirmRebirth(INFINITE.id)).toBe(true);
  });

  it('keeps a locked challenge offered once it is active or has been completed', () => {
    expect.assertions(2);

    const active = withSkill();
    active.getState().prestige.activeChallenge = INFINITE.id;
    expect(isChallengeUnlockedState(active.getState(), INFINITE)).toBe(true);

    const done = withSkill();
    done.getState().prestige.challengeCompletions[INFINITE.id] = 1;
    expect(isChallengeUnlockedState(done.getState(), INFINITE)).toBe(true);
  });

  it('cancelling clears the challenge with no completion and no world reset', () => {
    expect.assertions(4);

    const engine = withSkill();
    engine.getState().prestige.activeChallenge = CHALLENGE.id;
    const time = engine.getState().gameTime;

    expect(engine.cancelChallenge()).toBe(true);
    expect(engine.getState().prestige.activeChallenge).toBeNull();
    expect(engine.getChallengeCompletions(CHALLENGE.id)).toBe(0);
    expect(engine.getState().gameTime).toBe(time);
  });

  it('boosts a manufactured job\'s output but not the infuser outputs', () => {
    expect.assertions(4);

    const manufacturedJob = Object.values(JOBS).find((job) =>
      Object.keys(job.production).some((key) => RESOURCES[key as ResourceEnum]?.category === CHALLENGE.reward.category!));
    const resource = Object.keys(manufacturedJob!.production)
      .find((key) => RESOURCES[key as ResourceEnum]?.category === CHALLENGE.reward.category!) as ResourceEnum;
    const make = (): GameEngine => new GameEngine(createTestWorld({
      workers: { [manufacturedJob!.id]: 1 },
      resources: { stone: 1e6, clay: 1e6, wood: 1e6, food: 1e6, copper: 1e6, tin: 1e6 },
    }));

    const base = make();
    const boosted = make();
    boosted.getState().prestige.challengeCompletions[CHALLENGE.id] = 2;
    const mult = boosted.getChallengeMultiplier(CHALLENGE.reward.category!);

    expect(mult).toBeGreaterThan(1);
    expect(boosted.getResourceRates()[resource]).toBeGreaterThan(base.getResourceRates()[resource]);
    expect(boosted.getJobProductionBoosts(manufacturedJob!.id, resource).challenge).toBeCloseTo(mult);

    const [infused] = AETHER_MANUFACTURED_RESOURCES;
    expect(boosted.getJobProductionBoosts('infuser', infused!).challenge).toBe(1);
  });

  it('round-trips the challenge fields through a save', () => {
    expect.assertions(2);

    const world = launchReadyWorld();
    world.prestige.activeChallenge = CHALLENGE.id;
    world.prestige.challengeCompletions = { [CHALLENGE.id]: 4 };
    const loaded = deserializePayload(JSON.parse(JSON.stringify(serializeState(world))));

    expect(loaded.prestige.activeChallenge).toBe(CHALLENGE.id);
    expect(loaded.prestige.challengeCompletions[CHALLENGE.id]).toBe(4);
  });

  it('keeps every challenge def on a known tab with a known id', () => {
    expect.assertions(CHALLENGES.length);

    for (const challenge of CHALLENGES) {
      expect(getChallenge(challenge.id)).toBe(challenge);
    }
  });

  describe('infinite challenge', () => {
    it('a normal loop cancels a challenge that forbids loops, and the loop entry still records it', () => {
      expect.assertions(4);

      const engine = withSkill();
      engine.getState().prestige.activeChallenge = INFINITE.id;
      expect(engine.activeChallengeBlocksLoop()).toBe(INFINITE.rules.newLoopAllowed === false);

      engine.beginRebirth();
      expect(engine.confirmRebirth()).toBe(true);
      expect(engine.getState().prestige.activeChallenge).toBeNull();
      expect(engine.getState().storyLog.find((entry) => entry.type === 'rebirth')!.stats!.challenge).toBe(INFINITE.id);
    });

    it('a loop after the goal is met cancels nothing and keeps the completion', () => {
      expect.assertions(3);

      const engine = withSkill();
      const world = engine.getState();
      world.prestige.activeChallenge = INFINITE.id;
      world.researchAcquired = researchGoal.amount;
      engine.loadState(world);
      engine.runTicks(1);

      expect(engine.getChallengeCompletions(INFINITE.id)).toBe(1);
      expect(engine.activeChallengeBlocksLoop()).toBe(false);

      engine.beginRebirth();
      engine.confirmRebirth();
      expect(engine.getChallengeCompletions(INFINITE.id)).toBe(1);
    });

    it('reports progress as the number the completion check reads', () => {
      expect.assertions(2);

      const engine = withSkill();
      const world = engine.getState();
      world.researchAcquired = 123;
      engine.loadState(world);

      expect(engine.getChallengeProgress(INFINITE.id)?.current).toBe(123);
      expect(engine.getChallengeProgress(INFINITE.id)?.target).toBe(getChallengeResearchTargetState(engine.getState(), INFINITE));
    });

    it('keeps influence history, crystals, equipment and the floor through its start', () => {
      expect.assertions(4);

      const engine = withSkill();
      unlockInfinite(engine);
      const state = engine.getState();
      state.resources.aether_crystals = 50;
      state.equipment = { aether_siphon: 1 };
      state.prestige.influenceHistory = { production_influence: [100] };
      engine.beginRebirth();
      engine.setAetherFloor(1);
      const floorCost = engine.getState().pendingRebirth!.aetherFloor;
      expect(engine.confirmRebirth(INFINITE.id)).toBe(true);

      const next = engine.getState();
      expect(next.prestige.activeChallenge).toBe(INFINITE.id);
      expect(next.prestige.influenceHistory['production_influence']?.length).toBeGreaterThan(0);
      expect(next.aetherFloor).toBe(floorCost);
    });

    it('completes when the loop has acquired the target and raises the next target', () => {
      expect.assertions(5);

      const world = launchReadyWorld();
      world.prestige.skills.push(CHALLENGE_SKILL_ID);
      world.prestige.activeChallenge = INFINITE.id;
      const first = getChallengeResearchTargetState(world, INFINITE)!;
      expect(first).toBe(researchGoal.amount);

      world.researchAcquired = first;
      const engine = new GameEngine(world);
      engine.runTicks(1);

      expect(engine.getChallengeCompletions(INFINITE.id)).toBe(1);
      expect(engine.getState().prestige.activeChallenge).toBeNull();
      expect(getChallengeResearchTargetState(engine.getState(), INFINITE)).toBe(first * researchGoal.scalePerCompletion);
      expect(engine.canStartChallenge(INFINITE.id)).toBe(true);
    });

    it.each([
      [1, false],
      [2, true],
      [3, false],
    ])('after %i earlier research surges, the third-completion beat fires: %s', (earlier, fires) => {
      expect.assertions(2);

      const engine = new GameEngine(launchReadyWorld());
      const state = engine.getState();
      const surge = getChallenge('research_surge')!;
      state.prestige.activeChallenge = surge.id;
      state.prestige.challengeCompletions[surge.id] = earlier;
      state.researchAcquired = getChallengeResearchTargetState(state, surge)!;
      engine.loadState(state);
      engine.runTicks(1);

      expect(engine.getChallengeCompletions(surge.id)).toBe(earlier + 1);
      expect(engine.hasStoryEntry(STORIES.researchSurge3.id)).toBe(fires);
    });

    it('counts research produced in a tick and clears the count on a new world', () => {
      expect.assertions(3);

      const engine = withSkill();
      unlockInfinite(engine);
      engine.runTicks(5);
      expect(engine.getState().researchAcquired).toBeGreaterThan(0);

      engine.beginRebirth();
      engine.confirmRebirth(INFINITE.id);
      expect(engine.getState().researchAcquired).toBe(0);
      expect(engine.getState().prestige.activeChallenge).toBe(INFINITE.id);
    });

    it('round-trips the research count through a save', () => {
      expect.assertions(1);

      const world = launchReadyWorld();
      world.researchAcquired = 1234;
      const loaded = deserializePayload(JSON.parse(JSON.stringify(serializeState(world))));

      expect(loaded.researchAcquired).toBe(1234);
    });
  });
});

describe('challenge completion skills', () => {
  it('each is a hidden skill of its own', () => {
    const skills = CHALLENGES.map((challenge) => challenge.completionSkill);
    expect.assertions(1 + skills.length);

    expect(new Set(skills).size).toBe(CHALLENGES.length);
    for (const skill of skills) {expect(getSkill(skill)?.hidden).toBe(true);}
  });

  it('is granted by the first completion, once, without a story entry', () => {
    expect.assertions(6);
    const engine = new GameEngine(launchReadyWorld());
    const holds = (): number =>
      engine.getState().prestige.skills.filter((id) => id === CHALLENGE.completionSkill).length;
    const complete = (): void => {
      const state = engine.getState();
      state.prestige.activeChallenge = CHALLENGE.id;
      state.rocket.launched = false;
      for (const [key, amount] of Object.entries(ROCKET.launchCost)) {
        state.resources[key as ResourceEnum] = amount * 2;
      }
      engine.launchRocket();
    };

    expect(holds()).toBe(0);
    complete();
    expect(holds()).toBe(1);
    expect(engine.getChallengeCompletions(CHALLENGE.id)).toBe(1);
    complete();
    expect(engine.getChallengeCompletions(CHALLENGE.id)).toBe(2);
    expect(holds()).toBe(1);
    expect(engine.getState().storyLog.some((entry) => entry.id.endsWith(CHALLENGE.completionSkill))).toBe(false);
  });

  it('is given on load to a save that completed the challenge without it', () => {
    expect.assertions(4);
    const old = createTestWorld();
    old.prestige.challengeCompletions[CHALLENGE.id] = 2;
    const loaded = (): WorldState => deserializePayload(serializeState(old));
    const built = new GameEngine(loaded());
    const imported = new GameEngine(createTestWorld());
    imported.loadState(loaded());

    for (const engine of [built, imported]) {
      expect(engine.hasSkill(CHALLENGE.completionSkill)).toBe(true);
      expect(engine.hasSkill(getChallenge('research_surge')!.completionSkill)).toBe(false);
    }
  });
});
