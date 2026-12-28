import { Show } from 'solid-js';
import type { Component } from 'solid-js';
import { createSignal } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import EquipmentView from './EquipmentView.js';
import { EQUIPMENT_SKILL_ID } from '../../data/equipment.js';
import { getAetherFloorCost } from '../../data/mana.js';
import SpeciesAllocation from './SpeciesAllocation.js';
import type { SpeciesAllocationState } from './SpeciesAllocation.js';

/**
 * The allocations made before a time travel: the species of the next village,
 * and, when the avatar has them, the Influence Equipment and Diffusing Aether
 * tabs. The Loop tab shows it, and so does the Challenge Loop dialog of a
 * challenge that keeps those assets, so both places share one allocation.
 */
const LoopAllocations: Component<{ allocation: SpeciesAllocationState }> = (props) => {
  const gameState = getGameState();
  const [confirmSection, setConfirmSection] = createSignal<'species' | 'equipment' | 'aether'>('species');
  const showEquipment = (): boolean =>
    gameState.hasSkill(EQUIPMENT_SKILL_ID) && confirmSection() === 'equipment';
  const hasAetherFloorSection = (): boolean => gameState.getAetherCrystals() > 0 || gameState.getPendingAetherFloor() > 0;
  const showAetherFloor = (): boolean => hasAetherFloorSection() && confirmSection() === 'aether';
  // The most floor up to `target` the crystals held can pay for.
  const furthestAffordableFloor = (target: number): number => {
    let floor = target;

    while (floor > 0 && getAetherFloorCost(floor) > gameState.getAetherCrystals()) {floor--;}

    return floor;
  };
  // The furthest floor the crystals held can pay for, searched upward from the pending floor.
  const maxAffordableFloor = (): number => {
    let floor = gameState.getPendingAetherFloor();

    while (getAetherFloorCost(floor + 1) <= gameState.getAetherCrystals()) {floor++;}

    return floor;
  };
  const crystalsLeft = (): number => gameState.getAetherCrystals() - getAetherFloorCost(gameState.getPendingAetherFloor());

  return (
    <>
      <Show when={gameState.hasSkill(EQUIPMENT_SKILL_ID) || hasAetherFloorSection()}>
        <div class="faith-tabs">
          <button
            class={`tab ${!showEquipment() && !showAetherFloor() ? 'active' : ''}`}
            type="button"
            onClick={() => setConfirmSection('species')}
          >
            Species
          </button>
          <button
            class={`tab ${showEquipment() ? 'active' : ''}`}
            id="blessed-equipment-tab"
            type="button"
            onClick={() => setConfirmSection('equipment')}
          >
            {/* TODO BRIAN: Claude-written copy, needs a flavor pass. */}
            Blessed Equipment ({gameState.getUnallocatedBlessings()})
          </button>
          <Show when={hasAetherFloorSection()}>
            <button
              class={`tab ${showAetherFloor() ? 'active' : ''}`}
              id="aether-floor-tab"
              type="button"
              onClick={() => setConfirmSection('aether')}
            >
              Diffusing Aether ({Math.floor(crystalsLeft())})
            </button>
          </Show>
        </div>
      </Show>
      <Show when={showEquipment()}>
        <EquipmentView allocatable />
        <Show when={gameState.isBlessingAvailable() || gameState.getBlessingsCompleted() > 0}>
          {/* TODO BRIAN: Claude-written copy, needs a flavor pass. */}
          <p class="rebirth-hint">
            Blessings channelled this loop: {gameState.getBlessingsCompleted()}. Each is ready to spend on equipment before you travel.
          </p>
        </Show>

      </Show>

      <Show when={showAetherFloor()}>
        {/* TODO BRIAN: Claude-written copy, needs a flavor pass. */}
        <div class="equipment-view">
          <p class="rebirth-hint">
            Spend aether crystals to settle aether into the next world: your pullers draw on the pool plus this floor. It holds for the first six hours of the loop, then diffuses away over about two weeks.
            The first five points cost 1 crystal each, the next five 4 each, then 9, 16 and so on, and past forty points each one costs more again.
          </p>
          <div class="faith-buy-row">
            <div class="faith-buy-info">
              <span class="faith-buy-name">Diffusing aether</span>
              <span class="faith-buy-owned">{Math.floor(gameState.getAetherCrystals())} crystals held, {Math.floor(crystalsLeft())} left after this</span>
              <span class="faith-buy-desc">Next point costs {getAetherFloorCost(gameState.getPendingAetherFloor() + 1) - getAetherFloorCost(gameState.getPendingAetherFloor())} crystals.</span>
            </div>
            <div class="race-controls">
              <button
                class="race-btn"
                type="button"
                disabled={gameState.getPendingAetherFloor() <= 0}
                onClick={() => gameState.setAetherFloor(0)}
                title="Clear"
                aria-label="Clear"
              >
                M
              </button>
              <button
                class="race-btn"
                type="button"
                disabled={gameState.getPendingAetherFloor() <= 0}
                onClick={() => gameState.setAetherFloor(Math.max(0, gameState.getPendingAetherFloor() - 5))}
              >
                {'«'}
              </button>
              <button
                class="race-btn"
                type="button"
                disabled={gameState.getPendingAetherFloor() <= 0}
                onClick={() => gameState.setAetherFloor(gameState.getPendingAetherFloor() - 1)}
              >
                {'‹'}
              </button>
              <span class="race-count">{gameState.getPendingAetherFloor()}</span>
              <button
                class="race-btn"
                type="button"
                disabled={getAetherFloorCost(gameState.getPendingAetherFloor() + 1) > gameState.getAetherCrystals()}
                onClick={() => gameState.setAetherFloor(gameState.getPendingAetherFloor() + 1)}
              >
                {'›'}
              </button>
              <button
                class="race-btn"
                type="button"
                disabled={getAetherFloorCost(gameState.getPendingAetherFloor() + 1) > gameState.getAetherCrystals()}
                onClick={() => gameState.setAetherFloor(furthestAffordableFloor(gameState.getPendingAetherFloor() + 5))}
              >
                {'»'}
              </button>
              <button
                class="race-btn"
                type="button"
                disabled={getAetherFloorCost(gameState.getPendingAetherFloor() + 1) > gameState.getAetherCrystals()}
                onClick={() => gameState.setAetherFloor(maxAffordableFloor())}
                title="Max"
                aria-label="Max"
              >
                M
              </button>
            </div>
          </div>
        </div>
      </Show>

      <Show when={!showEquipment() && !showAetherFloor()}>
        <SpeciesAllocation allocation={props.allocation} />
      </Show>
    </>
  );
};

export default LoopAllocations;
