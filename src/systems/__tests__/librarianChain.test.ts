import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { JOBS } from '../../data/jobs.js';
import { SPECIES, DEFAULT_SPECIES_ID } from '../../data/species.js';

const RESEARCH = SPECIES.find((s) => s.id === DEFAULT_SPECIES_ID)!.baseResearch;
const LIB_BOOST = JOBS['librarian']!.boosts!.perWorker!;
const LIB_PAPER = JOBS['librarian']!.consumption.paper!;
const MAKER = JOBS['paper_maker']!;

describe('the librarian research chain', () => {
  it('a paper maker produces paper from wood', () => {
    expect.assertions(2);
    const engine = new GameEngine(createTestWorld({
      buildings: ['paper_mill'],
      unlockedBuildings: ['paper_mill'],
      researchedTechs: ['paper_making'],
      workers: { paper_maker: 1 },
      resources: { wood: 100, paper: 0 },
    }));

    engine.runTicks(10);

    expect(engine.getState().resources.paper).toBeCloseTo(10 * MAKER.production.paper!, 5);
    expect(engine.getState().resources.wood).toBeCloseTo(100 - 10 * MAKER.consumption.wood!, 5);
  });

  it('a librarian consumes paper but does not produce research directly', () => {
    expect.assertions(1);
    const engine = new GameEngine(createTestWorld({
      buildings: ['library'],
      unlockedBuildings: ['library'],
      researchedTechs: ['writing', 'librarianship'],
      workers: { librarian: 1 },
      resources: { paper: 10 },
    }));

    engine.runTicks(10);

    expect(engine.getState().resources.paper).toBeCloseTo(10 - 10 * LIB_PAPER, 5);
  });

  it('librarians boost research additively per worker', () => {
    expect.assertions(1);
    const engine = new GameEngine(createTestWorld({
      population: 3,
      buildings: ['library', 'library'],
      unlockedBuildings: ['library'],
      researchedTechs: ['writing', 'librarianship'],
      workers: { librarian: 2 },
      resources: { paper: 100 },
    }));

    const rates = engine.getTickRates();
    expect(rates.research).toBeCloseTo(3 * RESEARCH * (1 + 2 * LIB_BOOST), 5);
  });

  it('a library holds no librarian until librarianship, and anyone assigned goes back to the default job', () => {
    expect.assertions(4);
    const world = (researchedTechs: string[]) => new GameEngine(createTestWorld({
      population: 2,
      buildings: ['library'],
      unlockedBuildings: ['library'],
      monuments: { monument_of_the_unknown: 1 },
      researchedTechs,
      workers: { librarian: 2 },
    }));
    const locked = world(['writing']).getState();
    const open = world(['writing', 'librarianship']).getState();

    expect(locked.jobs['librarian']!.capacity).toBe(0);
    expect(locked.jobs[locked.defaultJob]!.workers).toBe(2);
    expect(open.jobs['librarian']!.capacity).toBe(2);
    expect(open.jobs['librarian']!.workers).toBe(2);
  });

  it('a librarian skips its turn without enough paper', () => {
    expect.assertions(1);
    const engine = new GameEngine(createTestWorld({
      buildings: ['library'],
      unlockedBuildings: ['library'],
      researchedTechs: ['writing', 'librarianship'],
      workers: { librarian: 1 },
      resources: { paper: 0 },
    }));

    engine.runTicks(10);

    // The librarian has no paper to consume, so the job is skipped.
    expect(engine.getState().resources.paper).toBe(0);
  });

  it('a librarian without paper grants no research boost', () => {
    expect.assertions(3);
    // Two worlds, identical except one has paper and one does not. The
    // librarian's boost is gated on canAfford: without paper it is inactive,
    // so the research rate matches a world with no librarian at all.
    const withPaper = new GameEngine(createTestWorld({
      population: 2,
      maxPopulation: 2,
      buildings: ['library'],
      unlockedBuildings: ['library'],
      researchedTechs: ['writing', 'librarianship'],
      workers: { librarian: 1 },
      resources: { paper: 100 },
    }));
    const withoutPaper = new GameEngine(createTestWorld({
      population: 2,
      maxPopulation: 2,
      buildings: ['library'],
      unlockedBuildings: ['library'],
      researchedTechs: ['writing', 'librarianship'],
      workers: { librarian: 1 },
      resources: { paper: 0 },
    }));
    const noLibrarian = new GameEngine(createTestWorld({
      population: 2,
      maxPopulation: 2,
      buildings: ['library'],
      unlockedBuildings: ['library'],
      researchedTechs: ['writing', 'librarianship'],
      workers: {},
      resources: { paper: 0 },
    }));

    expect(withPaper.getTickRates().research).toBeCloseTo(2 * RESEARCH * (1 + LIB_BOOST), 5);
    // Without paper the librarian is inactive: rate equals the no-librarian
    // base rate, not the boosted rate.
    expect(withoutPaper.getTickRates().research).toBeCloseTo(2 * RESEARCH, 5);
    expect(withoutPaper.getTickRates().research).toBeCloseTo(noLibrarian.getTickRates().research, 5);
  });

  it('research is capped at the storage limit even with many ticks of production', () => {
    expect.assertions(2);
    const engine = new GameEngine(createTestWorld({
      population: 5,
      maxPopulation: 5,
      buildings: ['paper_mill', 'library', 'library'],
      unlockedBuildings: ['paper_mill', 'library'],
      researchedTechs: ['paper_making', 'writing', 'librarianship'],
      workers: { paper_maker: 3, librarian: 1 },
      resources: { wood: 1000, paper: 100, research: 0 },
    }));

    const cap = engine.getMaxStorage('research');
    // Start a little under the cap: 300 ticks of production overshoot it.
    const headroom = 5 * RESEARCH * 10;
    engine.getState().resources.research = cap - headroom;
    expect(headroom).toBeLessThan(5 * RESEARCH * 300);

    engine.runTicks(300);

    expect(engine.getState().resources.research).toBeCloseTo(cap, 5);
  });
});
