import { createMemo, For, Show } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import Tooltip from '../ui/Tooltip.js';
import {
  getBuildingScaledCost,
  getBuildingType,
  getBuildingDisplayName,
  getEffectiveStorageBonus,
  buildingRelevantToResource,
} from '../../data/buildings.js';
import type { BuildingType } from '../../data/buildings.js';
import type { Resource } from '../../types/worldState.js';
import { getFocusedResource } from '../../hooks/useResourceFocus.js';
import { timeToIncome, timeToAvailable, biggestBlocker, formatTime } from '../../utils/formatTimeToAfford.js';
import { formatExact } from '../../utils/formatNumber.js';
import type { PerCopyStorageRange } from '../../systems/engineLogic.js';
import SteamParticles from './SteamParticles.js';
import DivineParticles from './DivineParticles.js';
import { BUILDING_JOB_MAP } from '../../data/jobs.js';
import { RESOURCE_DISPLAY_ORDER, RESOURCES, type ResourceEnum } from '../../data/resources.js';

const resourceNames = (keys: ResourceEnum[]): string =>
  keys.map((key) => RESOURCES[key].name.toLowerCase()).join(', ');

const shedStorageText = ({ min, max, boost }: PerCopyStorageRange): string => {
  const amounts = min.amount === max.amount
    ? `Per shed, boosts ${resourceNames(min.resources)} storage caps by ${formatExact(max.amount)}.`
    : `Per shed, boosts storage caps by between ${formatExact(min.amount)} (${resourceNames(min.resources.slice(0, 1))}) and ${formatExact(max.amount)} (${resourceNames(max.resources.slice(0, 1))}).`;
  if (boost === 1) {
    return amounts;
  }

  return `${amounts}\n\nThese amounts already include Pottery Studios' ${formatExact(boost)}x boost.`;
};

/**
 * One building's build button and its tooltip. The Buildings tab lists these
 * grouped by district; the resource tab lists the ones that house a
 * resource's jobs. In the building queue list (`queueIndex` set) the button
 * shows its place in the queue and a click takes the entry off the queue.
 */
const BuildingButton: Component<{ type: BuildingType; queueIndex?: number }> = (props) => {
  const gameState = getGameState();

  const resources = () => gameState.getResources();
  const rates = () => gameState.getResourceRates();

  const canAfford = (cost: Partial<Resource>): boolean => {
    const res = resources();

    return Object.entries(cost).every(
      ([key, value]) => (value ?? 0) <= 0 || (value ?? 0) <= (res[key as keyof Resource] ?? 0),
    );
  };

  const buildBuilding = (buildingId: string) => {
    gameState.buildBuilding(buildingId);
  };

  const count = () => gameState.getBuildingCounts()[props.type.id] ?? 0;
  const inQueue = () => props.queueIndex !== undefined;
  // A queued copy is priced as the copy it will be: after the copies built and
  // the copies of the same building queued ahead of it.
  const copiesAhead = () => (props.queueIndex === undefined
    ? 0
    : gameState.getBuildingQueue().slice(0, props.queueIndex).filter((id) => id === props.type.id).length);
  // The stocks change every tick, but what the button shows rarely does, so
  // the answers are memos: their readers re-run only when an answer changes.
  const researchedTechs = gameState.getResearchedSet;
  const scaledCost = createMemo(() => getBuildingScaledCost(
    props.type,
    count() + copiesAhead(),
    researchedTechs(),
  ));
  const affordable = createMemo(() => canAfford(scaledCost()));
  // Market and Caravanserai require friendly outsider
  // villages: each friendly village allows one more.
  const villageGated = () => gameState.isVillageGatedBuilding(props.type.id);
  const buildRemaining = () => gameState.getVillageGatedBuildRemaining(props.type.id);
  const villageBlocked = () => villageGated() && buildRemaining() <= 0;
  const friendlyCount = () => gameState.getFriendlyVillageCount();
  // Some buildings have a hard cap on copies, raised by
  // tech (the shed: 10/15/20 by reinforcement tier).
  const capRemaining = () => gameState.getBuildingBuildRemaining(props.type.id);
  const capBlocked = () => capRemaining() <= 0;
  const capReachedText = () => {
    const tech = gameState.getNextBuildingCapTechName(props.type.id);

    return tech === null ? 'Building limit reached.' : `Building limit reached. Research ${tech} higher to raise the limit.`;
  };
  const canBuild = createMemo(() => affordable() && !villageBlocked() && !capBlocked());
  // Building Queue: a building that cannot be built right now goes on the queue.
  const queueable = createMemo(() => !inQueue() && !canBuild() && gameState.canQueueBuilding(props.type.id));
  const overCap = createMemo(() => props.queueIndex !== undefined && gameState.isQueuedBuildingOverCap(props.queueIndex));
  const onClick = () => {
    if (props.queueIndex !== undefined) {
      gameState.dequeueBuilding(props.queueIndex);
    } else if (canBuild()) {
      buildBuilding(props.type.id);
    } else if (queueable()) {
      gameState.queueBuilding(props.type.id);
    }
  };

  // A copy whose cost for some capped resource exceeds that
  // resource's storage cap can never be paid for. The copy in
  // question is the one a click would add (or, in the queue,
  // this entry). A copy limit or village gate is not a storage
  // matter.
  const storageBlocked = createMemo(() => {
    if (props.queueIndex !== undefined) { return overCap(); }
    if (canBuild() || villageBlocked() || capBlocked()) { return false; }

    return gameState.isNextBuildingCopyOverCap(props.type.id);
  });
  const queuedCopies = () => gameState.getBuildingQueue().filter((id) => id === props.type.id).length;
  const countLabel = () => (queuedCopies() === 0 ? `${count()}` : `${count()} / ${count() + queuedCopies()}`);

  // The resource-focus highlight: when the player hovers
  // a resource row, a building button is highlighted if
  // it stores that resource or its mapped job produces
  // it. Reads the shared focus signal so it updates the
  // instant the hover changes.
  const focused = () => getFocusedResource();
  const isFocused = () => {
    const key = focused();
    if (key === null) { return false; }

    return buildingRelevantToResource(props.type, key, researchedTechs());
  };
  // A building whose job the steam engineers are powering shows steam on
  // both sides of its name.
  const steamPowered = () => {
    const jobId = BUILDING_JOB_MAP[props.type.id as keyof typeof BUILDING_JOB_MAP];

    return jobId !== undefined && gameState.isJobSteamPowered(jobId);
  };
  // A building whose job holds a temple boost slot shows divine light from
  // the button's upper-left corner, like a faith tech card; steam keeps its
  // slots either side of the name.
  const templeBoosted = () => {
    const jobId = BUILDING_JOB_MAP[props.type.id as keyof typeof BUILDING_JOB_MAP];

    return jobId !== undefined && gameState.isJobTempleBoosted(jobId);
  };
  const btnClass = () => {
    const classes = ['building-btn'];
    if (!canBuild()) { classes.push('building-btn-unaffordable'); }
    if (inQueue()) { classes.push('building-btn-queued'); }
    if (overCap()) { classes.push('building-btn-over-cap'); }
    if (isFocused()) { classes.push('building-btn-focused'); }
    if (steamPowered()) { classes.push('building-btn-steam'); }

    return classes.join(' ');
  };

  return (
    <Tooltip
      content={
        <div class="tooltip-building">
          <div class="tooltip-description">{props.type.description}</div>
          <div class="tooltip-divider" />
          <div class="tooltip-costs">
            <For each={RESOURCE_DISPLAY_ORDER.filter((key) => (scaledCost()[key] ?? 0) > 0)}>
              {(key) => {
                const value = scaledCost()[key] ?? 0;
                const res = resources();
                const affordableKey = res[key] !== undefined ? (res[key as keyof Resource] as number) >= value : true;
                const unaffordable = !affordable() && !affordableKey;
                const label = RESOURCES[key].name;
                const blocker = () => biggestBlocker(scaledCost(), rates(), resources()) === key;

                return (
                  <span class={`cost ${unaffordable ? 'cost-unaffordable' : ''}`}>
                    {value} {label}{unaffordable && blocker() ? ' (!)' : ''}
                  </span>
                );
              }}
            </For>
          </div>
          {/* The shed stores too many resources to list, so it gets one line. */}
          <Show when={props.type.id === 'shed' && gameState.getPerCopyStorageRange(props.type.id)}>
            {(range) => (
              <>
                <div class="tooltip-divider" />
                <div class="tooltip-storage">{shedStorageText(range())}</div>
              </>
            )}
          </Show>
          <Show when={props.type.id !== 'shed' && getEffectiveStorageBonus(props.type, researchedTechs())}>
            {(bonus) => {
              const entries = Object.entries(bonus())
                .filter(([, v]) => v && (v as number) > 0) as [ResourceEnum, number][];
              if (entries.length === 0) {
                return null;
              }

              return (
                <>
                  <div class="tooltip-divider" />
                  <For each={entries}>
                    {([key, amount]) => (
                      <div class="tooltip-storage">+{amount} {RESOURCES[key].name} per building</div>
                    )}
                  </For>
                </>
              );
            }}
          </Show>
          <Show when={villageGated()}>
            <div class="tooltip-divider" />
            <div class="tooltip-requirement">
              {villageBlocked()
                ? `Requires a friendly outsider village to build (${friendlyCount()} friendly).`
                : `Friendly villages: ${friendlyCount()} — ${buildRemaining()} more can be built.`}
            </div>
          </Show>
          {/* The shed shows its building limit only once it is reached. */}
          <Show when={capRemaining() !== Number.POSITIVE_INFINITY && (props.type.id !== 'shed' || capBlocked())}>
            <div class="tooltip-divider" />
            <div class="tooltip-requirement">
              {capBlocked()
                ? (props.type.maxBuildingsFromBuilding
                  ? `Building limit reached. Build another ${getBuildingType(props.type.maxBuildingsFromBuilding!)?.name} to raise it.`
                  : capReachedText())
                : `Building limit: ${count()} / ${gameState.getBuildingCap(props.type.id)} (${capRemaining()} more can be built).`}
            </div>
          </Show>
          <Show when={props.type.id === 'shaman_hut'}>
            <div class="tooltip-divider" />
            <div class="tooltip-stat">
              {`Boosting: ${gameState.getShamanBoost().district} (×${gameState.getShamanBoost().boost.toFixed(2)})`}
            </div>
          </Show>
          <div class="tooltip-divider" />
          <div class="tooltip-time">To buy at current income: {formatTime(timeToIncome(scaledCost(), rates()) ?? 0)}</div>
          <div class="tooltip-available">Available in: {canBuild() ? 'now' : (villageBlocked() ? 'needs a friendly village' : (capBlocked() ? 'at the building limit' : (formatTime(timeToAvailable(scaledCost(), rates(), resources()) ?? 0))))}</div>
          <Show when={storageBlocked()}>
            <div class="tooltip-requirement">Insufficient storage to build</div>
          </Show>
          <Show when={inQueue()}>
            <div class="tooltip-divider" />
            <div class="tooltip-requirement">Click to take this off the building queue.</div>
          </Show>
          <Show when={queueable()}>
            <div class="tooltip-divider" />
            <div class="tooltip-requirement">Click to add this to the building queue.</div>
          </Show>
        </div>
      }
      placement="top"
    >

      <button
        class={btnClass()}
        disabled={!inQueue() && !canBuild() && !queueable()}
        onClick={onClick}
      >
        <Show when={props.queueIndex !== undefined}>
          <span class="building-queue-badge">{(props.queueIndex ?? 0) + 1}</span>
        </Show>
        <Show when={templeBoosted()}>
          <span class="divine-corner">
            <DivineParticles radius={16} />
          </span>
        </Show>
        <Show when={steamPowered()}>
          <span class="steam-pill steam-pill-building">
            <SteamParticles radius={11} count={7} />
          </span>
        </Show>
        <span class="building-name">{getBuildingDisplayName(props.type, researchedTechs())}</span>
        <Show when={steamPowered()}>
          <span class="steam-pill steam-pill-building">
            <SteamParticles radius={11} count={7} />
          </span>
        </Show>
        <Show when={(count() > 0 || queuedCopies() > 0) && !inQueue()}>
          <span class="building-count">{countLabel()}</span>
        </Show>
        <Show when={storageBlocked()}>
          <span class="building-over-cap-badge" role="img" aria-label="Insufficient storage to build">✕</span>
        </Show>
      </button>
    </Tooltip>
  );
};

export default BuildingButton;
