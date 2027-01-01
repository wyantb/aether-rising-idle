import { For, Show, createSignal } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import JobPoolPriorityDialog from './JobPoolPriorityDialog.js';
import { WrenchIcon } from '../ui/icons.js';

/** The Pool Priorities section of a pool's dialog: the ordered list, and the editor it opens. */
const JobPoolPriorities: Component<{ poolId: string }> = (props) => {
  const gameState = getGameState();
  const [editing, setEditing] = createSignal<string | undefined>(undefined);

  const priorities = () => gameState.getVisibleJobPoolPriorities(props.poolId);
  const find = (id: string) => priorities().find((priority) => priority.id === id);
  const isActive = (id: string) => gameState.getActiveJobPoolPriorityId(props.poolId) === id;

  return (
    <>
      <div class="dialog-row dialog-label">Pool Priorities</div>
      {/* TODO BRIAN */}
      <div class="dialog-row pool-priority-help">
        The first one that is ticked and applies replaces the ratios above.
      </div>
      <For each={priorities().map((priority) => priority.id)}>
        {(id, index) => (
          <div class={{ 'pool-priority-row': true, 'pool-priority-row-active': isActive(id) }}>
            <Show when={isActive(id) && gameState.getSettings().particleEffects}>
              <span class="pool-priority-orb" aria-hidden="true" />
            </Show>
            <button
              type="button"
              class="job-btn pool-priority-move"
              aria-label="Move up"
              disabled={index() === 0}
              onClick={() => gameState.moveJobPoolPriority(props.poolId, id, -1)}
            >
              ▴
            </button>
            <button
              type="button"
              class="job-btn pool-priority-move"
              aria-label="Move down"
              disabled={index() === priorities().length - 1}
              onClick={() => gameState.moveJobPoolPriority(props.poolId, id, 1)}
            >
              ▾
            </button>
            <label class="pool-priority-toggle pool-check">
              <input
                type="checkbox"
                checked={find(id)?.enabled ?? false}
                onChange={(e) => gameState.updateJobPoolPriority(props.poolId, id, { enabled: e.currentTarget.checked })}
              />
              <span class="pool-priority-name">
                {find(id)?.name}
                <Show when={isActive(id)}>
                  <span class="sr-only">Active now</span>
                </Show>
              </span>
            </label>
            <button
              type="button"
              class="job-btn job-btn-config"
              aria-label={`Edit ${find(id)?.name}`}
              onClick={() => setEditing(id)}
            >
              <WrenchIcon />
            </button>
          </div>
        )}
      </For>
      <div class="dialog-row">
        <button type="button" class="settings-button" onClick={() => setEditing(gameState.addJobPoolPriority(props.poolId))}>
          Add Pool Priority
        </button>
      </div>
      <JobPoolPriorityDialog poolId={props.poolId} priorityId={editing()} onClose={() => setEditing(undefined)} />
    </>
  );
};

export default JobPoolPriorities;
