import { SKILLS } from './skills.js';
import { STORIES } from './story.js';
import type { SkillId } from './skills.js';
import type { CappedResource, ResourceCategory } from './resources.js';

/**
 * Challenges: a loop with a goal that rewards a permanent bonus. Starting one
 * is a time travel with the standard challenge reset; it stays active across
 * loops until its goal is met or the player cancels it. See
 * `game_design/challenges.md`.
 */

/** The skill that unlocks the Time Travel view's Challenge tab. */
export const CHALLENGE_SKILL_ID: string = SKILLS.quest_for_power.id;

/**
 * What finishing a challenge takes. `acquireResearch` counts the research
 * produced in one loop (overflow past the storage cap included); its target is
 * `amount` times `scalePerCompletion` for each completion so far.
 */
export type ChallengeGoal =
  | { type: 'launchRocket' }
  | { type: 'acquireResearch'; amount: number; scalePerCompletion: number };

/**
 * A challenge's type, which groups the challenge list. A `reset` challenge
 * starts under the standard challenge reset; an `infinite` one has no
 * completion limit and carries World Influence history, aether crystals,
 * equipment and Blessings as a normal loop does.
 */
export type ChallengeTabId = 'reset' | 'infinite';

export const CHALLENGE_TABS: readonly { id: ChallengeTabId; label: string; description: string }[] = [
  { id: 'reset', label: 'Reset', description: 'You challenge yourself to starting all over again, with your powers and skills but no accrued influence and other lab assets. With this, you learn better how to harness your powers and empower your people.' },
  { id: 'infinite', label: 'Infinite', description: 'You challenge yourself to reach greater and higher heights. With this, you learn how to reach further and higher.' },
];

/**
 * A permanent bonus: each completion adds `perCompletion` to it. It is a
 * production bonus on resources of `category` or on the output of one `job`,
 * a storage cap bonus on `storageResource`, or (`startingLives`) extra lives for a new loop: each one
 * is a place in the City Center, a life in the next village and one more life
 * any known species may take. Completions count toward it only up to `limit`
 * (`Infinity` for none), and reaching `limit` multiplies the whole bonus by
 * `atLimitCompletedBoost`. A challenge can be completed past its limit; only
 * this reward stops growing.
 */
export type ChallengeReward = {
  perCompletion: number;
  limit: number;
  atLimitCompletedBoost: number;
} & (
  | { category: ResourceCategory; job?: undefined; storageResource?: undefined; startingLives?: undefined }
  | { job: string; category?: undefined; storageResource?: undefined; startingLives?: undefined }
  | { storageResource: CappedResource; category?: undefined; job?: undefined; startingLives?: undefined }
  | { startingLives: true; category?: undefined; job?: undefined; storageResource?: undefined }
);

/** What the capstone's production boosts can name: a resource category, or research. */
export type ChallengeBoostKey = ResourceCategory | 'research';

/** What reaching the reward's `limit` grants on top of the reward. */
export interface ChallengeCapstone {
  /** Faith Power banked once, on the completion that reaches the limit. */
  faithPower?: number;
  /** A skill gained on the completion that reaches the limit. */
  grantsSkill?: SkillId;
  /** Production bonuses (0.1 is 10%) held from the limit on. */
  productionBoosts?: Partial<Record<ChallengeBoostKey, number>>;
  /**
   * Added at each time travel, from the limit on, to every stat that can roll,
   * for each species the loop started with.
   */
  statRollBonus?: number;
}

/** One condition on a challenge being offered: `challenge` completed at least `challengeCount` times. */
export interface ChallengeUnlockRequirement {
  challenge: string;
  challengeCount: number;
}

/** The rules a challenge plays under. */
export interface ChallengeRules {
  /**
   * Whether a normal Loop (time travel) is allowed while the challenge is
   * active. When false, time travelling cancels the challenge.
   */
  newLoopAllowed: boolean;
  /**
   * The most people the world can hold while the challenge is active, by the
   * completions so far. The last entry holds for every later run.
   */
  populationCaps?: readonly number[];
  /** Nobody is born on their own while the challenge is active. */
  noBirths?: boolean;
}

export interface ChallengeDef {
  id: string;
  name: string;
  /** Abbreviation shown in the Resources header while the challenge is active. */
  shortName: string;
  description: string;
  tab: ChallengeTabId;
  goal: ChallengeGoal;
  rules: ChallengeRules;
  reward: ChallengeReward;
  capstone?: ChallengeCapstone;
  /**
   * The hidden skill the first completion grants, for content to require. A
   * world that holds a completion without it gains it on load.
   */
  completionSkill: SkillId;
  /** Faith Power banked on every completion, past the reward's limit too. */
  faithPowerPerCompletion?: number;
  /**
   * Story beats (`STORIES` ids) keyed by completion number: the beat under `n`
   * fires when the `n`th completion happens.
   */
  completionStories?: Readonly<Record<number, string>>;
  /** Every requirement must hold for the challenge to be offered; none means always offered. */
  unlockRequirements?: readonly ChallengeUnlockRequirement[];
}

export const CHALLENGES: readonly ChallengeDef[] = [
  {
    id: 'basic_restart',
    completionSkill: SKILLS.basic_restart_completed.id,
    name: 'Basic Restart Challenge',
    shortName: 'BRC',
    description: 'You must prove your people\'s faith is well founded. Start again with nothing carried over but what you have learned: no influence from earlier loops, no aether crystals, no equipment. No other rules change.',
    tab: 'reset',
    goal: { type: 'launchRocket' },
    rules: { newLoopAllowed: true },
    reward: { category: 'manufactured', perCompletion: 0.02, limit: 10, atLimitCompletedBoost: 2 },
    faithPowerPerCompletion: 5,
    completionStories: { 1: STORIES.basicRestart1.id },
  },
  {
    id: 'restricted_population',
    completionSkill: SKILLS.restricted_population_completed.id,
    name: 'Restricted Population Challenge',
    shortName: 'RPC',
    description: 'Chase efficiency; do more with fewer. Challenge yourself with a limit on how many people your world can hold. Each completion tightens the limit, and gives your next loops one more life.',
    tab: 'reset',
    goal: { type: 'launchRocket' },
    rules: { newLoopAllowed: true, populationCaps: [150, 125, 100, 75, 50, 40, 30, 20, 10, 5] },
    unlockRequirements: [{ challenge: 'basic_restart', challengeCount: 1 }],
    reward: { startingLives: true, perCompletion: 1, limit: 10, atLimitCompletedBoost: 1 },
    faithPowerPerCompletion: 10,
    capstone: {
      grantsSkill: SKILLS.mastery_of_restraint.id,
      faithPower: 25,
      productionBoosts: { rawMaterial: 0.1, manufactured: 0.1, aetherManufactured: 0.05, research: 0.15 },
    },
  },
  {
    id: 'cloned_population',
    completionSkill: SKILLS.cloned_population_completed.id,
    name: 'Cloned Population Challenge',
    shortName: 'CPC',
    description: 'Life will... not find a way, actually, if you will it not to. Challenge yourself by restricting natural population births, exclusively using your surplus food production and cloning vats to populate your village. You believe this will aid you in studying the epigenetic factors affecting your people in this universe, accelerating their genetic attribute improvement.',
    tab: 'reset',
    goal: { type: 'launchRocket' },
    rules: { newLoopAllowed: true, noBirths: true },
    unlockRequirements: [{ challenge: 'basic_restart', challengeCount: 1 }],
    reward: { job: 'farmer', perCompletion: 0.02, limit: 5, atLimitCompletedBoost: 1 },
    faithPowerPerCompletion: 10,
    capstone: { statRollBonus: 1 },
  },
  {
    id: 'research_surge',
    completionSkill: SKILLS.research_surge_completed.id,
    name: 'Research Surge Challenge',
    shortName: 'RSC',
    description: 'Learn all that you can in a single loop. Your influence history, aether crystals, equipment and Blessings all carry over as in any regular loop. Each completion raises the research target.',
    tab: 'infinite',
    goal: { type: 'acquireResearch', amount: 50_000_000, scalePerCompletion: 5 },
    rules: { newLoopAllowed: false },
    unlockRequirements: [{ challenge: 'basic_restart', challengeCount: 1 }],
    reward: { storageResource: 'research', perCompletion: 0.1, limit: Infinity, atLimitCompletedBoost: 1 },
    faithPowerPerCompletion: 2,
    completionStories: { 3: STORIES.researchSurge3.id },
  },
];

export const getChallenge = (id: string): ChallengeDef | undefined =>
  CHALLENGES.find((challenge) => challenge.id === id);
