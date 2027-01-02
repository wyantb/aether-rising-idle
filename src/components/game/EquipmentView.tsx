import { For, Show } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { EQUIPMENT, getEquipment, getEquipmentCost } from '../../data/equipment.js';
import type { EquipmentEffect } from '../../data/equipment.js';
import { RESOURCES } from '../../data/resources.js';

/** One line describing an equipment effect, derived from its data. */
const describeEffect = (effect: EquipmentEffect): string => {
  switch (effect.kind) {
    case 'resourceProduction':
      return `+${Math.round(effect.bonus * 100)}% ${RESOURCES[effect.resource].name} production`;
    case 'aetherPulse':
      return `+${effect.amount} aether per world pulse`;
    case 'aetherHalfLife':
      return `+${effect.seconds} s aether half-life`;
  }
};

interface EquipmentViewProps {
  /**
   * Offer every equipment with `<` and `>` buttons to move
   * Blessings onto it (the time travel confirm screen). Without it the view
   * lists the equipment this world wears.
   */
  allocatable?: boolean;
}

/**
 * The equipment the avatar holds, as standard Faith buy rows.
 *
 * Shared by the info dialog's Equipment tab and the time travel confirm
 * screen's Influence Equipment tab.
 */
const EquipmentView: Component<EquipmentViewProps> = (props) => {
  const gameState = getGameState();
  const owned = (): Record<string, number> => gameState.getOwnedEquipment();
  const ids = (): string[] => props.allocatable
    ? Object.keys(EQUIPMENT).filter((id) => (getEquipment(id)?.requiresSkills ?? []).every((skill) => gameState.hasSkill(skill)))
    : Object.entries(owned()).filter(([, count]) => count > 0).map(([id]) => id);
  // The allocation controls already show the count, so only the list of worn equipment prefixes it.
  const stacked = (id: string): boolean => !props.allocatable && (owned()[id] ?? 0) > 1;

  return (
    <div class="equipment-view">
      <p class="rebirth-hint">
        All equipment requires Blessings and lasts one loop.
        <Show when={props.allocatable}>
          {' '}{gameState.getUnallocatedBlessings()} unallocated.
        </Show>
      </p>
      <Show
        when={ids().length > 0}
        fallback={<p class="rebirth-hint">No equipment is available for your people to use.</p>}
      >
        <div class="faith-buy-list">
          <For each={ids()}>
            {(id) => (
              <div class="faith-buy-row">
                <div class="faith-buy-info">
                  <span class="faith-buy-name">
                    <Show when={stacked(id)}>({owned()[id]}x) </Show>
                    {getEquipment(id)?.name ?? id}
                  </span>
                  <Show when={props.allocatable}>
                    <span class="faith-buy-owned">{getEquipmentCost(id)} {getEquipmentCost(id) === 1 ? 'Blessing' : 'Blessings'} each</span>
                  </Show>
                  <span class="faith-buy-desc">{getEquipment(id)?.description}</span>
                  <For each={getEquipment(id)?.effects ?? []}>
                    {(effect) => (
                      <span class="faith-buy-owned">
                        {describeEffect(effect)}
                        <Show when={stacked(id)}> each</Show>
                      </span>
                    )}
                  </For>
                </div>
                <Show when={props.allocatable}>
                  <div class="race-controls">
                    <button
                      class="race-btn"
                      type="button"
                      disabled={(owned()[id] ?? 0) <= 0}
                      onClick={() => gameState.setEquipmentAllocation(id, (owned()[id] ?? 0) - 1)}
                    >
                      {'‹'}
                    </button>
                    <span class="race-count">{owned()[id] ?? 0}</span>
                    <button
                      class="race-btn"
                      type="button"
                      disabled={gameState.getUnallocatedBlessings() < getEquipmentCost(id) || (owned()[id] ?? 0) >= (getEquipment(id)?.maxCount ?? Infinity)}
                      onClick={() => gameState.setEquipmentAllocation(id, (owned()[id] ?? 0) + 1)}
                    >
                      {'›'}
                    </button>
                  </div>
                </Show>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
};

export default EquipmentView;
