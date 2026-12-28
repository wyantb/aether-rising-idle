import { For } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { BOOSTABLE_DISTRICTS, isBoostableDistrict } from '../../data/mana.js';

/**
 * The label and select for the district the shamans boost while no monument is
 * being built, shared by Settings and the shaman's wrench dialog.
 */
const ShamanFallbackSelect: Component<{ id: string }> = (props) => {
  const gameState = getGameState();

  return (
    <>
      <label class="settings-label" for={props.id}>
        When no monument is being built, boost:
      </label>
      <select
        id={props.id}
        class="settings-select"
        value={gameState.getShamanAttunement().fallbackDistrict}
        onChange={(event) => {
          const fallbackDistrict = event.currentTarget.value;

          if (isBoostableDistrict(fallbackDistrict)) {
            gameState.setShamanAttunement({ fallbackDistrict });
          }
        }}
      >
        <For each={BOOSTABLE_DISTRICTS}>
          {(district) => <option value={district}>{district}</option>}
        </For>
      </select>
    </>
  );
};

export default ShamanFallbackSelect;
