import { For } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { BOOSTABLE_DISTRICTS, parseBoostableDistrict } from '../../data/mana.js';

/**
 * The label and select for the district a new loop resets the shamans'
 * fallback to, shared by Settings and the shaman's wrench dialog.
 */
const ShamanNextLoopSelect: Component<{ id: string }> = (props) => {
  const gameState = getGameState();

  return (
    <>
      <label class="settings-label" for={props.id}>
        At the start of the next loop, boost:
      </label>
      <select
        id={props.id}
        class="settings-select"
        value={gameState.getShamanAttunement().nextLoopFallbackDistrict ?? ''}
        onChange={(event) => {
          const value = event.currentTarget.value;
          const district = value === '' ? undefined : parseBoostableDistrict(value);

          gameState.setShamanAttunement({ nextLoopFallbackDistrict: district });
        }}
      >
        <option value="">Keep this loop's choice</option>
        <For each={BOOSTABLE_DISTRICTS}>
          {(district) => <option value={district}>{district}</option>}
        </For>
      </select>
    </>
  );
};

export default ShamanNextLoopSelect;
