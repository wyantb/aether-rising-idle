/**
 * The challenge rules that read the world and change nothing: completions,
 * the production reward they earn and the player's standing. The engine owns
 * the writes. See `game_design/challenges.md`.
 */
import { CHALLENGES, CHALLENGE_SKILL_ID, getChallenge } from '../data/challenges.js';
import type { ChallengeBoostKey, ChallengeDef } from '../data/challenges.js';
import { DEFAULT_SPECIES_ID } from '../data/species.js';
import { REBIRTH_LIVES } from './rebirth.js';
import type { CappedResource, ResourceCategory } from '../data/resources.js';
import type { StoryRebirthStats, WorldState } from '../types/worldState.js';

/** How many times a challenge has been completed. */
export function getChallengeCompletionsState(state: WorldState, challengeId: string): number {
  return state.prestige.challengeCompletions?.[challengeId] ?? 0;
}

/**
 * The challenge part of a story entry's date line: the short name of the
 * challenge the loop was played under, marked "Completed" for a loop that
 * completed it. Undefined for a loop outside any challenge.
 */
export function getStoryChallengeLabel(stats: StoryRebirthStats | undefined): string | undefined {
  const completed = stats?.challengesCompleted ?? [];
  const ids = completed.length > 0 ? completed : stats?.challenge ? [stats.challenge] : [];

  if (ids.length === 0) {return undefined;}
  const names = ids.map((id) => getChallenge(id)?.shortName ?? id).join(', ');

  return completed.length > 0 ? `${names} Completed` : names;
}

/**
 * The research a challenge's goal asks for this time round, or undefined for
 * a goal that is not a research target. It grows by the goal's scale for each
 * completion so far.
 */
export function getChallengeResearchTargetState(state: WorldState, challenge: ChallengeDef): number | undefined {
  const { goal } = challenge;

  return goal.type === 'acquireResearch'
    ? goal.amount * goal.scalePerCompletion ** getChallengeCompletionsState(state, challenge.id)
    : undefined;
}

/** Whether a challenge starts under the standard challenge reset. */
export const isResetChallenge = (challenge: ChallengeDef | undefined): boolean => challenge?.tab === 'reset';

/** The challenge the player is in, if any. */
export function getActiveChallengeState(state: WorldState): ChallengeDef | undefined {
  const id = state.prestige.activeChallenge;

  return id ? getChallenge(id) : undefined;
}

/** The challenge whose reward is the Cloning Vats' auto-clone. */
export const AUTO_CLONE_CHALLENGE_ID = 'cloned_population';

/**
 * Whether the Cloning Vats may clone by themselves: during the Cloned
 * Population Challenge, and for good once it has been completed.
 */
export function isAutoCloneUnlockedState(state: WorldState): boolean {
  const skill = getChallenge(AUTO_CLONE_CHALLENGE_ID)?.completionSkill;

  return state.prestige.activeChallenge === AUTO_CLONE_CHALLENGE_ID
    || (skill !== undefined && state.prestige.skills.includes(skill));
}

/** Whether the avatar may start a challenge: it has the skill and is in none. */
export function canStartChallengeLoopState(state: WorldState): boolean {
  return state.prestige.skills.includes(CHALLENGE_SKILL_ID) && !state.prestige.activeChallenge;
}

/**
 * Whether a challenge is offered to the player: its unlock requirements hold,
 * or it is already in progress or has been completed (a world that got there
 * before the requirements existed keeps it).
 */
export function isChallengeUnlockedState(state: WorldState, challenge: ChallengeDef): boolean {
  return (challenge.unlockRequirements ?? []).every(
    (req) => getChallengeCompletionsState(state, req.challenge) >= req.challengeCount,
  )
    || state.prestige.activeChallenge === challenge.id
    || getChallengeCompletionsState(state, challenge.id) > 0;
}

/** Whether a challenge can be started now: the loop rule holds and it is unlocked. */
export function canStartChallengeState(state: WorldState, challengeId: string): boolean {
  const challenge = getChallenge(challengeId);

  return canStartChallengeLoopState(state) && !!challenge && isChallengeUnlockedState(state, challenge);
}

/**
 * The production bonus one challenge has earned (0 for none): its completions
 * (up to the reward's limit) times the reward per completion, multiplied by
 * the reward's at-limit boost once the completions reach the limit.
 */
export function getChallengeBonusState(state: WorldState, challenge: ChallengeDef): number {
  const completions = Math.min(getChallengeCompletionsState(state, challenge.id), challenge.reward.limit);
  const bonus = completions * challenge.reward.perCompletion;

  return completions >= challenge.reward.limit ? bonus * challenge.reward.atLimitCompletedBoost : bonus;
}

/** The multiplier the capstones reached so far give a resource category or research. */
function getCapstoneMultiplierState(state: WorldState, key: ChallengeBoostKey): number {
  let mult = 1;
  for (const challenge of CHALLENGES) {
    if (getChallengeCompletionsState(state, challenge.id) >= challenge.reward.limit) {
      mult *= 1 + (challenge.capstone?.productionBoosts?.[key] ?? 0);
    }
  }

  return mult;
}

/**
 * Each challenge's production multiplier on resources of a category: `1 +
 * bonus` for a challenge rewarding the category, times its capstone's boost
 * once reached. Challenges that give nothing are left out.
 */
export function getChallengeProductionFactorsState(
  state: WorldState,
  category: ResourceCategory | undefined,
): { label: string; factor: number }[] {
  if (!category) {return [];}

  return CHALLENGES.map((challenge) => {
    const reward = challenge.reward.category === category ? 1 + getChallengeBonusState(state, challenge) : 1;
    const capstone = getChallengeCompletionsState(state, challenge.id) >= challenge.reward.limit
      ? 1 + (challenge.capstone?.productionBoosts?.[category] ?? 0)
      : 1;

    return { label: challenge.shortName, factor: reward * capstone };
  }).filter((entry) => entry.factor !== 1);
}

/** The production multiplier the challenges give a category: every challenge's factor, multiplied. */
export function getChallengeMultiplierState(state: WorldState, category: ResourceCategory | undefined): number {
  return getChallengeProductionFactorsState(state, category).reduce((mult, entry) => mult * entry.factor, 1);
}

/** Each challenge's multiplier on the output of one job, leaving out those that give nothing. */
export function getChallengeJobFactorsState(state: WorldState, jobId: string): { label: string; factor: number }[] {
  return CHALLENGES
    .filter((challenge) => challenge.reward.job === jobId)
    .map((challenge) => ({ label: challenge.shortName, factor: 1 + getChallengeBonusState(state, challenge) }))
    .filter((entry) => entry.factor !== 1);
}

/** The multiplier the challenge rewards give one job's output. */
export function getChallengeJobMultiplierState(state: WorldState, jobId: string): number {
  return getChallengeJobFactorsState(state, jobId).reduce((mult, entry) => mult * entry.factor, 1);
}

/** What the capstones reached add to each rolled stat at time travel. */
export function getChallengeStatRollBonusState(state: WorldState): number {
  return CHALLENGES.reduce(
    (sum, challenge) => sum + (getChallengeCompletionsState(state, challenge.id) >= challenge.reward.limit
      ? challenge.capstone?.statRollBonus ?? 0
      : 0),
    0,
  );
}

/** The multiplier the capstones give the tick's whole research yield. */
export const getChallengeResearchMultiplierState = (state: WorldState): number =>
  getCapstoneMultiplierState(state, 'research');

/** The extra starting lives the challenge rewards have earned. */
export function getChallengeLivesBonusState(state: WorldState): number {
  return CHALLENGES.reduce(
    (sum, challenge) => sum + (challenge.reward.startingLives ? getChallengeBonusState(state, challenge) : 0),
    0,
  );
}

/** The population cap a challenge plays under this time round, or undefined for none. */
export function getChallengePopulationCapState(state: WorldState, challenge: ChallengeDef): number | undefined {
  const caps = challenge.rules.populationCaps;

  return caps?.[Math.min(getChallengeCompletionsState(state, challenge.id), caps.length - 1)];
}

/**
 * The lives a new village is made of: the base lives plus the challenge
 * rewards, held to the population cap of the challenge the village will be
 * in (`startingChallengeId`, or else the active one).
 */
export function getStartingLivesState(state: WorldState, startingChallengeId?: string): number {
  const challenge = startingChallengeId ? getChallenge(startingChallengeId) : getActiveChallengeState(state);
  const cap = challenge && getChallengePopulationCapState(state, challenge);

  return Math.min(REBIRTH_LIVES + getChallengeLivesBonusState(state), cap ?? Infinity);
}

/**
 * The lives of each species a new village may take: what the pool holds, plus
 * the challenge rewards for every species in it. The default species is always
 * in it.
 */
export function getRebirthPoolState(state: WorldState): Record<string, number> {
  const bonus = getChallengeLivesBonusState(state);
  const held = { [DEFAULT_SPECIES_ID]: REBIRTH_LIVES, ...state.rebirthPool };

  return Object.fromEntries(
    Object.entries(held).map(([speciesId, lives]) => [speciesId, lives > 0 ? lives + bonus : lives]),
  );
}

/**
 * The storage cap multiplier the challenges' rewards give a resource: each
 * challenge rewarding its cap contributes `1 + bonus`, and they multiply with
 * each other and with the Faith storage buys.
 */
export function getChallengeStorageMultiplierState(state: WorldState, resource: CappedResource): number {
  let mult = 1;
  for (const challenge of CHALLENGES) {
    if (challenge.reward.storageResource === resource) {
      mult *= 1 + getChallengeBonusState(state, challenge);
    }
  }

  return mult;
}

/** How far a challenge's goal has come: the same number the engine checks for completion. */
export interface ChallengeProgress {
  current: number;
  target: number;
}

/** The progress toward a challenge's goal, or undefined for a goal with no running count. */
export function getChallengeProgressState(state: WorldState, challenge: ChallengeDef): ChallengeProgress | undefined {
  const target = getChallengeResearchTargetState(state, challenge);

  return target === undefined ? undefined : { current: state.researchAcquired, target };
}

/** Whether the challenge the player is in forbids a normal Loop (a Loop would cancel it). */
export function activeChallengeBlocksLoopState(state: WorldState): boolean {
  return getActiveChallengeState(state)?.rules.newLoopAllowed === false;
}
