import { For, Show, createMemo, createSignal } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { getCurrentBreakpoint } from '../../hooks/useBreakpoint.js';
import { formatNumber } from '../../utils/formatNumber.js';
import Dialog from '../ui/Dialog.js';
import Tooltip from '../ui/Tooltip.js';
import { STAT_LABELS } from '../../data/species.js';
import { AUTO_CLONE_FOOD_RESERVE } from '../../systems/population.js';
import type { StatName } from '../../data/species.js';
import { ResourceDetailsDialog } from './ResourceDetails.js';

const TITLE = 'Cloning Vats';
/** The most species side by side in one block of the comparison. */
const SPECIES_PER_NARROW_BLOCK = 3;
const SPECIES_PER_WIDE_BLOCK = 6;

const SUMMARY = 'Use your biomaterial - well, food - to immediately create some population to work your village.';
// TODO BRIAN
const AUTO_CLONE_LABEL = `Clone automatically while at least ${AUTO_CLONE_FOOD_RESERVE * 100}% of food storage would be left over`;
const BLOCK_REASONS = {
  housing: 'Your housing is full.',
  food: 'You don\'t have enough food.',
};

/** The tooltip both Cloning Vats buttons share. */
const ButtonTooltip: Component = () => (
  <div class="tooltip-city-item">
    <div class="tooltip-city-title">{TITLE}</div>
    <div class="tooltip-divider" />
    <div class="tooltip-description">{SUMMARY}</div>
  </div>
);

/** The dialog's opening words, with a link to how the population grows by itself. */
const Explainer: Component<{ onShowPopulation: () => void }> = (props) => {
  const showPopulation = (event: Event) => {
    event.preventDefault();
    props.onShowPopulation();
  };

  return (
    <div class="tooltip-description">
      Your vats can grow a new person from the DNA samples you started this village with, with food from your silos, provided you have housing for them. While your people will, uhhh...<a class="dialog-link" href="#population-details" onClick={showPopulation}>"find a way" to take care of this themselves given time 🔗</a>, you are a man of SCIENCE and science demands progress, not patience.
    </div>
  );
};

/**
 * The species side by side: each one's count before and after a clone, its
 * Clone button and its current stats. Only the stats the avatar knows of are
 * listed, and the highest value of each is marked when there is more than one
 * species to compare. Species past what fits across go in further blocks
 * below, each as wide as the first so the columns line up; the highest value
 * is over every species, whichever block it is in.
 */
const SpeciesTable: Component<{ ids: string[]; disabled: boolean }> = (props) => {
  const gameState = getGameState();
  const species = (id: string) => gameState.state.species[id];
  const stat = (id: string, name: StatName): number => species(id)?.stats[name] ?? 0;
  const isBest = (id: string, name: StatName): boolean =>
    props.ids.length > 1 && stat(id, name) === Math.max(...props.ids.map((other) => stat(other, name)));

  const perBlock = () => (getCurrentBreakpoint() === 'mobile' ? SPECIES_PER_NARROW_BLOCK : SPECIES_PER_WIDE_BLOCK);
  const columns = () => Math.min(perBlock(), props.ids.length);
  const blocks = createMemo(() => Array.from(
    { length: Math.ceil(props.ids.length / perBlock()) },
    (_, index) => props.ids.slice(index * perBlock(), (index + 1) * perBlock()),
  ));

  const block = (ids: string[]) => (
    <table class="clone-table">
      <colgroup>
        <col class="clone-stat-column" />
        <For each={Array.from({ length: columns() })}>{() => <col />}</For>
      </colgroup>
      <thead>
        <tr>
          <td />
          <For each={ids}>
            {(id) => (
              <th scope="col">
                <div class="clone-name">{species(id)?.name}</div>
                <div class="clone-count">{species(id)?.count} → {(species(id)?.count ?? 0) + 1}</div>
              </th>
            )}
          </For>
        </tr>
        <tr>
          <td />
          <For each={ids}>
            {(id) => (
              <td>
                <button
                  class="action-button"
                  type="button"
                  aria-label={`Clone ${species(id)?.name}`}
                  disabled={props.disabled}
                  onClick={() => gameState.cloneLife(id)}
                >
                  Clone
                </button>
              </td>
            )}
          </For>
        </tr>
      </thead>
      <tbody>
        <tr>
          {/* Spans into the first species column, which is empty in this row. */}
          <th scope="rowgroup" colspan={2}>CURRENT STATS</th>
        </tr>
        <For each={gameState.getOfferedLineageStats()}>
          {(name) => (
            <tr>
              <th scope="row">{STAT_LABELS[name]}</th>
              <For each={ids}>
                {(id) => (
                  <td class={isBest(id, name) ? 'clone-best' : ''}>
                    <span class="clone-value">
                      {Math.round(stat(id, name))}
                      <Show when={isBest(id, name)}>
                        <span class="clone-star" aria-hidden="true">★</span>
                        <span class="sr-only"> best</span>
                      </Show>
                    </span>
                  </td>
                )}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  );

  return (
    <div class={columns() > SPECIES_PER_NARROW_BLOCK ? 'clone-blocks clone-blocks-wide' : 'clone-blocks'}>
      <For each={blocks()}>{(ids) => block(ids)}</For>
    </div>
  );
};

/** The explainer, the food cost and the table of species that can be cloned. */
const CloneDialog: Component<{ open: boolean; onClose: () => void }> = (props) => {
  const gameState = getGameState();
  const cost = createMemo(() => gameState.getCloneCost());
  const block = createMemo(() => gameState.getCloneBlock());
  const species = createMemo(() => gameState.getCloneableSpecies());
  const [populationShown, setPopulationShown] = createSignal(false);

  return (
    <>
    <Dialog open={props.open} onClose={() => props.onClose()} title={TITLE} panelId="clone-dialog">
      <Explainer onShowPopulation={() => setPopulationShown(true)} />
      <div class="dialog-divider" />
      <div class="dialog-row">
        <span class="dialog-label">Cost</span>
        <span class="dialog-value">{formatNumber(cost())} food</span>
      </div>
      <div class="dialog-row">
        <span class="dialog-label">Food stored</span>
        <span class="dialog-value">{formatNumber(gameState.state.resources.food)}</span>
      </div>
      <div class="dialog-row">
        <span class="dialog-label">Population</span>
        <span class="dialog-value">{gameState.getPopulation()} / {gameState.getPopulationCapacity()}</span>
      </div>
      <Show when={block()}>
        {(reason) => <p class="rebirth-hint">{BLOCK_REASONS[reason()]}</p>}
      </Show>
      <Show when={gameState.isAutoCloneUnlocked()}>
        <label class="clone-auto">
          <input
            class="settings-checkbox"
            type="checkbox"
            checked={gameState.getSettings().autoClone}
            onChange={(event) => gameState.setAutoClone(event.currentTarget.checked)}
          />
          <span>{AUTO_CLONE_LABEL}</span>
        </label>
      </Show>
      <SpeciesTable ids={species()} disabled={block() !== null} />
    </Dialog>
    <ResourceDetailsDialog target="population" open={populationShown()} onClose={() => setPopulationShown(false)} />
    </>
  );
};

/** The Cloning Vats button and its dialog, on the population resource tab's heading. */
export const CloneLifeHeadingButton: Component = () => {
  const [open, setOpen] = createSignal(false);

  return (
    <>
      <Tooltip content={<ButtonTooltip />} placement="top">
        <button class="info-button" type="button" onClick={() => setOpen(true)}>{TITLE}</button>
      </Tooltip>
      <CloneDialog open={open()} onClose={() => setOpen(false)} />
    </>
  );
};

/** The Cloning Vats button and its dialog, in the City Center's own section. */
export const CloneLifeCityButton: Component = () => {
  const gameState = getGameState();
  const [open, setOpen] = createSignal(false);

  return (
    <>
      <Tooltip content={<ButtonTooltip />} placement="top">
        <button class="city-source-btn" type="button" onClick={() => setOpen(true)}>
          <span class="city-source-name">{TITLE}</span>
          <span class="city-source-value">{formatNumber(gameState.getCloneCost())} food</span>
        </button>
      </Tooltip>
      <CloneDialog open={open()} onClose={() => setOpen(false)} />
    </>
  );
};
