import { For } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { getGameState } from '../../hooks/useGameState.js';
import { formatExact, formatNumber } from '../../utils/formatNumber.js';
import { timeToEmpty, timeToFull, formatTime } from '../../utils/formatTimeToAfford.js';
import { RESOURCES } from '../../data/resources.js';
import type { ResourceEnum, CappedResource } from '../../data/resources.js';
import { GROWTH_INTERVAL_TICKS, MEDICINE_GROWTH_INTERVAL_TICKS, getBirthChance } from '../../systems/population.js';
import { TICKS_PER_SECOND } from '../../systems/ticks.js';

/**
 * The tooltip content of a resource, shared by the resource list rows and the
 * resource grid cells: the amount with its storage breakdown, and the rate
 * with its producers, consumers, multipliers, stall and time to full or empty.
 */

/** A capped resource's key as a `CappedResource`; undefined for one without storage. */
const cappedKeyOf = (key: ResourceEnum): CappedResource | undefined =>
  RESOURCES[key].capped ? key as CappedResource : undefined;

/** The resource's live stall entry, when the engine flags a production stall. */
export const getStall = (key: ResourceEnum) =>
  getGameState().getProductionStalls().find((entry) => entry.resource === key);

/**
 * The amount held. World Influence is derived (the live sum of the four
 * influences, never stored), so the component leaves are read from the
 * reactive store to keep the counter updating each tick.
 */
export const resourceAmount = (key: ResourceEnum): number => {
  const r = getGameState().getResources();
  if (key === 'world_influence') {
    return r.cultural_influence + r.production_influence + r.scientific_influence + r.aetheric_influence;
  }

  return r[key];
};

/** True when a capped resource sits at its storage cap. */
export const isResourceAtCap = (key: ResourceEnum): boolean => {
  const cappedKey = cappedKeyOf(key);

  return cappedKey !== undefined && resourceAmount(key) >= getGameState().getMaxStorage(cappedKey);
};

export const resourceAmountTooltip = (key: ResourceEnum): JSX.Element => {
  const gameState = getGameState();
  const cappedKey = cappedKeyOf(key);
  if (!cappedKey) {
    return formatExact(resourceAmount(key));
  }

  const cap = gameState.getMaxStorage(cappedKey);
  const breakdown = gameState.getStorageBreakdown(cappedKey);

  return (
    <div>
      <div>
        {formatExact(resourceAmount(key))} / {formatExact(cap)}
      </div>
      <div class="tooltip-divider" />
      <div class="tooltip-storage-header">Storage</div>
      <For each={breakdown.filter((entry) => entry.percent === undefined)}>
        {(entry) => (
          <div class="tooltip-storage-line">
            +{formatExact(entry.value)} from {entry.label.toLowerCase()}
          </div>
        )}
      </For>
      <For each={breakdown.filter((entry) => entry.percent !== undefined)}>
        {(entry) => (
          <>
            <div class="tooltip-divider" />
            <div class="tooltip-storage-line">
              +{formatExact(entry.value)} from {entry.label.toLowerCase()} (+{entry.percent}%)
            </div>
          </>
        )}
      </For>
    </div>
  );
};
/**
 * The sections of a resource's rate that follow the rate itself: producers,
 * consumers, multipliers, influence contributions, stall and time to full or
 * empty. The rate tooltip and the details dialog both list them, each placing
 * its own dividers; empty sections are left out. The producers are left out
 * too when the only one is `soleProducerShown`, a job the caller already
 * describes.
 */
export const resourceRateSections = (
  key: ResourceEnum,
  rate: number,
  soleProducerShown?: string,
): JSX.Element[] => {
  const gameState = getGameState();
  const cappedKey = cappedKeyOf(key);
  const parts: JSX.Element[] = [];

  const breakdown = gameState.getResourceBreakdown(key);

  const repeatsShownJob = breakdown.producers.length === 1 && breakdown.producers[0]!.label === soleProducerShown;
  if (breakdown.producers.length > 0 && !repeatsShownJob) {
    parts.push(
      <>
        <div class="tooltip-storage-header">Producing</div>
        <For each={breakdown.producers}>
          {(entry) => (
            <div class="tooltip-storage-line">
              {entry.label}: +{formatNumber(entry.value)}/s
            </div>
          )}
        </For>
      </>,
    );
  }

  if (breakdown.consumers.length > 0) {
    parts.push(
      <>
        <div class="tooltip-storage-header">Consuming</div>
        <For each={breakdown.consumers}>
          {(entry) => (
            <div class="tooltip-storage-line">
              {entry.label}: -{formatNumber(entry.value)}/s
            </div>
          )}
        </For>
      </>,
    );
  }

  if (breakdown.multipliers.length > 0) {
    parts.push(
      <>
        <div class="tooltip-storage-header">Multipliers</div>
        <For each={breakdown.multipliers}>
          {(entry) => (
            <div class="tooltip-storage-line">
              {entry.label}: ×{formatNumber(entry.value)}
            </div>
          )}
        </For>
      </>,
    );
  }

  // Accrued influence resources (cultural / production / scientific / aetheric): a
  // per-source breakdown of what feeds this component of World Influence.
  // world_influence is derived and returns no breakdown.
  const influenceSources = gameState.getInfluenceBreakdown(key);
  if (influenceSources.length > 0) {
    parts.push(
      <>
        <div class="tooltip-storage-header">Contributions</div>
        <For each={influenceSources}>
          {(entry) => (
            <div class="tooltip-storage-line">
              {entry.label}: +{formatNumber(entry.value)}/s
            </div>
          )}
        </For>
      </>,
    );
  }

  const currentStall = getStall(key);
  if (currentStall) {
    const message = currentStall.kind === 'input'
      ? `In short supply for ${Math.floor(currentStall.seconds)}s: ${currentStall.jobs.join(', ')} cannot get enough.`
      : `No production for ${Math.floor(currentStall.seconds)}s: ${currentStall.jobs.join(', ')} waiting on inputs.`;
    parts.push(<div class="tooltip-storage-line">{message}</div>);
  }

  if (cappedKey) {
    const amount = gameState.getResources()[key];
    const maxStorage = gameState.getMaxStorage(cappedKey);
    if (rate < 0) {
      // Draining: count down to empty. At or below zero (food can go
      // negative on purpose) there is nothing left to count, so no line.
      const tte = timeToEmpty(amount, rate);
      if (tte !== undefined) {
        parts.push(<div>Time to empty: {formatTime(tte)}</div>);
      }
    } else {
      const ttf = timeToFull(amount, maxStorage, rate);
      parts.push(<div>Time to full: {formatTime(ttf ?? 0)}</div>);
    }
  }

  return parts;
};

export const resourceRateTooltip = (key: ResourceEnum, rate: number): JSX.Element => (
  <>
    {isResourceAtCap(key)
      ? <div>Capped; contributing to influence instead.</div>
      : <div>Changes by {formatNumber(rate)} per second.</div>}
    <For each={resourceRateSections(key, rate)}>
      {(section) => (
        <>
          <div class="tooltip-divider" />
          {section}
        </>
      )}
    </For>
  </>
);

/** What the population row and cell describe. */
export const POPULATION_DESCRIPTION = 'Your people. Assign them to jobs to produce resources and grow the civilization.';

/**
 * What the population does that is not obvious, for its details dialog. The
 * birth chance is the one at this population. With Birth Policy: Preserved,
 * the newborn's species is not random.
 */
export const getPopulationMechanics = (population: number, birthsPreserveMix: boolean): readonly string[] => {
  const percent = Math.round(getBirthChance(population) * 100);
  // "an 80% chance": the eighties are the only reachable chances said with a vowel.
  const article = percent >= 80 && percent < 90 ? 'an' : 'a';
  const speciesRule = birthsPreserveMix
    ? 'Each auto-birthed population goes to whichever species is furthest below its % of the lives you started out the loop with.'
    : 'The species chosen is random, with the % each species is born based on the initial ratio of each species you started out the loop with.';

  return [
    `New population has ${article} ${percent}% chance of being born every ${GROWTH_INTERVAL_TICKS / TICKS_PER_SECOND} seconds (${MEDICINE_GROWTH_INTERVAL_TICKS / TICKS_PER_SECOND} with Medicine), while you have room in your housing and more than 0 food in storage. ${speciesRule}`,
  ];
};

/** What the aether is, for its counter and its details dialog. */
export const AETHER_DESCRIPTION = 'The latent aether infusing the air around your village. Pulses of it drift in, and it fades again; shamans and other mages can make use of it.';

/** What the Faith Power row and cell describe. */
export const FAITH_POWER_DESCRIPTION = 'Your people\'s faith in you; the truest power. It courses through you; you\'ll find many uses for it in this dangerous universe.';

/** The population's count against its capacity, the species and the housing behind the capacity. */
export const populationTooltip = (): JSX.Element => {
  const gameState = getGameState();

  return (
    <div>
      <div>{gameState.getPopulation()} / {gameState.getPopulationCapacity()}</div>
      <div class="tooltip-divider" />
      <For each={Object.entries(gameState.state.species).filter(([, species]) => species.count > 0)}>
        {(entry) => (
          <div class="tooltip-storage-line">{entry[1].name}: {entry[1].count}</div>
        )}
      </For>
      <div class="tooltip-divider" />
      <div class="tooltip-storage-header">Housing</div>
      <For each={gameState.getHousingBreakdown()}>
        {(entry) => (
          <div class="tooltip-storage-line">
            {entry.value < 0 ? '−' : '+'}{formatExact(Math.abs(entry.value))} from {entry.label.toLowerCase()}
          </div>
        )}
      </For>
    </div>
  );
};
