import { For, createMemo, createSignal, Show, untrack } from 'solid-js';
import type { Component } from 'solid-js';
import { createDragContext, createDraggable, createDroppable } from '@solid-primitives/drag-drop';
import { getGameState } from '../../hooks/useGameState.js';
import { getAvailableJobIds, getJobPriorityOrder, jobUsesResource } from '../../data/jobs.js';
import { RESOURCES, RESOURCE_DISPLAY_ORDER } from '../../data/resources.js';
import type { ResourceEnum } from '../../data/resources.js';
import {
  getJobResourceFilter,
  setJobFilter,
  isJobFilterableResource,
  getJobCategoryFilter,
  setJobCategory,
  getJobSort,
  setJobSort,
  isJobListRearranged,
} from '../../hooks/useJobResourceFilter.js';
import {
  JOB_SORT_OPTIONS,
  getJobCategoryFilterOptions,
  isJobCategoryFilter,
  isJobSortKey,
  jobMatchesCategory,
  sortJobs,
} from '../../data/jobListing.js';
import Tooltip from '../ui/Tooltip.js';
import Dialog from '../ui/Dialog.js';
import { DragHandleIcon, WrenchIcon } from '../ui/icons.js';
import JobRow, { JobTableHeader } from './JobRow.js';
import JobPoolRow from './JobPoolRow.js';
import { JOB_POOL_IDS, JOB_POOLS, getJobPoolMembers } from '../../data/jobPools.js';

const JobPanel: Component = () => {
  const gameState = getGameState();

  // The jobs the player sees, in the priority order they have set.
  const jobs = createMemo(() => {
    const all = gameState.getJobs();
    const visible = getAvailableJobIds(
      gameState.getBuildingCounts(),
      gameState.state.researchedTechnologies,
      getJobPriorityOrder(gameState.state),
    );

    const result = visible
      .map((jobId) => all[jobId])
      .filter((job) => job !== undefined);

    // When a resource filter is active, narrow to the jobs that produce or
    // consume it. The filter is read as a reactive leaf so the list rebuilds
    // the moment the player picks (or clears) a resource.
    const filter = getJobResourceFilter();
    const category = getJobCategoryFilter();
    const narrowed = filter !== null
      ? result.filter((job) => jobUsesResource(job.id, filter))
      : category !== null
        ? result.filter((job) => (category === 'unpooled'
          ? !gameState.isJobPoolManaged(job.id)
          : jobMatchesCategory(job.id, category)))
        : result;

    return sortJobs(narrowed, getJobSort());
  });

  // The category select lists only categories among the jobs the player sees.
  const categoryOptions = createMemo(() => getJobCategoryFilterOptions(
    getAvailableJobIds(
      gameState.getBuildingCounts(), gameState.state.researchedTechnologies, getJobPriorityOrder(gameState.state)),
  ));

  // The job that is dragged goes to the place of the job it is dropped on.
  const dragContext = createDragContext({
    onDragEnd: (dragged, over) => {
      if (!over) {return;}

      const targetIndex = jobs().findIndex((job) => job.id === over.id);

      if (targetIndex < 0) {return;}

      gameState.reorderJob(String(dragged.id), targetIndex);
    },
  });

  // True when the job has a neighbour to move towards.
  const canMove = (jobId: string, direction: -1 | 1): boolean => {
    const index = jobs().findIndex((job) => job.id === jobId);

    if (index < 0) {return false;}

    return index + direction >= 0 && index + direction < jobs().length;
  };

  // The filter select: every filterable resource the player can currently
  // see (a resource whose gating tech is researched), in catalog order.
  const filterOptions = createMemo<ResourceEnum[]>(() =>
    RESOURCE_DISPLAY_ORDER.filter((key) => {
      if (!isJobFilterableResource(key)) {return false;}
      const techId = RESOURCES[key].unlocksTech;

      return (!techId || gameState.isTechnologyResearched(techId))
        && gameState.isResourceRevealedByVillage(key);
    }),
  );

  // True while a filter narrows the list or a sort reorders it. The drag
  // handle and the up/down arrows are hidden in this mode (reordering a
  // rearranged list would be confusing), so the row's grid collapses those
  // two columns away.
  const isFiltering = createMemo(() => isJobListRearranged());

  // The drag handle and arrows show only while the player manages the order.
  const suggested = () => gameState.getSettings().suggestedJobOrder;
  const hideReorder = createMemo(() => isFiltering() || suggested());

  const [orderOpen, setOrderOpen] = createSignal(false);

  const ownedPools = createMemo(() => JOB_POOL_IDS.filter((poolId) => gameState.isJobPoolOwned(poolId)));

  // The job pools the player owns, shown above the jobs when the filters
  // leave any of the jobs they manage in view.
  const pools = createMemo(() => JOB_POOL_IDS.filter((poolId) => {
    if (!gameState.isJobPoolOwned(poolId)) {return false;}

    const filter = getJobResourceFilter();
    const category = getJobCategoryFilter();
    const members = getJobPoolMembers(poolId);
    if (filter !== null) {return members.some((member) => member.resource === filter);}
    if (category !== null) {
      const own = JOB_POOLS[poolId]?.filterCategory ?? '';

      return category === own || category.startsWith(`${own}:`);
    }

    return true;
  }));

  return (
    <div class="job-panel">
      <div class="job-filter-bar">
        <Tooltip content="Job settings" placement="top">
          <button
            class="job-btn job-btn-config"
            aria-label="Job settings"
            onClick={() => setOrderOpen(true)}
          >
            <WrenchIcon />
          </button>
        </Tooltip>
        <Dialog open={orderOpen()} onClose={() => setOrderOpen(false)} title="Job settings">
          <label class="research-toggle dialog-row job-config-target">
            <input
              type="checkbox"
              checked={suggested()}
              onChange={(e) => gameState.setSuggestedJobOrder(e.currentTarget.checked)}
            />
            &nbsp;
            <span class="job-config-text">Use suggested job order</span>
          </label>
          <Show when={ownedPools().length > 0}>
            <div class="dialog-divider" />
            <For each={ownedPools()}>
              {(poolId) => (
                <label class="research-toggle dialog-row job-config-target">
                  <input
                    type="checkbox"
                    checked={gameState.isJobPoolOn(poolId)}
                    onChange={(e) => gameState.setJobPoolEnabled(poolId, e.currentTarget.checked)}
                  />
                  &nbsp;
                  <span class="job-config-text">{JOB_POOLS[poolId]?.name}</span>
                </label>
              )}
            </For>
          </Show>
        </Dialog>
        <label class="job-filter-label" for="job-resource-filter">Filter</label>
        <select
          id="job-resource-filter"
          class="job-filter-select"
          value={getJobResourceFilter() ?? ''}
          onChange={(e) => setJobFilter(e.currentTarget.value === '' ? null : (e.currentTarget.value as ResourceEnum))}
        >
          <option value="">All resources</option>
          <For each={filterOptions()}>
            {(key) => <option value={key}>{RESOURCES[key].name}</option>}
          </For>
        </select>
        <select
          id="job-category-filter"
          class="job-filter-select"
          aria-label="Filter by category"
          value={getJobCategoryFilter() ?? ''}
          onChange={(e) => {
            const value = e.currentTarget.value;
            setJobCategory(isJobCategoryFilter(value) ? value : null);
          }}
        >
          <option value="">All categories</option>
          <For each={categoryOptions()}>
            {(option) => <option value={option.value}>{option.label}</option>}
          </For>
          <Show when={JOB_POOL_IDS.some((poolId) => gameState.isJobPoolOwned(poolId))}>
            <option value="unpooled">Non-pooled</option>
          </Show>
        </select>
        <label class="job-filter-label" for="job-sort">Sort</label>
        <select
          id="job-sort"
          class="job-filter-select"
          value={getJobSort()}
          onChange={(e) => {
            const value = e.currentTarget.value;
            setJobSort(isJobSortKey(value) ? value : 'priority');
          }}
        >
          <For each={JOB_SORT_OPTIONS}>
            {(option) => <option value={option.key}>{option.label}</option>}
          </For>
        </select>
      </div>
      <JobTableHeader reorderable={!hideReorder()} />
      <For each={pools()}>
        {(poolId) => (
          <JobPoolRow
            poolId={poolId}
            extraClass={() => (hideReorder() ? 'job-row-filtering' : '')}
            leading={(
              <Show when={!hideReorder()}>
                <div aria-hidden="true" />
                <div aria-hidden="true" />
              </Show>
            )}
          />
        )}
      </For>
      <dragContext.Provider>
        <For each={jobs()} keyed={(j) => j.id}>
          {(job) => {
            // The handle is what the player grabs. The row is the drop
            // target, so the arrows and the worker buttons stay clickable.
            // The id never changes for a row, so it is read once.
            const jobId = untrack(() => job().id);
            const draggable = createDraggable(jobId);
            const droppable = createDroppable(jobId);

            // The dragged row follows the pointer.
            const dragStyle = () => {
              const transform = draggable.transform();

              if (!transform) {return undefined;}

              return {
                transform: `translate(${transform.x}px, ${transform.y}px)`,
                'z-index': '10',
              };
            };

            const extraClass = () => {
              const classes: string[] = [];

              if (draggable.isDragging()) {classes.push('job-row-dragging');}
              if (droppable.isOver()) {classes.push('job-row-over');}
              if (hideReorder()) {classes.push('job-row-filtering');}

              return classes.join(' ');
            };

            return (
              <JobRow
                job={job}
                rowRef={droppable.ref}
                extraClass={extraClass}
                rowStyle={dragStyle}
                leading={(
                  <Show when={!hideReorder()}>
                    <Tooltip content="Drag to reorder" placement="top">
                      <button
                        ref={draggable.ref}
                        class="job-drag-handle"
                        aria-label={`Reorder ${job().name}`}
                      >
                        <DragHandleIcon size={14} />
                      </button>
                    </Tooltip>
                    <div class="job-row-order">
                      <Tooltip content="Move up" placement="top">
                        <button
                          class="job-order-btn"
                          onClick={() => gameState.moveJob(job().id, -1)}
                          disabled={!canMove(job().id, -1)}
                          aria-label={`Move ${job().name} up`}
                        >
                          {'\u25B2'}
                        </button>
                      </Tooltip>
                      <Tooltip content="Move down" placement="top">
                        <button
                          class="job-order-btn"
                          onClick={() => gameState.moveJob(job().id, 1)}
                          disabled={!canMove(job().id, 1)}
                          aria-label={`Move ${job().name} down`}
                        >
                          {'\u25BC'}
                        </button>
                      </Tooltip>
                    </div>
                  </Show>
                )}
              />
            );
          }}
        </For>
      </dragContext.Provider>
    </div>
  );
};

export default JobPanel;
