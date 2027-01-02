import { For, Show } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { getJobPoolMembers } from '../../data/jobPools.js';
import { MONUMENTS } from '../../data/monuments.js';
import { RESOURCES } from '../../data/resources.js';
import { getTechnology } from '../../data/technologies.js';
import type { JobPoolCondition } from '../../types/worldState.js';
import Dialog from '../ui/Dialog.js';
import JobPoolRatioRows from './JobPoolRatioRows.js';

const CONDITION_LABELS: Record<JobPoolCondition['kind'], string> = {
  short: 'Building queue is short of',
  buildingAny: 'Building any of monument(s)',
  buildingAll: 'Building all of monument(s)',
  researched: 'Researched all of',
  project: 'Building a project',
};

const PROJECT_LABELS = { rocket: 'Rocket', blessings: 'Channelling Blessings' };
type Project = keyof typeof PROJECT_LABELS;

const freshCondition = (kind: string, project: Project): JobPoolCondition => {
  if (kind === 'project') {return { kind, project };}
  if (kind === 'buildingAny' || kind === 'buildingAll') {return { kind, monumentIds: [] };}
  if (kind === 'researched') {return { kind, techIds: [] };}

  return { kind: 'short', resources: [] };
};

const toggled = (list: readonly string[], entry: string, on: boolean): string[] => {
  const others = list.filter((other) => other !== entry);

  return on ? [...others, entry] : others;
};

/** The editor of one pool priority: its name, its condition and its ratios. */
const JobPoolPriorityDialog: Component<{
  poolId: string;
  priorityId: string | undefined;
  onClose: () => void;
}> = (props) => {
  const gameState = getGameState();

  const priority = () => gameState.getJobPoolPriorities(props.poolId).find((entry) => entry.id === props.priorityId);
  // Only what the player has seen in some loop is offered, so the lists give nothing away.
  const resourceSeen = (id: string): boolean => gameState.isJobPoolConditionSeen({ kind: 'short', resources: [id] });
  const resources = () => getJobPoolMembers(props.poolId).map((member) => member.resource).filter(resourceSeen);
  const monuments = () => MONUMENTS
    .filter((monument) => gameState.isJobPoolConditionSeen({ kind: 'buildingAll', monumentIds: [monument.id] }));
  const projects = () => (Object.keys(PROJECT_LABELS) as Project[])
    .filter((project) => gameState.isJobPoolConditionSeen({ kind: 'project', project }));
  // A kind with nothing to pick is left out, unless this priority already uses it.
  const kinds = () => (Object.entries(CONDITION_LABELS) as [JobPoolCondition['kind'], string][]).filter(([kind]) => {
    if (kind === priority()?.condition.kind || kind === 'short') {return true;}
    if (kind === 'project') {return projects().length > 0;}
    if (kind === 'researched') {return gameState.state.prestige.discoveredTechnologies.length > 0;}

    return monuments().length > 0;
  });
  // The resources of jobs whose building stands, and any this priority sets apart from the pool's own ratio.
  const rows = () => getJobPoolMembers(props.poolId)
    .filter((member) => (gameState.state.jobs[member.jobId]?.capacity ?? 0) > 0
      || (resourceSeen(member.resource)
        && (priority()?.ratios[member.resource] ?? 0) !== gameState.getJobPoolRatio(props.poolId, member.resource)))
    .map((member) => ({ key: member.resource, label: RESOURCES[member.resource].name }));

  const update = (changes: Parameters<typeof gameState.updateJobPoolPriority>[2]) => {
    if (props.priorityId) {gameState.updateJobPoolPriority(props.poolId, props.priorityId, changes);}
  };
  const shortResources = (): string[] => {
    const condition = priority()?.condition;

    return condition?.kind === 'short' ? condition.resources : [];
  };
  const monumentIds = (): string[] => {
    const condition = priority()?.condition;

    return condition?.kind === 'buildingAny' || condition?.kind === 'buildingAll' ? condition.monumentIds : [];
  };
  const techIds = (): string[] => {
    const condition = priority()?.condition;

    return condition?.kind === 'researched' ? condition.techIds : [];
  };
  const toggleMonument = (id: string, on: boolean) => {
    const kind = priority()?.condition.kind;
    if (kind === 'buildingAny' || kind === 'buildingAll') {
      update({ condition: { kind, monumentIds: toggled(monumentIds(), id, on) } });
    }
  };
  const setTech = (id: string, on: boolean) => update({ condition: { kind: 'researched', techIds: toggled(techIds(), id, on) } });
  const techName = (id: string): string => getTechnology(id)?.name ?? id;
  const addableTechs = () => [...gameState.state.prestige.discoveredTechnologies]
    .filter((id) => !techIds().includes(id))
    .sort((a, b) => techName(a).localeCompare(techName(b)));

  return (
    <Dialog open={priority() !== undefined} onClose={() => props.onClose()} title="Pool priority">
      <div class="dialog-row">
        <label class="dialog-label" for="pool-priority-name">Name</label>
        <input
          id="pool-priority-name"
          class="settings-input pool-priority-text"
          type="text"
          maxlength={60}
          value={priority()?.name ?? ''}
          onChange={(e) => update({ name: e.currentTarget.value })}
        />
      </div>
      <div class="dialog-row">
        <label class="dialog-label" for="pool-priority-condition">When</label>
        <select
          id="pool-priority-condition"
          class="settings-input pool-priority-text"
          value={priority()?.condition.kind ?? 'short'}
          onChange={(e) => update({ condition: freshCondition(e.currentTarget.value, projects()[0] ?? 'rocket') })}
        >
          <For each={kinds()}>
            {([kind, label]) => <option value={kind}>{label}</option>}
          </For>
        </select>
      </div>
      <Show when={priority()?.condition.kind === 'short'}>
        <For each={resources()}>
          {(resource) => (
            <label class="dialog-row pool-check pool-priority-pick">
              <span>{RESOURCES[resource].name}</span>
              <input
                type="checkbox"
                checked={shortResources().includes(resource)}
                onChange={(e) => update({ condition: { kind: 'short', resources: toggled(shortResources(), resource, e.currentTarget.checked) } })}
              />
            </label>
          )}
        </For>
      </Show>
      <Show when={priority()?.condition.kind === 'project'}>
        <div class="dialog-row">
          <label class="dialog-label" for="pool-priority-project">Project</label>
          <select
            id="pool-priority-project"
            class="settings-input pool-priority-text"
            value={(priority()?.condition as { project?: string } | undefined)?.project ?? 'rocket'}
            onChange={(e) => update({ condition: { kind: 'project', project: e.currentTarget.value === 'blessings' ? 'blessings' : 'rocket' } })}
          >
            <For each={projects()}>
              {(project) => <option value={project}>{PROJECT_LABELS[project]}</option>}
            </For>
          </select>
        </div>
      </Show>
      <Show when={priority()?.condition.kind === 'buildingAny' || priority()?.condition.kind === 'buildingAll'}>
        <For each={monuments()}>
          {(monument) => (
            <label class="dialog-row pool-check pool-priority-pick">
              <span>{monument.name}</span>
              <input
                type="checkbox"
                checked={monumentIds().includes(monument.id)}
                onChange={(e) => toggleMonument(monument.id, e.currentTarget.checked)}
              />
            </label>
          )}
        </For>
      </Show>
      <Show when={priority()?.condition.kind === 'researched'}>
        <For each={techIds()}>
          {(id) => (
            <label class="dialog-row pool-check pool-priority-pick">
              <span>{techName(id)}</span>
              <input type="checkbox" checked onChange={() => setTech(id, false)} />
            </label>
          )}
        </For>
        <div class="dialog-row">
          <label class="dialog-label" for="pool-priority-tech">Add</label>
          <select
            id="pool-priority-tech"
            class="settings-input pool-priority-text"
            value=""
            onChange={(e) => {
              if (e.currentTarget.value) {setTech(e.currentTarget.value, true);}
              e.currentTarget.value = '';
            }}
          >
            <option value="">Choose a technology</option>
            <For each={addableTechs()}>
              {(id) => <option value={id}>{techName(id)}</option>}
            </For>
          </select>
        </div>
      </Show>
      <div class="dialog-divider" />
      <JobPoolRatioRows
        idPrefix="pool-priority-ratio"
        rows={rows()}
        value={(key) => priority()?.ratios[key] ?? 0}
        onChange={(key, ratio) => {
          if (props.priorityId) {gameState.setJobPoolPriorityRatio(props.poolId, props.priorityId, key, ratio);}
        }}
      />
      <div class="dialog-divider" />
      <div class="dialog-row">
        <button
          type="button"
          class="settings-button settings-button-danger"
          onClick={() => {
            const id = props.priorityId;
            props.onClose();
            if (id) {gameState.deleteJobPoolPriority(props.poolId, id);}
          }}
        >
          Delete priority
        </button>
      </div>
    </Dialog>
  );
};

export default JobPoolPriorityDialog;
