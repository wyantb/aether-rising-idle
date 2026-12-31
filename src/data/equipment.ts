import type { ResourceEnum } from './resources.js';

/**
 * Equipment: per-loop gear the avatar carries into a new world.
 *
 * A piece of equipment is made of Blessings at the time travel
 * screen (see `game_design/rebirth.md`, Equipment) and lasts one loop: the
 * world it was made for wears it out, and it is not preserved into the next.
 *
 * An effect is data, so new gear reuses the same engine path. The kinds are
 * `resourceProduction` (a fractional bonus to every job's production of one
 * resource), `aetherPulse` (a flat addition to the base size of a world
 * aether pulse) and `aetherHalfLife` (a flat addition, in seconds, to the
 * half-life of the world aether pool). Owned copies of one equipment sum.
 */

export type EquipmentEffect =
  | { kind: 'resourceProduction'; resource: ResourceEnum; bonus: number }
  | { kind: 'aetherPulse'; amount: number }
  | { kind: 'aetherHalfLife'; seconds: number };

export interface EquipmentType {
  id: string;
  name: string;
  description: string;
  effects: readonly EquipmentEffect[];
  /** The most copies one world can wear. Omitted for no limit. */
  maxCount?: number;
  /** The Blessings one copy takes. Omitted for 1. */
  cost?: number;
  /** Skills the avatar must know before the equipment is offered. */
  requiresSkills?: readonly string[];
}

export const EQUIPMENT = {
  proto_diviners_staff: {
    id: 'proto_diviners_staff',
    name: 'Diviner\'s Staff',
    description: 'A manifestation of your will to seek, to know, to understand. First discovered while you were studying the influence converter the gnomes maintained, your frustration and people\'s faith coalesced into a gem. More aether-aware villagers can use it to divine the unknown and uncertain. You expect some exploration and goals will require this divination power.',
    effects: [],
    maxCount: 1,
  },
  staff_of_bounty: {
    id: 'staff_of_bounty',
    name: 'Bountiful Staff',
    description: 'A staff that spreads your blessing to support the most basic of needs. Your people produce more whenever it is raised.',
    effects: [
      { kind: 'resourceProduction', resource: 'food', bonus: 0.1 },
      { kind: 'resourceProduction', resource: 'wood', bonus: 0.1 },
      { kind: 'resourceProduction', resource: 'stone', bonus: 0.1 },
      { kind: 'resourceProduction', resource: 'clay', bonus: 0.05 },
      { kind: 'resourceProduction', resource: 'paper', bonus: 0.05 },
    ],
  },
  aether_crystallizer: {
    id: 'aether_crystallizer',
    name: 'Aether Crystallizer',
    description: 'A lattice of gem and glass that hums when the world aether is thick. Each one you bring into a loop lets your people research Aether Crystallization one level deeper, to build a Crystallization Hall and set crystallizers to coax aether into a stable crystal form.',
    effects: [],
    cost: 2,
    requiresSkills: ['mana_knowledge'],
  },
  aether_siphon: {
    id: 'aether_siphon',
    name: 'Aether Siphon',
    description: 'A overwrought contraption of coils, bellows and more. It draws the world\'s aether to your people\'s village with every pulse and makes it linger longer before it fades.',
    effects: [
      { kind: 'aetherPulse', amount: 10 },
      { kind: 'aetherHalfLife', seconds: 15 },
    ],
    requiresSkills: ['mana_knowledge'],
  },
} as const satisfies Record<string, EquipmentType>;

export type EquipmentId = keyof typeof EQUIPMENT;

/** The equipment Blessings are allocated to by default. */
export const DEFAULT_BLESSING_EQUIPMENT: EquipmentId = 'proto_diviners_staff';

/** The skill that makes the equipment option visible and grants the story Blessing. */
export const EQUIPMENT_SKILL_ID = 'faith_production_knowledge';

/** Faith Power spent at time travel to compact one influence. */
export const BLESSING_FAITH_POWER_COST = 1;

/** Blessings the one-time story Blessing makes. */
export const BLESSINGS_PER_STORY_BLESSING = 1;

export const getEquipment = (id: string): EquipmentType | undefined =>
  (EQUIPMENT as Record<string, EquipmentType>)[id];

/** The Blessings one copy of the equipment takes. */
export const getEquipmentCost = (id: string): number => getEquipment(id)?.cost ?? 1;

/** The Blessings a set of equipment holds, by equipment id and copies. */
export const getEquipmentBlessingsSpent = (equipment: Readonly<Record<string, number>>): number =>
  Object.entries(equipment).reduce((sum, [id, count]) => sum + count * getEquipmentCost(id), 0);

/** Each owned equipment type's multiplier on one resource's production. */
export const getEquipmentResourceFactors = (
  owned: Readonly<Record<string, number>>,
  resource: ResourceEnum,
): { label: string; factor: number }[] => {
  const factors: { label: string; factor: number }[] = [];
  for (const [id, count] of Object.entries(owned)) {
    const type = getEquipment(id);
    if (!type || count <= 0) {continue;}
    let factor = 1;
    for (const effect of type.effects) {
      if (effect.kind === 'resourceProduction' && effect.resource === resource) {
        factor *= 1 + effect.bonus * count;
      }
    }
    if (factor !== 1) {factors.push({ label: type.name, factor });}
  }

  return factors;
};

/**
 * The combined production multiplier the owned equipment gives one resource.
 * Copies of one equipment sum (`1 + copies × bonus`), different equipment
 * multiply, and a resource no equipment touches gives 1.
 */
export const getEquipmentResourceMultiplier = (
  owned: Readonly<Record<string, number>>,
  resource: ResourceEnum,
): number => getEquipmentResourceFactors(owned, resource).reduce((mult, entry) => mult * entry.factor, 1);

const sumEquipmentEffect = (
  owned: Readonly<Record<string, number>>,
  pick: (effect: EquipmentEffect) => number,
): number => {
  let total = 0;
  for (const [id, count] of Object.entries(owned)) {
    const type = getEquipment(id);
    if (!type || count <= 0) {continue;}
    for (const effect of type.effects) {
      total += pick(effect) * count;
    }
  }

  return total;
};

/** The flat aether the owned equipment adds to the base size of a pulse. */
export const getEquipmentAetherPulseBonus = (owned: Readonly<Record<string, number>>): number =>
  sumEquipmentEffect(owned, (effect) => effect.kind === 'aetherPulse' ? effect.amount : 0);

/** The seconds the owned equipment adds to the aether pool's half-life. */
export const getEquipmentAetherHalfLifeBonus = (owned: Readonly<Record<string, number>>): number =>
  sumEquipmentEffect(owned, (effect) => effect.kind === 'aetherHalfLife' ? effect.seconds : 0);
