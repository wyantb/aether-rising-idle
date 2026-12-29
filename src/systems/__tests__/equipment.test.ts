import { describe, expect, it } from 'vitest';
import GameEngine, { REBIRTH_SPRING_DAY_TIME } from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import {
  DEFAULT_BLESSING_EQUIPMENT,
  BLESSING_FAITH_POWER_COST,
  EQUIPMENT,
  EQUIPMENT_SKILL_ID,
  getEquipmentAetherHalfLifeBonus,
  getEquipmentAetherPulseBonus,
  getEquipmentResourceMultiplier,
} from '../../data/equipment.js';
import { MANA_HALF_LIFE, MANA_PULSE_BASE, MANA_PULSE_INTERVAL } from '../../data/mana.js';
import { TICKS_PER_SECOND } from '../ticks.js';
import { STORIES } from '../../data/story.js';
import { createEnvelope, decodeEnvelopeText, deserializePayload, serializeState } from '../saveSystem.js';

const readyWorld = (skills: string[], faithPower = 0): GameEngine => {
  const engine = new GameEngine(createTestWorld({
    researchedTechs: ['astronomy'],
    buildings: ['observatory'],
    monuments: { temple_of_the_grand_forge: 1 },
    friendlyVillages: 1,
    gameTime: REBIRTH_SPRING_DAY_TIME,
    skills,
  }));
  engine.getState().prestige.faithPower = faithPower;

  return engine;
};

const geoRate = (equipment: Record<string, number>): number => {
  const engine = new GameEngine(createTestWorld({
    workers: { astronomer: 1 },
    buildings: ['observatory'],
    resources: { discourse: 100 },
  }));
  Object.assign(engine.getState().equipment, equipment);

  return engine.getResourceRates().geo_knowledge;
};

describe('equipment effects', () => {
  it('gives the Diviner\'s Staff no production effect of its own', () => {
    expect.assertions(3);
    const owned = { [DEFAULT_BLESSING_EQUIPMENT]: 1 };

    expect(EQUIPMENT.proto_diviners_staff.effects).toEqual([]);
    expect(getEquipmentResourceMultiplier(owned, 'geo_knowledge')).toBe(1);
    expect(geoRate(owned)).toBeCloseTo(geoRate({}));
  });
});

describe('the Staff of Bounty', () => {
  const staff = EQUIPMENT.staff_of_bounty;

  it.each([1, 2])('sums the bonus of %i copies', (copies) => {
    expect.assertions(staff.effects.length);
    for (const effect of staff.effects) {
      expect(getEquipmentResourceMultiplier({ staff_of_bounty: copies }, effect.resource))
        .toBeCloseTo(1 + copies * effect.bonus);
    }
  });

  it('raises the production rate of a job', () => {
    expect.assertions(1);
    const rate = (copies: number): number => {
      const engine = new GameEngine(createTestWorld({ workers: { lumberjack: 1 } }));
      engine.getState().equipment['staff_of_bounty'] = copies;

      return engine.getResourceRates().wood;
    };
    const bonus = staff.effects.find((effect) => effect.resource === 'wood')!.bonus;

    expect(rate(2) / rate(0)).toBeCloseTo(1 + 2 * bonus);
  });

  it('takes every leftover Blessing without the mana knowledge skill', () => {
    expect.assertions(4);
    const engine = readyWorld([EQUIPMENT_SKILL_ID]);
    Object.assign(engine.getState().prestige, { storyBlessingDone: true });
    engine.getState().blessings.completed = 7;
    engine.beginRebirth();

    expect(engine.confirmRebirth()).toBe(false);
    expect(engine.setEquipmentAllocation('staff_of_bounty', 7)).toBe(true);
    expect(engine.confirmRebirth()).toBe(true);
    expect(engine.getEquipmentOwned()).toEqual({ staff_of_bounty: 7 });
  });
});

describe('Blessings at time travel', () => {
  it('spends Faith Power and allocates the staff by default for the next loop', () => {
    expect.assertions(5);
    const engine = readyWorld([EQUIPMENT_SKILL_ID], 0);
    const friendly = engine.getFriendlyVillageCount();
    engine.beginRebirth();

    expect(engine.getPendingRebirth()?.equipment).toEqual({ [DEFAULT_BLESSING_EQUIPMENT]: 1 });
    expect(engine.getFaithPower()).toBe(friendly - BLESSING_FAITH_POWER_COST);
    expect(engine.hasStoryEntry(STORIES.protoDivinersStaff.id)).toBe(true);

    engine.confirmRebirth();
    expect(engine.getEquipmentOwned()).toEqual({ [DEFAULT_BLESSING_EQUIPMENT]: 1 });

    engine.beginRebirth();
    expect(engine.getEquipmentOwned()).toEqual({ [DEFAULT_BLESSING_EQUIPMENT]: 1 });
  });

  it('keeps time travel closed until every Blessing is allocated', () => {
    expect.assertions(6);
    const engine = readyWorld([EQUIPMENT_SKILL_ID]);
    engine.beginRebirth();

    expect(engine.getUnallocatedBlessings()).toBe(0);
    expect(engine.setEquipmentAllocation(DEFAULT_BLESSING_EQUIPMENT, 0)).toBe(true);
    expect(engine.getUnallocatedBlessings()).toBeGreaterThan(0);
    expect(engine.confirmRebirth()).toBe(false);

    engine.setEquipmentAllocation(DEFAULT_BLESSING_EQUIPMENT, 1);

    expect(engine.getUnallocatedBlessings()).toBe(0);
    expect(engine.confirmRebirth()).toBe(true);
  });

  it('rejects an allocation past the Blessings made or for unknown equipment', () => {
    expect.assertions(3);
    const engine = readyWorld([EQUIPMENT_SKILL_ID]);
    engine.beginRebirth();

    expect(engine.setEquipmentAllocation(DEFAULT_BLESSING_EQUIPMENT, 2)).toBe(false);
    expect(engine.setEquipmentAllocation('no_such_equipment', 1)).toBe(false);
    expect(engine.setEquipmentAllocation(DEFAULT_BLESSING_EQUIPMENT, -1)).toBe(false);
  });

  it('makes the automatic Blessing beat only once across all loops', () => {
    expect.assertions(6);
    const first = readyWorld([EQUIPMENT_SKILL_ID]);
    first.beginRebirth();

    expect(first.getState().prestige.storyBlessingDone).toBe(true);

    // A later loop: the ledger already records the story Blessing.
    const later = readyWorld([EQUIPMENT_SKILL_ID], 5);
    Object.assign(later.getState().prestige, { storyBlessingDone: true });
    later.beginRebirth();

    expect(later.getPendingRebirth()?.blessings).toBe(0);
    expect(later.getPendingRebirth()?.equipment).toEqual({});
    expect(later.getFaithPower()).toBe(5 + later.getFriendlyVillageCount());
    expect(later.getUnallocatedBlessings()).toBe(0);
    expect(later.confirmRebirth()).toBe(true);
  });

  it('leaves Blessings finished this loop to spend: one buys the staff, and time travel stays locked until it does', () => {
    expect.assertions(7);
    const engine = readyWorld([EQUIPMENT_SKILL_ID], 0);
    Object.assign(engine.getState().prestige, { storyBlessingDone: true });
    engine.getState().blessings.completed = 1;
    engine.beginRebirth();

    expect(engine.getPendingRebirth()?.blessings).toBe(1);
    expect(engine.getPendingRebirth()?.equipment).toEqual({});
    expect(engine.getUnallocatedBlessings()).toBe(1);
    expect(engine.confirmRebirth()).toBe(false);
    expect(engine.setEquipmentAllocation(DEFAULT_BLESSING_EQUIPMENT, 1)).toBe(true);
    expect(engine.getUnallocatedBlessings()).toBe(0);
    expect(engine.confirmRebirth()).toBe(true);
  });

  it('limits the staff to one, and keeps time travel locked while any Blessing is unspent', () => {
    expect.assertions(5);
    const engine = readyWorld([EQUIPMENT_SKILL_ID], 0);
    Object.assign(engine.getState().prestige, { storyBlessingDone: true });
    engine.getState().blessings.completed = 3;
    engine.beginRebirth();

    expect(engine.getPendingRebirth()?.blessings).toBe(3);
    expect(engine.setEquipmentAllocation(DEFAULT_BLESSING_EQUIPMENT, 2)).toBe(false);
    expect(engine.setEquipmentAllocation(DEFAULT_BLESSING_EQUIPMENT, 1)).toBe(true);
    expect(engine.getUnallocatedBlessings()).toBe(2);
    expect(engine.confirmRebirth()).toBe(false);
  });

  it('adds the finished Blessings to the story one in the first Blessing loop', () => {
    expect.assertions(3);
    const engine = readyWorld([EQUIPMENT_SKILL_ID], 1);
    engine.getState().blessings.completed = 3;
    engine.beginRebirth();

    expect(engine.getPendingRebirth()?.blessings).toBe(4);
    expect(engine.getPendingRebirth()?.equipment).toEqual({ [DEFAULT_BLESSING_EQUIPMENT]: 1 });
    expect(engine.getUnallocatedBlessings()).toBe(3);
  });

  it('does nothing without the skill', () => {
    expect.assertions(2);
    const engine = readyWorld([]);
    engine.beginRebirth();

    expect(engine.getPendingRebirth()?.equipment).toEqual({});
    expect(engine.hasStoryEntry(STORIES.protoDivinersStaff.id)).toBe(false);
  });

  it('survives a save with a pending rebirth', () => {
    expect.assertions(1);
    const engine = readyWorld([EQUIPMENT_SKILL_ID]);
    engine.beginRebirth();
    const loaded = deserializePayload(serializeState(engine.getState()));

    expect(loaded.pendingRebirth?.equipment).toEqual({ [DEFAULT_BLESSING_EQUIPMENT]: 1 });
  });

  it('reads the story Blessing and unspent Blessings from a v0.3.1 save', () => {
    expect.assertions(3);
    const engine = readyWorld([EQUIPMENT_SKILL_ID], BLESSING_FAITH_POWER_COST);
    engine.beginRebirth();
    const envelope = JSON.parse(JSON.stringify(createEnvelope(serializeState(engine.getState()))));
    const { pendingRebirth, prestige } = envelope.state;
    pendingRebirth.compactedInfluence = pendingRebirth.blessings;
    delete pendingRebirth.blessings;
    prestige.compactionDone = prestige.storyBlessingDone;
    delete prestige.storyBlessingDone;

    const result = decodeEnvelopeText(JSON.stringify(envelope));
    expect(result.ok).toBe(true);
    if (!result.ok) {return;}
    const loaded = deserializePayload(result.envelope.state);

    expect(loaded.pendingRebirth?.blessings).toBe(1);
    expect(loaded.prestige.storyBlessingDone).toBe(true);
  });
});

describe('the Aether Siphon', () => {
  const siphon = EQUIPMENT.aether_siphon;
  const perPulse = (() => {
    const effect = siphon.effects.find((e) => e.kind === 'aetherPulse');

    return effect?.kind === 'aetherPulse' ? effect.amount : 0;
  })();
  const perHalfLife = (() => {
    const effect = siphon.effects.find((e) => e.kind === 'aetherHalfLife');

    return effect?.kind === 'aetherHalfLife' ? effect.seconds : 0;
  })();

  const poolAfterFirstPulse = (copies: number): number => {
    const world = createTestWorld({ population: 5 });
    world.worldMana = 0;
    world.worldManaSeed = 'siphon';
    world.equipment = copies > 0 ? { aether_siphon: copies } : {};
    const engine = new GameEngine(world);
    engine.runTicks(MANA_PULSE_INTERVAL * TICKS_PER_SECOND);

    // The pulse tick also decays the pool once; divide that decay out.
    const halfLife = MANA_HALF_LIFE + getEquipmentAetherHalfLifeBonus(world.equipment);

    return engine.getState().worldMana / 0.5 ** (1 / TICKS_PER_SECOND / halfLife);
  };

  const decayRatio = (copies: number, seconds: number): number => {
    const world = createTestWorld({ population: 5 });
    world.worldMana = 100;
    world.equipment = copies > 0 ? { aether_siphon: copies } : {};
    const engine = new GameEngine(world);
    engine.runTicks(seconds * TICKS_PER_SECOND);

    return engine.getState().worldMana / 100;
  };

  it('sums half-life bonus per copy and ignores other equipment', () => {
    expect.assertions(3);

    expect(getEquipmentAetherHalfLifeBonus({})).toBe(0);
    expect(getEquipmentAetherHalfLifeBonus({ aether_siphon: 4, proto_diviners_staff: 1 })).toBe(4 * perHalfLife);
    expect(getEquipmentAetherPulseBonus({ aether_siphon: 0 })).toBe(0);
  });

  it.each([0, 1, 5])('scales the pulse size with %i copies', (copies) => {
    expect.assertions(1);
    const base = poolAfterFirstPulse(0);

    expect(poolAfterFirstPulse(copies) / base).toBeCloseTo((MANA_PULSE_BASE + copies * perPulse) / MANA_PULSE_BASE, 6);
  });

  it.each([0, 1, 5])('stretches the half-life with %i copies', (copies) => {
    expect.assertions(1);
    const seconds = 30;
    const halfLife = MANA_HALF_LIFE + copies * perHalfLife;

    expect(decayRatio(copies, seconds)).toBeCloseTo(0.5 ** (seconds / halfLife), 6);
  });
});
