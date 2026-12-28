import { For } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { JOB_POOLS, MAX_JOB_POOL_RATIO, getJobPoolMembers } from '../../data/jobPools.js';
import { RESOURCES } from '../../data/resources.js';
import Dialog from '../ui/Dialog.js';

/**
 * The wrench dialog of a job pool: the switch, and one ratio per resource of
 * the jobs the pool can already staff. The engine owns the rules; this only
 * reads the settings and writes them back.
 */
const JobPoolConfigDialog: Component<{
  poolId: string;
  open: boolean;
  onClose: () => void;
}> = (props) => {
  const gameState = getGameState();

  // The resources of jobs whose building stands.
  const resources = () => getJobPoolMembers(props.poolId)
    .filter((member) => (gameState.state.jobs[member.jobId]?.capacity ?? 0) > 0)
    .map((member) => member.resource);

  return (
    <Dialog
      open={props.open}
      onClose={props.onClose}
      title={`${JOB_POOLS[props.poolId]?.name ?? props.poolId} configuration`}
    >
      <div class="dialog-row">
        <label class="dialog-label" for={`pool-enabled-${props.poolId}`}>Enabled</label>
        <input
          id={`pool-enabled-${props.poolId}`}
          type="checkbox"
          checked={gameState.isJobPoolOn(props.poolId)}
          onChange={(e) => gameState.setJobPoolEnabled(props.poolId, e.currentTarget.checked)}
        />
      </div>
      <div class="dialog-row">
        {/* TODO BRIAN: Claude-written copy, needs a flavor pass. */}
        While on, the pool decides which of its jobs each worker takes, and those jobs' own buttons are locked. Every resource is first brought to break even, the one running out soonest first. The rest of the workers follow the ratios below; a resource with no ratio gets only enough to break even, and a full one is skipped. Ratios are whole numbers from 0 to 100. Jobs are staffed as if their inputs will be there, so keep the raw jobs that feed them running.
      </div>
      <div class="dialog-divider" />
      <For each={resources()}>
        {(resource) => (
          <div class="dialog-row">
            <label class="dialog-label" for={`pool-ratio-${props.poolId}-${resource}`}>
              {RESOURCES[resource].name}
            </label>
            <input
              id={`pool-ratio-${props.poolId}-${resource}`}
              class="settings-input"
              type="number"
              inputmode="numeric"
              min={0}
              max={MAX_JOB_POOL_RATIO}
              step={1}
              value={gameState.getJobPoolRatio(props.poolId, resource)}
              onChange={(e) => {
                const ratio = e.currentTarget.valueAsNumber;
                if (Number.isFinite(ratio)) {gameState.setJobPoolRatio(props.poolId, resource, ratio);}
              }}
            />
          </div>
        )}
      </For>
      <div class="dialog-divider" />
      <div class="dialog-row">
        <button type="button" class="settings-button" onClick={() => gameState.resetJobPoolRatios(props.poolId)}>
          Restore Default Ratios
        </button>
      </div>
    </Dialog>
  );
};

export default JobPoolConfigDialog;
