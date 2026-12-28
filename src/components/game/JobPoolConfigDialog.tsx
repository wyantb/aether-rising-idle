import { For, Show } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { JOB_POOLS, MAX_JOB_POOL_RATIO, getJobPoolMembers, getJobPoolRatioKey } from '../../data/jobPools.js';
import { JOBS } from '../../data/jobs.js';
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

  const isResearch = () => JOB_POOLS[props.poolId]?.research !== undefined;

  // The ratio rows of jobs whose building stands: one per resource, or one per job for the research pool.
  const rows = () => getJobPoolMembers(props.poolId)
    .filter((member) => (gameState.state.jobs[member.jobId]?.capacity ?? 0) > 0)
    .map((member) => ({
      key: getJobPoolRatioKey(props.poolId, member),
      label: isResearch() ? JOBS[member.jobId]?.name ?? member.jobId : RESOURCES[member.resource].name,
    }));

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
        <Show
          when={isResearch()}
          fallback={'While on, the pool decides which of its jobs each worker takes, and those jobs\' own buttons are locked. Every resource is first brought to break even, the one running out soonest first. The rest of the workers follow the ratios below; a resource with no ratio gets only enough to break even, and a full one is skipped. Ratios are whole numbers from 0 to 100. Jobs are staffed as if their inputs will be there, so keep the raw jobs that feed them running.'}
        >
          While on, the pool decides which of its jobs each worker takes, and those jobs' own buttons are locked. Jobs with a ratio fill first, in proportion, up to their slots. Every other job then gets workers wherever they add the most research a second, and never so many that discourse runs negative. Ratios are whole numbers from 0 to 100. With the cap boost on, librarians take over just enough workers to lift the research cap to the next tech when research is sitting at the cap.
        </Show>
      </div>
      <Show when={isResearch()}>
        <div class="dialog-row">
          <label class="dialog-label" for={`pool-boost-cap-${props.poolId}`}>Boost research cap when required</label>
          <input
            id={`pool-boost-cap-${props.poolId}`}
            type="checkbox"
            checked={gameState.getJobPoolBoostCap(props.poolId)}
            onChange={(e) => gameState.setJobPoolBoostCap(props.poolId, e.currentTarget.checked)}
          />
        </div>
      </Show>
      <div class="dialog-divider" />
      <For each={rows()}>
        {(row) => (
          <div class="dialog-row">
            <label class="dialog-label" for={`pool-ratio-${props.poolId}-${row.key}`}>
              {row.label}
            </label>
            <input
              id={`pool-ratio-${props.poolId}-${row.key}`}
              class="settings-input"
              type="number"
              inputmode="numeric"
              min={0}
              max={MAX_JOB_POOL_RATIO}
              step={1}
              value={gameState.getJobPoolRatio(props.poolId, row.key)}
              onChange={(e) => {
                const ratio = e.currentTarget.valueAsNumber;
                if (Number.isFinite(ratio)) {gameState.setJobPoolRatio(props.poolId, row.key, ratio);}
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
