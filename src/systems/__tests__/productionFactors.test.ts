import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { JOBS } from '../../data/jobs.js';
import { TICKS_PER_SECOND } from '../ticks.js';

describe('a job\'s production factors', () => {
  it('lists each smith on its own line, multiplying to the tool boost', () => {
    expect.assertions(4);
    const techs = ['bronze_chisel', 'iron_chisel'];
    const engine = new GameEngine(createTestWorld({
      population: 3,
      workers: { quarrier: 1, brazier_tender: 1, blacksmith: 1 },
      researchedTechs: techs,
      resources: { stone: 50, bronze: 50, iron: 50 },
    }));
    const factors = engine.getJobProductionFactors('quarrier', 'stone');
    const labels = factors.map((entry) => entry.label);

    expect(labels).toContain(JOBS['brazier_tender']!.name);
    expect(labels).toContain(JOBS['blacksmith']!.name);

    const product = factors.reduce((total, entry) => total * entry.factor, 1);
    expect(product).toBeCloseTo(engine.getJobProductionBoosts('quarrier', 'stone').tool);

    const produced = engine.getResourceBreakdown('stone').producers[0]!.value;
    expect(produced).toBeCloseTo(JOBS['quarrier']!.production.stone! * product * TICKS_PER_SECOND);
  });
});
