import { createSignal, For, Show } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { CHALLENGES, CHALLENGE_TABS, getChallenge } from '../../data/challenges.js';
import type { ChallengeCapstone, ChallengeDef, ChallengeTabId } from '../../data/challenges.js';
import { isResetChallenge, AUTO_CLONE_CHALLENGE_ID } from '../../systems/challenges.js';
import SpeciesAllocation, { createSpeciesAllocation } from './SpeciesAllocation.js';
import LoopAllocations from './LoopAllocations.js';
import { JOBS } from '../../data/jobs.js';
import { RESOURCES } from '../../data/resources.js';
import type { ResourceCategory } from '../../data/resources.js';
import Dialog from '../ui/Dialog.js';

interface ChallengeStartProps {
  /** Called with the chosen challenge's id when its start is confirmed in the dialog. */
  onStartChallenge: (challengeId: string) => void;
}

/** What a challenge's production reward is called on screen. */
const REWARD_CATEGORY_LABELS: Record<ResourceCategory, string> = {
  rawMaterial: 'raw material',
  manufactured: 'manufactured goods',
  aetherManufactured: 'aether goods',
  metaphysical: 'metaphysical resource',
  influence: 'influence',
};

/** "+10% raw material production, ..." for a capstone's boosts. */
const boostsText = (boosts: ChallengeCapstone['productionBoosts']): string => Object.entries(boosts ?? {})
  .map(([key, bonus]) => `+${Math.round(bonus * 100)}% ${key === 'research' ? 'research' : `${REWARD_CATEGORY_LABELS[key as ResourceCategory]} production`}`)
  .join(', ');

/** The "Limit(s):" text of a challenge, or an empty string when its rules limit nothing. */
const limitsText = (challenge: ChallengeDef, populationCap: number | undefined): string => [
  challenge.rules.newLoopAllowed ? '' : 'No looping allowed.',
  // TODO BRIAN
  challenge.rules.noBirths ? 'No births.' : '',
  populationCap === undefined ? '' : `Pops limited to ${populationCap}.`,
].filter(Boolean).join(' ');

/** The "Limit(s):" line of a challenge, on its own line; nothing when the rules limit nothing. */
export const ChallengeLimitsLine: Component<{ challenge: ChallengeDef }> = (props) => {
  const gameState = getGameState();
  const limits = () => limitsText(props.challenge, gameState.getChallengePopulationCap(props.challenge.id));

  return (
    <Show when={limits()}>
      <span>
        <span class="dialog-label">Limit(s):</span> {limits()}
      </span>
    </Show>
  );
};

/**
 * The "Goal:" line of a challenge. With `withLimits` the limits follow on the
 * same line (the City Center); the Challenge tab shows them as their own row.
 */
export const ChallengeGoalLine: Component<{ challenge: ChallengeDef; withLimits?: boolean }> = (props) => {
  const gameState = getGameState();
  const goalText = (): string => {
    const { goal } = props.challenge;

    if (goal.type === 'launchRocket') {return 'Reach space, by completing the Rocket project, once again.';}

    const target = gameState.getChallengeResearchTarget(props.challenge.id) ?? goal.amount;

    return `Acquire ${target.toLocaleString('en-US')} research in one loop.`;
  };

  const limits = () => limitsText(props.challenge, gameState.getChallengePopulationCap(props.challenge.id));

  return (
    <span>
      <span class="dialog-label">Goal:</span> {goalText()}
      <Show when={props.withLimits && limits()}>
        {' '}
        <span class="dialog-label">Limit(s):</span> {limits()}
      </Show>
    </span>
  );
};

/** "XYZ / YZ research generated" for a challenge with a running count; nothing for any other goal. */
export const ChallengeProgressLine: Component<{ challenge: ChallengeDef }> = (props) => {
  const gameState = getGameState();

  return (
    <Show when={gameState.getChallengeProgress(props.challenge.id)}>
      {(progress) => (
        <span>
          {Math.floor(progress().current).toLocaleString('en-US')} / {progress().target.toLocaleString('en-US')} research generated
        </span>
      )}
    </Show>
  );
};

/**
 * A challenge's description, goal, completions and reward. The Challenge tab
 * shows it inline and the confirm dialog shows it again above the species
 * allocation.
 */
const ChallengeDetails: Component<{ challenge: ChallengeDef }> = (props) => {
  const gameState = getGameState();
  const limit = (): number => props.challenge.reward.limit;
  const rewardTarget = (): string => {
    const { category, job, storageResource } = props.challenge.reward;
    if (job) {return `${JOBS[job]!.name.toLowerCase()} output`;}

    return storageResource ? `${RESOURCES[storageResource].name} storage cap` : `${REWARD_CATEGORY_LABELS[category!]} production`;
  };
  const completionsText = (): string => {
    const done = gameState.getChallengeCompletions(props.challenge.id);

    return Number.isFinite(limit()) && done <= limit() ? `${done} / ${limit()}` : `${done}`;
  };

  return (
    <div class="challenge-entry">
      <div class="tooltip-description">{props.challenge.description}</div>
      <div class="standard-font">
        <span class="dialog-label">Reward:</span>
        <div class="standard-font">
          <Show
            when={props.challenge.reward.startingLives}
            fallback={(
              <>
                +{Math.round(props.challenge.reward.perCompletion * 100)}% {rewardTarget()}
                {' '}per completion
                <Show when={Number.isFinite(limit())}>
                  <Show when={props.challenge.reward.atLimitCompletedBoost !== 1} fallback={`, up to ${limit()} completed`}>
                    , times {props.challenge.reward.atLimitCompletedBoost} at {limit()} completed (the bonus stops growing there)
                  </Show>
                </Show>
              </>
            )}
          >
            +{props.challenge.reward.perCompletion} City Center housing, starting life and lives of each known species per completion, up to {limit()} completed
          </Show>
        </div>
        <Show when={props.challenge.id === 'restricted_population' ? props.challenge.capstone : undefined}>
          {(capstone) => (
            <div class="standard-font">
              At {limit()} completed: {boostsText(capstone().productionBoosts)}, {capstone().faithPower} Faith Power once, and new housing technologies
            </div>
          )}
        </Show>
        <Show when={props.challenge.capstone?.statRollBonus}>
          {(bonus) => (
            <div class="standard-font">
              {/* TODO BRIAN */}
              At {limit()} completed: each species you bring into a loop gains {bonus()} extra in every stat that can improve at time travel
            </div>
          )}
        </Show>
        <Show when={props.challenge.id === AUTO_CLONE_CHALLENGE_ID}>
          <div class="standard-font">
            {/* TODO BRIAN */}
            Auto-clone in your Cloning Vats, during this challenge and for good once you complete it
          </div>
        </Show>
        <Show when={props.challenge.faithPowerPerCompletion}>
          <div class="standard-font">+{props.challenge.faithPowerPerCompletion} Faith Power per completion</div>
        </Show>
      </div>

      <div class="dialog-row">
        <ChallengeGoalLine challenge={props.challenge} />
      </div>
      <Show when={limitsText(props.challenge, gameState.getChallengePopulationCap(props.challenge.id))}>
        <div class="dialog-row">
          <ChallengeLimitsLine challenge={props.challenge} />
        </div>
      </Show>
      <div class="dialog-row">
        <span>
          <span class="dialog-label">Completed:</span> {completionsText()}
        </span>
      </div>
    </div>
  );
};

/**
 * The Challenge tab: a tab per challenge type, then a tab per challenge of
 * that type, with the chosen challenge's details inline. Its Select Challenge
 * button opens a dialog with the details and the species allocation, so the
 * player can review their people before the loop starts. While a challenge is
 * active the tabs give way to the cancel control.
 */
export const ChallengeStartControl: Component<ChallengeStartProps> = (props) => {
  const gameState = getGameState();
  const [pickedType, setPickedType] = createSignal<ChallengeTabId | undefined>(undefined);
  const offered = (): ChallengeDef[] => CHALLENGES.filter((entry) => gameState.isChallengeUnlocked(entry));
  /** The challenge types with at least one offered challenge. */
  const listedTabs = () => CHALLENGE_TABS.filter((tab) => offered().some((entry) => entry.tab === tab.id));
  const activeType = (): ChallengeTabId | undefined => {
    const tabs = listedTabs();

    return tabs.find((tab) => tab.id === pickedType())?.id ?? tabs[0]?.id;
  };
  const [pickedId, setPickedId] = createSignal<string | null>(null);
  const [open, setOpen] = createSignal(false);
  const typeChallenges = (): ChallengeDef[] => offered().filter((entry) => entry.tab === activeType());
  const challenge = (): ChallengeDef | undefined =>
    typeChallenges().find((entry) => entry.id === pickedId()) ?? typeChallenges()[0];
  const selectType = (id: ChallengeTabId) => {
    setPickedType(id);
    setPickedId(null);
  };
  /** The shared species choice, with the budget of the chosen challenge's loop. */
  const allocation = createSpeciesAllocation(() => challenge()?.id);
  const openDialog = () => {
    allocation.trimToBudget();
    setOpen(true);
  };
  const canStart = (): boolean => {
    const chosen = challenge();

    return !!chosen
      && allocation.usedLives() === allocation.totalLives()
      && gameState.canStartChallenge(chosen.id)
      && (isResetChallenge(chosen) || gameState.getUnallocatedBlessings() <= 0);
  };
  const start = () => {
    const chosen = challenge();

    if (!chosen || !canStart()) {return;}

    setOpen(false);
    props.onStartChallenge(chosen.id);
  };

  return (
    <div class="challenge-stack" id="challenge-start">
      <Show when={!gameState.getActiveChallengeId()} fallback={<CancelChallengeControl variant="action" />}>
        <div class="faith-tabs">
          <For each={listedTabs()}>
            {(tab) => (
              <button
                class={`tab ${activeType() === tab.id ? 'active' : ''}`}
                id={`challenge-type-${tab.id}`}
                type="button"
                onClick={() => selectType(tab.id)}
              >
                {tab.label}
              </button>
            )}
          </For>
        </div>
        <div class="tooltip-description" id="challenge-type-description">
          {CHALLENGE_TABS.find((tab) => tab.id === activeType())?.description}
        </div>
        <div class="faith-tabs">
          <For each={typeChallenges()}>
            {(entry) => (
              <button
                class={`tab ${challenge()?.id === entry.id ? 'active' : ''}`}
                id={`challenge-choice-${entry.id}`}
                type="button"
                onClick={() => setPickedId(entry.id)}
              >
                {entry.name}
              </button>
            )}
          </For>
        </div>
        <Show when={challenge()}>
          {(entry) => (
            <>
              <ChallengeDetails challenge={entry()} />
              <div class="action-buttons">
                <button class="action-button" id="select-challenge-button" type="button" onClick={openDialog}>
                  Select Challenge
                </button>
              </div>
            </>
          )}
        </Show>
      </Show>
      <Dialog open={open()} onClose={() => setOpen(false)} title="Challenge Loop" panelId="challenge-dialog">
        <Show when={challenge()}>
          {(entry) => (
            <div class="challenge-stack" id="challenge-details">
              <div class="dialog-resource-header">{entry().name}</div>
              <ChallengeDetails challenge={entry()} />
              <div class="dialog-divider" />
              <Show when={isResetChallenge(entry())} fallback={<LoopAllocations allocation={allocation} />}>
                <SpeciesAllocation allocation={allocation} />
              </Show>
              <Show when={!isResetChallenge(entry()) && gameState.getUnallocatedBlessings() > 0}>
                <p class="rebirth-hint">Allocate all your Influence Blessings to equipment (Blessed Equipment tab) before you start.</p>
              </Show>
              <div class="action-buttons">
                <button
                  class="action-button"
                  id="start-challenge-button"
                  type="button"
                  disabled={!canStart()}
                  onClick={start}
                >
                  Start Challenge Loop
                </button>
                <button class="action-button" type="button" onClick={() => setOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </Show>
      </Dialog>
    </div>
  );
};

/**
 * A button that gives up the active challenge, behind a confirm dialog.
 * Renders nothing while no challenge is active.
 */
export const CancelChallengeControl: Component<{ variant: 'city' | 'action' }> = (props) => {
  const gameState = getGameState();
  const [open, setOpen] = createSignal(false);
  const active = () => {
    const id = gameState.getActiveChallengeId();

    return id ? getChallenge(id) : undefined;
  };

  return (
    <Show when={active()}>
      {(challenge) => (
        <>
          <Show
            when={props.variant === 'city'}
            fallback={(
              <button class="action-button" id="cancel-challenge-button" type="button" onClick={() => setOpen(true)}>
                Cancel challenge: {challenge().name}
              </button>
            )}
          >
            <button class="city-source-btn" id="cancel-challenge-button" type="button" onClick={() => setOpen(true)}>
              <span class="city-source-name">{challenge().name}</span>
              <span class="city-source-value">click to cancel</span>
            </button>
          </Show>
          <Dialog open={open()} onClose={() => setOpen(false)} title="Cancel challenge?">
            <div class="tooltip-description">
              Cancelling returns you to regular loop rules; you will not earn challenge-specific rewards.
            </div>
            <div class="dialog-divider" />
            <div class="action-buttons">
              <button
                class="action-button action-button-danger"
                id="confirm-cancel-challenge-button"
                type="button"
                onClick={() => {
                  gameState.cancelChallenge();
                  setOpen(false);
                }}
              >
                Cancel {challenge().name}
              </button>
              <button class="action-button" type="button" onClick={() => setOpen(false)}>
                Keep going
              </button>
            </div>
          </Dialog>
        </>
      )}
    </Show>
  );
};
