import { createMemo, createSignal, For, Show } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { SPECIES, STAT_LABELS } from '../../data/species.js';
import { REBIRTH_DISPLAY_STATS } from '../../systems/rebirth.js';
import Tooltip from '../ui/Tooltip.js';
import SettingsPanel from './SettingsPanel.js';
import StoryView from './StoryView.js';
import FaithPanel from './FaithPanel.js';
import AvatarSkills from './AvatarSkills.js';
import { createSpeciesAllocation } from './SpeciesAllocation.js';
import LoopAllocations from './LoopAllocations.js';
import { ChallengeStartControl } from './ChallengeControls.js';
import Dialog from '../ui/Dialog.js';

type RebirthTab = 'avatar' | 'species' | 'faith' | 'confirm' | 'challenge' | 'settings';

const LabLoopScreen: Component = () => {
  const gameState = getGameState();

  const pending = createMemo(() => gameState.getPendingRebirth());

  const allocation = createSpeciesAllocation();
  const { totalLives, usedLives } = allocation;

  /** The species whose before/after stats are available. */
  const viewableSpecies = createMemo(() => {
    const rebirth = pending();
    if (!rebirth) return [];

    return SPECIES.filter((s) => rebirth.before[s.id] && rebirth.after[s.id]);
  });

  const [activeSpeciesTab, setActiveSpeciesTab] = createSignal<string>(
    viewableSpecies()[0]?.id ?? 'human',
  );

  /**
   * Carry out the rebirth and go back to the village.
   */
  const confirm = () => {
    // A challenge that forbids loops is cancelled by one, so ask first.
    if (gameState.activeChallengeBlocksLoop()) {
      setWarnOpen(true);

      return;
    }

    gameState.confirmRebirth();
  };
  const [warnOpen, setWarnOpen] = createSignal(false);

  /** Carry out the rebirth as the start of a challenge. */
  const startChallenge = (challengeId: string) => {
    gameState.confirmRebirth(challengeId);
  };

  const [activeTab, setActiveTab] = createSignal<RebirthTab>('avatar');

  return (
    <div class="rebirth-view" id="rebirth-view">
      <div class="tabs">
        <button
          class={`tab ${activeTab() === 'avatar' ? 'active' : ''}`}
          type="button"
          onClick={() => setActiveTab('avatar')}
        >
          You
        </button>
        <button
          class={`tab ${activeTab() === 'species' ? 'active' : ''}`}
          type="button"
          onClick={() => setActiveTab('species')}
        >
          Species
        </button>
        <button
          class={`tab ${activeTab() === 'faith' ? 'active' : ''}`}
          type="button"
          onClick={() => setActiveTab('faith')}
        >
          Faith
        </button>
        <button
          class={`tab ${activeTab() === 'confirm' ? 'active' : ''}`}
          type="button"
          onClick={() => setActiveTab('confirm')}
        >
          Loop
        </button>
        <Show when={gameState.canStartChallengeLoop() || gameState.getActiveChallengeId()}>
          <button
            class={`tab ${activeTab() === 'challenge' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveTab('challenge')}
          >
            Challenge
          </button>
        </Show>
        <button
          class={`tab ${activeTab() === 'settings' ? 'active' : ''}`}
          type="button"
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </button>
      </div>

      <div class="tab-content">
        <div class={`tab-pane ${activeTab() === 'avatar' ? 'active' : ''}`} id="rebirth-avatar-tab">
          <h2>Dr Aether</h2>
          <div class="avatar-layout">
            <AvatarSkills />
            <div class="avatar-main">
              <StoryView embedded />
            </div>
          </div>
        </div>

        <div class={`tab-pane ${activeTab() === 'species' ? 'active' : ''}`} id="rebirth-species-tab">
          <div class="faith-tabs">
            <For each={viewableSpecies()}>
              {(species) => (
                <button
                  class={`tab ${activeSpeciesTab() === species.id ? 'active' : ''}`}
                  type="button"
                  onClick={() => setActiveSpeciesTab(species.id)}
                >
                  {species.name}
                </button>
              )}
            </For>
          </div>
          <p class="rebirth-hint">
            Each pop born in your village rolls for better genes on a more-or-less normally distributed bell curve. The best roll in each species becomes its new stat.
          </p>

          <For each={viewableSpecies()}>
            {(species) => {
              const rebirth = pending();
              const before = rebirth?.before?.[species.id];
              const after = rebirth?.after?.[species.id];

              if (!before || !after) return null;

              return (
                <div
                  class={`species-pane ${activeSpeciesTab() === species.id ? 'active' : ''}`}
                  id={`species-pane-${species.id}`}
                >
                  <h2>{species.name}</h2>
                  <div class="stat-table">
                    <div class="stat-table-header">
                      <span class="stat-name">Stat</span>
                      <span class="stat-before">Before</span>
                      <span class="stat-before" />
                      <span class="stat-after">After</span>
                    </div>
                    <For each={REBIRTH_DISPLAY_STATS}>
                      {(stat) => {
                        const gain = after[stat] - before[stat];

                        return (
                          <div class="stat-row">
                            <span class="stat-name">{STAT_LABELS[stat]}</span>
                            <span class="stat-before">{before[stat]}</span>
                            <span class="stat-after" />
                            <span class="stat-after">
                              {after[stat]}
                              {gain > 0 && <span class="stat-gain">(+{gain})</span>}
                            </span>
                          </div>
                        );
                      }}
                    </For>
                  </div>
                </div>
              );
            }}
          </For>
        </div>

        <div class={`tab-pane ${activeTab() === 'faith' ? 'active' : ''}`} id="rebirth-faith-tab">
          <FaithPanel />
        </div>

        <div class={`tab-pane ${activeTab() === 'confirm' ? 'active' : ''}`} id="rebirth-confirm-tab">
          <div class="equipment-panel">
            <h2>Loop</h2>
            <p class="rebirth-hint">
              Confirm your species, and other allocations, before heading into your next loop.
            </p>

            <LoopAllocations allocation={allocation} />

            <Show when={gameState.getUnallocatedBlessings() > 0}>
              {/* TODO BRIAN: Claude-written copy, needs a flavor pass. */}
              <p class="rebirth-hint">Allocate all your Blessings to equipment before you travel.</p>
            </Show>

            <div>&nbsp;</div>

            <div class="action-buttons">
              <Tooltip
                content="The village is thrown away and a new one starts with your chosen people."
                placement="top"
              >
                <button
                  class="action-button"
                  id="confirm-rebirth-button"
                  type="button"
                  disabled={usedLives() !== totalLives() || gameState.getUnallocatedBlessings() > 0}
                  onClick={confirm}
                >
                  Loop
                </button>
              </Tooltip>
            </div>
          </div>
        </div>

        <div class={`tab-pane ${activeTab() === 'challenge' ? 'active' : ''}`} id="rebirth-challenge-tab">
          <div class="equipment-panel">
            <h2>Challenge</h2>
            <ChallengeStartControl onStartChallenge={startChallenge} />
          </div>
        </div>

        <div class={`tab-pane ${activeTab() === 'settings' ? 'active' : ''}`} id="rebirth-settings-tab">
          <h2>Settings</h2>
          <div id="rebirth-settings-content">
            <SettingsPanel />
          </div>
        </div>
      </div>
      <Dialog open={warnOpen()} onClose={() => setWarnOpen(false)} title="Cancel challenge?">
        {/* TODO BRIAN: Claude-written copy, needs a flavor pass. */}
        <div class="tooltip-description">
          This challenge does not allow loops. Time travelling now cancels it: you will not earn its rewards.
        </div>
        <div class="dialog-divider" />
        <div class="action-buttons">
          <button
            class="action-button action-button-danger"
            id="confirm-loop-cancel-challenge-button"
            type="button"
            onClick={() => {
              setWarnOpen(false);
              gameState.confirmRebirth();
            }}
          >
            Cancel challenge and loop
          </button>
          <button class="action-button" type="button" onClick={() => setWarnOpen(false)}>
            Stay
          </button>
        </div>
      </Dialog>
    </div>
  );
};

export default LabLoopScreen;
