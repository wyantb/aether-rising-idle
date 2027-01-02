import { For, Show, createMemo, createSignal } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { formatNumber } from '../../utils/formatNumber.js';
import Dialog from '../ui/Dialog.js';
import Tooltip from '../ui/Tooltip.js';
import { ResourceDetailsDialog } from './ResourceDetails.js';

const TITLE = 'Cloning Vats';

const SUMMARY = 'Use your biomaterial - well, food - to immediately create some population to work your village.';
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
      Your vats can grow a new person from the DNA samples you started this village with, fed from your food stores, provided you have housing for them. While your people will, uh...<a class="dialog-link" href="#population-details" onClick={showPopulation}>take care of this themselves given time 🔗</a>, you are a man of SCIENCE and science demands progress, not patience.
    </div>
  );
};

/** The explainer, the food cost and one clone button per species. */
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
      <div class="action-buttons">
        <For each={species()}>
          {(id) => (
            <button
              class="action-button"
              type="button"
              disabled={block() !== null}
              onClick={() => gameState.cloneLife(id)}
            >
              Clone {gameState.state.species[id]?.name} ({gameState.state.species[id]?.count})
            </button>
          )}
        </For>
      </div>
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
