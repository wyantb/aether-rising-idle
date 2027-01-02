import { For, Show, createMemo, createSignal } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { getResourceTabName } from '../../hooks/useResourceTab.js';
import type { ResourceTabTarget } from '../../hooks/useResourceTab.js';
import { getAvailableJobIds } from '../../data/jobs.js';
import { RESOURCES } from '../../data/resources.js';
import type { ResourceEntry, ResourceEnum } from '../../data/resources.js';
import { formatNumber } from '../../utils/formatNumber.js';
import Dialog from '../ui/Dialog.js';
import NetProductivity, { getJobStatFactors } from './NetProductivity.js';
import { getChallenge } from '../../data/challenges.js';
import { AETHER_DESCRIPTION, POPULATION_DESCRIPTION, getPopulationMechanics, resourceRateSections } from './ResourceTooltips.js';

/**
 * The resource a tab target shows a rate for. The population and the aether
 * are not resources and have none; the influences' tab shows World Influence.
 */
const resourceOf = (target: ResourceTabTarget): ResourceEnum | undefined => {
  if (target === 'population' || target === 'aether') {return undefined;}

  return target === 'influence' ? 'world_influence' : target;
};

const DetailsBody: Component<{ target: ResourceTabTarget }> = (props) => {
  const gameState = getGameState();
  const resource = createMemo(() => resourceOf(props.target));
  const entry = () => {
    const key = resource();

    return key === undefined ? undefined : RESOURCES[key] as ResourceEntry;
  };
  const description = () => {
    if (props.target === 'population') {return POPULATION_DESCRIPTION;}
    if (props.target === 'aether') {return AETHER_DESCRIPTION;}

    return entry()?.description;
  };
  const mechanics = () => (props.target === 'population'
    ? getPopulationMechanics(gameState.getPopulation(), (gameState.state.prestige.purchases['birth_policy_preserved'] ?? 0) > 0)
    : entry()?.mechanics ?? []);

  const birthsStopped = () => props.target === 'population'
    && !!getChallenge(gameState.getActiveChallengeId() ?? '')?.rules.noBirths;

  // The boosts of the resource's dedicated job (the def's `production`), once
  // the player has it. Other producers, such as settlers, are only in the rate.
  const producer = createMemo(() => {
    const key = resource();
    const jobId = key === undefined ? undefined : RESOURCES[key].production;
    if (key === undefined || !jobId) {return undefined;}
    if (getAvailableJobIds(gameState.getBuildingCounts(), gameState.state.researchedTechnologies, [jobId]).length === 0) {return undefined;}
    const job = gameState.getJobs()[jobId];
    const basePerTick = job?.production[key];

    return job && basePerTick ? { job, key, basePerTick } : undefined;
  });

  // The engine's breakdown is not reactive, so follow the clock, the rate and
  // the stock.
  const sections = createMemo(() => {
    const key = resource();
    if (key === undefined) {return [];}
    void gameState.state.gameTime;
    void gameState.state.resources[key];

    return resourceRateSections(key, gameState.getResourceRates()[key], producer()?.job.name);
  });

  return (
    <div class="tooltip-city-item">
      <div class="tooltip-description">{description()}</div>
      <Show when={mechanics().length > 0}>
        <div class="tooltip-divider" />
        <For each={mechanics()}>
          {(note) => (
            <div class="tooltip-description">
              <Show when={birthsStopped()} fallback={note}><s>{note}</s></Show>
            </div>
          )}
        </For>
        <Show when={birthsStopped()}>
          {/* TODO BRIAN */}
          <div class="tooltip-description">Cloned Population Challenge (CPC) restricts this.</div>
        </Show>
      </Show>
      <Show when={resource()}>
        {(key) => (
          <>
            <div class="tooltip-divider" />
            <div>Rate/s: {formatNumber(gameState.getResourceRates()[key()])}</div>
          </>
        )}
      </Show>
      <Show when={producer()}>
        {(source) => (
          <>
            <div class="tooltip-divider" />
            <div class="tooltip-stat">{source().job.name}</div>
            <NetProductivity
              resource={source().key}
              basePerTick={source().basePerTick}
              factors={[
                ...getJobStatFactors(source().job.id, source().job.species, gameState.state),
                ...gameState.gameEngine.getJobProductionFactors(source().job.id, source().key),
              ]}
            />
          </>
        )}
      </Show>
      <For each={sections()}>
        {(section) => (
          <>
            <div class="tooltip-divider" />
            {section}
          </>
        )}
      </For>
    </div>
  );
};

/** The dialog explaining a resource tab target. */
export const ResourceDetailsDialog: Component<{ target: ResourceTabTarget; open: boolean; onClose: () => void }> = (props) => (
  <Dialog open={props.open} onClose={() => props.onClose()} title={getResourceTabName(props.target)}>
    <DetailsBody target={props.target} />
  </Dialog>
);

/** The resource tab's Details button and the dialog it opens. */
const ResourceDetails: Component<{ target: ResourceTabTarget }> = (props) => {
  const [open, setOpen] = createSignal(false);

  return (
    <>
      <button
        class="info-button"
        type="button"
        aria-label={`About ${getResourceTabName(props.target)}`}
        onClick={() => setOpen(true)}
      >
        Details
      </button>
      <ResourceDetailsDialog target={props.target} open={open()} onClose={() => setOpen(false)} />
    </>
  );
};

export default ResourceDetails;
