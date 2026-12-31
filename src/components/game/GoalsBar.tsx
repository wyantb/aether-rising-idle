import { For, Show, createEffect, createSignal, untrack } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { GOALS, type Goal, type GoalPart } from '../../data/goals.js';
import { getTechnology } from '../../data/technologies.js';
import { getBuildingType } from '../../data/buildings.js';
import { JOBS } from '../../data/jobs.js';
import { getGoalTechPath } from '../../systems/goals.js';
import { formatNumber } from '../../utils/formatNumber.js';
import Dialog from '../ui/Dialog.js';

const techName = (id: string): string => getTechnology(id)?.name ?? id;

/**
 * What kind of thing a part asks for, shown before its count. The food part
 * names itself and time travel has no count, so neither takes one.
 */
const KIND_LABELS: Record<GoalPart['kind'], string | null> = {
  building: 'Build',
  job: 'Jobs',
  tech: 'Research',
  village: 'Village',
  monument: 'Monument',
  food: null,
  rebirth: null,
};

/** The jobs a goal asks for, each with the building that makes room for it. */
const jobSteps = (goal: Goal): Array<{ job: string; building: string }> =>
  goal.parts.flatMap((part) => {
    if (part.kind !== 'job') {return [];}
    const job = JOBS[part.id];
    const building = job?.buildingId ? getBuildingType(job.buildingId)?.name : undefined;

    return job && building ? [{ job: job.name, building }] : [];
  });

/** One part of a goal and how far along it is. */
const GoalPartView: Component<{ part: GoalPart; kindLabel: string | null; alone: boolean; finished: boolean }> = (props) => {
  const gameState = getGameState();
  const progress = () => gameState.getGoalProgress(props.part);
  const current = () => (props.finished ? progress().target : Math.min(progress().current, progress().target));
  const met = () => current() >= progress().target;
  const foodRate = () => gameState.getResourceRates().food;

  return (
    <Show
      when={props.part.kind !== 'rebirth'}
    >
      <span class="goal-group">
        <Show when={props.kindLabel}>({props.kindLabel}) </Show>
        <span class={{ 'goal-part': true, 'goal-part-met': met() }}>
          <Show
            when={props.part.kind !== 'food'}
            fallback={<>Food {foodRate() >= 0 ? '+' : ''}{formatNumber(foodRate())}/s</>}
          >
            <Show when={!props.alone}>{progress().label} </Show>
            {current()} / {progress().target}
          </Show>
        </span>
      </span>
    </Show>
  );
};

const GoalLine: Component<{ goal: Goal; finished: boolean }> = (props) => (
  <>
    <strong class="goal-title">{props.goal.title}</strong>
    <For each={props.goal.parts}>
      {(part, index) => (
        <GoalPartView
          part={part}
          // One label in front of each run of parts of the same kind.
          kindLabel={props.goal.parts[index() - 1]?.kind === part.kind ? null : KIND_LABELS[part.kind]}
          alone={props.goal.parts.length === 1}
          finished={props.finished}
        />
      )}
    </For>
  </>
);

const GoalHelp: Component<{ goal: Goal }> = (props) => {
  const gameState = getGameState();
  const path = () => getGoalTechPath(props.goal);

  return (
    <div class="goal-help">
      <For each={props.goal.help?.paragraphs ?? []}>{(text) => <p>{text}</p>}</For>
      <For each={jobSteps(props.goal)}>
        {(step) => <p>Build the {step.building}, then assign a {step.job} on the Jobs tab.</p>}
      </For>
      <Show when={path().techs.length > 0}>
        <h4>Research on the way</h4>
        <ul class="goal-help-techs">
          <For each={path().techs}>
            {(id) => (
              <li class={{ 'goal-part-met': gameState.hasResearched(id) }}>
                {gameState.hasResearched(id) ? '✓' : '•'} {techName(id)}
              </li>
            )}
          </For>
          <For each={path().anyOf}>
            {(group) => (
              <li class={{ 'goal-part-met': group.some((id) => gameState.hasResearched(id)) }}>
                {group.some((id) => gameState.hasResearched(id)) ? '✓' : '•'} Any one of: {group.map(techName).join(', ')}
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
};

/**
 * The first loop tutorial's header: the current goal and its progress. A
 * finished goal scrolls up and out as the next one scrolls in.
 */
const GoalsBar: Component = () => {
  const gameState = getGameState();
  const goal = () => gameState.getShownGoal();
  const [leaving, setLeaving] = createSignal<Goal | null>(null);
  const [helpGoal, setHelpGoal] = createSignal<Goal | null>(null);
  let shownId: string | null = null;

  createEffect(
    () => goal()?.id ?? null,
    (id) => {
      if (shownId !== null && id !== null && id !== shownId) {
        const previous = shownId;
        setLeaving(() => GOALS.find((g) => g.id === previous) ?? null);
      } else if (untrack(leaving) !== null) {
        setLeaving(null);
      }
      shownId = id;
    },
  );

  return (
    <>
      <Show when={goal()}>
        {(shown) => (
          <div class="goals-bar" role="region" aria-label="Tutorial goal">
            <div class="goals-viewport" aria-live="polite" aria-atomic="true">
              <For each={leaving() ? [leaving()!] : []}>
                {(old) => (
                  <div class="goal-line goal-leaving" aria-hidden="true">
                    <GoalLine goal={old} finished={true} />
                  </div>
                )}
              </For>
              <For each={[shown()]}>
                {(next) => (
                  <div
                    class={{ 'goal-line': true, 'goal-entering': leaving() !== null }}
                    onAnimationEnd={() => setLeaving(null)}
                  >
                    <GoalLine goal={next} finished={false} />
                  </div>
                )}
              </For>
            </div>
            <Show when={shown().help}>
              <button class="action-button goals-help" type="button" onClick={() => setHelpGoal(() => shown())}>
                Help
              </button>
            </Show>
            <button
              class="goals-close"
              type="button"
              aria-label="Hide the tutorial (turn it back on in Settings)"
              title="Hide the tutorial (turn it back on in Settings)"
              onClick={() => gameState.setShowFirstLoopTutorial(false)}
            >
              ✕
            </button>
          </div>
        )}
      </Show>
      <Dialog
        open={helpGoal() !== null}
        onClose={() => setHelpGoal(null)}
        title={helpGoal()?.title ?? ''}
        panelId="goal-help-dialog"
      >
        <Show when={helpGoal()}>
          {(open) => <GoalHelp goal={open()} />}
        </Show>
      </Dialog>
    </>
  );
};

export default GoalsBar;
