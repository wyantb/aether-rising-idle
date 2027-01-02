import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { getDivinerEfficiencyState } from '../manaSystem.js';
import { JOBS } from '../../data/jobs.js';
import type { WorldState } from '../../types/worldState.js';

const TECHS = ['exploration', 'astronomy', 'diviner_dedication', 'divination_heavens', 'divination_deep'];

interface WorldOptions {
  diviners?: number;
  pool?: number;
  heavens?: boolean;
  techs?: string[];
}

const mapWorld = ({ diviners = 1, pool = 1000, heavens = true, techs = TECHS }: WorldOptions = {}): WorldState => {
  const world = createTestWorld({
    population: 10,
    buildings: ['observatory', 'explorers_guild', 'scrying_pavilion'],
    researchedTechs: techs,
    workers: { astronomer: 1, explorer: 1, diviner: diviners },
    resources: { discourse: 100 },
  });
  world.worldMana = pool;
  world.lastPulseTime = 1e9;
  world.prestige.boostPreferences = { diviner: { divination_heavens: heavens } };

  return world;
};

const rates = (options?: WorldOptions) => new GameEngine(mapWorld(options)).getTickRates();

/** A pool whose one diviner captures the given multiple of its need. */
const poolFor = (multiple: number): number => (JOBS['diviner']!.aetherNeed!.need * multiple) / JOBS['diviner']!.aetherPull!;

describe('Divined Maps', () => {
  it('are the maps the diviner\'s boost adds', () => {
    expect.assertions(2);
    const boosted = rates();
    const plain = rates({ diviners: 0 });

    expect(boosted.divined_maps).toBeCloseTo(boosted.geo_knowledge - plain.geo_knowledge, 8);
    expect(plain.divined_maps).toBe(0);
  });

  it('need Divine the Heavens researched and switched on', () => {
    expect.assertions(2);
    expect(rates({ techs: TECHS.filter((id) => id !== 'divination_heavens') }).divined_maps).toBe(0);
    expect(rates({ heavens: false }).divined_maps).toBe(0);
  });

  it('thin with the boost itself as the diviners\' aether efficiency drops', () => {
    expect.assertions(4);
    const pool = poolFor(1.5);
    const efficiency = getDivinerEfficiencyState(mapWorld({ pool }));
    const plain = rates({ diviners: 0 }).geo_knowledge;

    expect(efficiency).toBeLessThan(1);
    expect(rates({ pool }).geo_knowledge).toBeCloseTo(plain * (1 + JOBS['diviner']!.boosts!.perWorker * efficiency), 8);
    expect(rates({ pool }).divined_maps).toBeCloseTo(rates({ pool }).geo_knowledge - plain, 8);
    expect(new GameEngine(mapWorld({ pool })).getJobEffectiveness('diviner')!.factor).toBeCloseTo(efficiency, 8);
  });

  it('stop when the diviners are starved', () => {
    expect.assertions(1);
    expect(rates({ pool: poolFor(0.5) }).divined_maps).toBe(0);
  });

  it('pile up at the rate shown, and the breakdown adds up to it', () => {
    expect.assertions(2);
    const engine = new GameEngine(mapWorld({ pool: 1e12 }));
    const rate = engine.getTickRates().divined_maps;
    const listed = engine.getResourceBreakdown('divined_maps').producers.reduce((sum, entry) => sum + entry.value, 0);

    expect(listed).toBeCloseTo(engine.getResourceRates().divined_maps, 8);
    engine.runTicks(1);
    expect(engine.getState().resources.divined_maps).toBeCloseTo(rate, 8);
  });
});
