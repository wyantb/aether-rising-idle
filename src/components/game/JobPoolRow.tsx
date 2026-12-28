import { Show, createSignal } from 'solid-js';
import type { Component } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { getGameState } from '../../hooks/useGameState.js';
import { JOB_POOLS } from '../../data/jobPools.js';
import { getCurrentBreakpoint } from '../../hooks/useBreakpoint.js';
import { createHoldRepeater } from '../../utils/holdRepeat.js';
import { WrenchIcon } from '../ui/icons.js';
import Tooltip from '../ui/Tooltip.js';
import JobPoolConfigDialog from './JobPoolConfigDialog.js';

/**
 * The row of a job pool, laid out like a job row. The count is the workers of
 * the jobs the pool manages over their capacity; the buttons put people in
 * the pool or take them out, and the wrench opens its switch and ratios.
 * `leading` holds the empty cells of the Jobs tab's drag handle and arrows.
 */
const JobPoolRow: Component<{ poolId: string; leading?: JSX.Element; extraClass?: () => string }> = (props) => {
  const gameState = getGameState();
  const pool = () => JOB_POOLS[props.poolId];
  const [configOpen, setConfigOpen] = createSignal(false);
  const mobile = (): boolean => getCurrentBreakpoint() === 'mobile';

  const summary = () => gameState.getJobPoolSummary(props.poolId);
  const on = () => gameState.isJobPoolOn(props.poolId);
  // The people not in any job, as the job rows count them.
  const free = () => Object.values(gameState.getJobs())
    .filter((job) => job.id !== gameState.state.defaultJob)
    .reduce((left, job) => left - job.workers, gameState.state.population);
  const canAdd = (): boolean => on() && free() > 0 && summary().workers < summary().capacity;
  const canRemove = (): boolean => on() && summary().workers > 0;

  const holdProps = (delta: 1 | -1) => {
    const canStep = (): boolean => delta > 0 ? canAdd() : canRemove();
    const hold = createHoldRepeater((size) => {
      if (!canStep()) {return false;}
      gameState.assignJobPoolWorkers(props.poolId, delta * size);

      return canStep();
    });

    return {
      onPointerDown: (): void => { if (mobile()) {hold.start();} },
      onPointerUp: (): void => hold.stop(),
      onPointerLeave: (): void => hold.stop(),
      onPointerCancel: (): void => hold.stop(),
      onContextMenu: (event: Event): void => { if (mobile()) {event.preventDefault();} },
      onClick: (): void => {
        if (hold.consumeRepeated()) {return;}
        gameState.assignJobPoolWorkers(props.poolId, delta);
      },
    };
  };
  const removeHold = holdProps(-1);
  const addHold = holdProps(1);

  const rowClass = () => {
    const classes = ['job-row', 'job-pool-row'];
    const extra = props.extraClass?.();

    if (extra) {classes.push(extra);}
    if (!gameState.hasAnyTempleBoostDevotion()) {classes.push('job-row-no-temple');}
    if (mobile()) {classes.push('job-row-mobile');}

    return classes.join(' ');
  };

  const tooltip = () => (
    <div class="tooltip-job">
      <div class="tooltip-description">{pool()?.description}</div>
      <div class="tooltip-divider" />
      {/* TODO BRIAN: Claude-written copy, needs a flavor pass. */}
      <div class="tooltip-stat">{on() ? 'Workers put here go to whichever of its jobs needs them.' : 'Switched off. Use the wrench to switch it on.'}</div>
    </div>
  );

  return (
    <div class={rowClass()}>
      {props.leading}
      <div class="job-row-job">
        <div class="job-row-name">
          <Tooltip content={tooltip()} placement="top">
            <span class="job-label">{pool()?.name}</span>
          </Tooltip>
        </div>
        <div class="job-row-pills">
          <Show when={!mobile()}>
            <Tooltip content={pool()!.pill.tooltip} placement="top">
              <span class={pool()!.pill.className}>{pool()!.pill.label}</span>
            </Tooltip>
          </Show>
        </div>
      </div>
      <Show when={gameState.hasAnyTempleBoostDevotion() && !mobile()}>
        <div class="job-row-temple" aria-hidden="true" />
      </Show>
      <div class="job-row-spacer" aria-hidden="true" />
      <div class="job-row-count">
        {on() ? `${summary().workers} / ${summary().capacity}` : 'Off'}
      </div>
      <div class="job-row-controls">
        <Tooltip content="Switch the pool on and set its ratios" placement="top">
          <button
            class="job-btn job-btn-config"
            aria-label="Configure this job pool"
            onClick={() => setConfigOpen(true)}
          >
            <WrenchIcon />
          </button>
        </Tooltip>
        <JobPoolConfigDialog poolId={props.poolId} open={configOpen()} onClose={() => setConfigOpen(false)} />
        <Show when={!mobile()}>
          <Tooltip content="Remove 5 workers" placement="top">
            <button
              class="job-btn"
              onClick={() => gameState.assignJobPoolWorkers(props.poolId, -5)}
              disabled={!canRemove()}
            >
              {'\u00AB'}
            </button>
          </Tooltip>
        </Show>
        <Tooltip content={mobile() ? 'Remove a worker; hold to keep removing' : 'Remove 1 worker'} placement="top">
          <button class="job-btn job-btn-step" {...removeHold} disabled={!canRemove()}>
            {'\u2039'}
          </button>
        </Tooltip>
        <Show when={!mobile()}>
          <div class="job-btn job-btn-default" aria-hidden="true">{'\u00A0'}</div>
        </Show>
        <Show when={mobile() && gameState.hasAnyTempleBoostDevotion()}>
          <div class="temple-boost-mobile" aria-hidden="true" />
        </Show>
        <Tooltip content="Add 1 worker" placement="top">
          <button class="job-btn job-btn-step" {...addHold} disabled={!canAdd()}>
            {'\u203A'}
          </button>
        </Tooltip>
        <Show when={!mobile()}>
          <Tooltip content="Add 5 workers" placement="top">
            <button
              class="job-btn"
              onClick={() => gameState.assignJobPoolWorkers(props.poolId, 5)}
              disabled={!canAdd()}
            >
              {'\u00BB'}
            </button>
          </Tooltip>
        </Show>
      </div>
    </div>
  );
};

export default JobPoolRow;
