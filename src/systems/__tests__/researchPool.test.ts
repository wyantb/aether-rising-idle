import { describe, expect, it } from 'vitest';
import { allocateResearchPool, type ResearchPoolJob, type ResearchPoolRates } from '../researchPool.js';

const job = (jobId: string, room: number, consumesDiscourse = false): ResearchPoolJob => ({ jobId, room, consumesDiscourse });
const sum = (counts: Record<string, number>): number => Object.values(counts).reduce((a, b) => a + b, 0);

/** A linear world: each job adds `research` and `discourse` per worker. */
const linear = (
  per: Record<string, ResearchPoolRates>,
  start: ResearchPoolRates = { research: 0, discourse: 0 },
) => (counts: Record<string, number>): ResearchPoolRates => {
  let research = start.research;
  let discourse = start.discourse;
  for (const [id, n] of Object.entries(counts)) {
    research += (per[id]?.research ?? 0) * n;
    discourse += (per[id]?.discourse ?? 0) * n;
  }

  return { research, discourse };
};

describe('allocateResearchPool', () => {
  it('fills a ratio job to its slots before the optimizer sees anyone', () => {
    expect.assertions(2);
    const evaluate = linear({ phil: { research: 1, discourse: 0.2 }, club: { research: 8, discourse: 0 } });
    const alloc = allocateResearchPool({ total: 10, jobs: [job('phil', 4), job('club', 20)], ratios: { phil: 50 }, evaluate });

    expect(alloc['phil']).toBe(4);
    expect(alloc['club']).toBe(6);
  });

  it('splits ratio jobs in proportion to their ratios', () => {
    expect.assertions(2);
    const evaluate = linear({ a: { research: 1, discourse: 0 }, b: { research: 1, discourse: 0 } });
    const alloc = allocateResearchPool({ total: 9, jobs: [job('a', 20), job('b', 20)], ratios: { a: 2, b: 1 }, evaluate });

    expect(alloc['a']).toBe(6);
    expect(alloc['b']).toBe(3);
  });

  it('never places a discourse eater that would take discourse below zero', () => {
    expect.assertions(2);
    // Each club worker eats 1 discourse; 3 are in stock per second.
    const evaluate = linear({ club: { research: 8, discourse: -1 }, other: { research: 1, discourse: 0 } }, { research: 0, discourse: 3 });
    const alloc = allocateResearchPool({ total: 10, jobs: [job('club', 20, true), job('other', 20)], ratios: {}, evaluate });

    expect(alloc['club']).toBe(3);
    expect(alloc['other']).toBe(7);
  });

  it('does not place a discourse eater at all when discourse is already negative', () => {
    expect.assertions(1);
    const evaluate = linear({ club: { research: 8, discourse: -1 } }, { research: 0, discourse: -1 });

    expect(allocateResearchPool({ total: 5, jobs: [job('club', 20, true)], ratios: {}, evaluate })['club']).toBe(0);
  });

  it('leaves workers out when none would add research', () => {
    expect.assertions(1);
    const evaluate = linear({ a: { research: 0, discourse: 0 } });

    expect(sum(allocateResearchPool({ total: 5, jobs: [job('a', 10)], ratios: {}, evaluate }))).toBe(0);
  });

  it('puts the librarians the cap needs first, then spends the rest', () => {
    expect.assertions(2);
    const evaluate = linear({ librarian: { research: 0, discourse: 0 }, club: { research: 8, discourse: 0 } });
    const alloc = allocateResearchPool({
      total: 6,
      jobs: [job('librarian', 5), job('club', 20)],
      ratios: {},
      evaluate,
      capLibrarians: { jobId: 'librarian', count: 3 },
    });

    expect(alloc['librarian']).toBe(3);
    expect(alloc['club']).toBe(3);
  });

  it('holds the librarians to their slots and to the workers there are', () => {
    expect.assertions(1);
    const evaluate = linear({ librarian: { research: 0, discourse: 0 } });
    const alloc = allocateResearchPool({
      total: 2,
      jobs: [job('librarian', 5)],
      ratios: {},
      evaluate,
      capLibrarians: { jobId: 'librarian', count: 4 },
    });

    expect(alloc['librarian']).toBe(2);
  });

  describe('feeders', () => {
    // Each scribe adds 1 feed a tick and eats 1 discourse; the world already eats `drain` feed.
    const feeding = (drain: number, discourse = 100) => (counts: Record<string, number>): ResearchPoolRates => ({
      research: (counts['club'] ?? 0) * 8,
      discourse: discourse - (counts['scribe'] ?? 0) - (counts['club'] ?? 0),
      feed: (counts['scribe'] ?? 0) - drain,
    });
    const jobs = (full = false): ResearchPoolJob[] => [
      { jobId: 'scribe', room: 10, consumesDiscourse: true, feeder: true, feedFull: full },
      job('club', 20, true),
    ];

    it('gives a feeder with no ratio only enough workers to break even', () => {
      expect.assertions(2);
      const alloc = allocateResearchPool({ total: 10, jobs: jobs(), ratios: {}, evaluate: feeding(3) });

      expect(alloc['scribe']).toBe(3);
      expect(alloc['club']).toBe(7);
    });

    it('shares the rest with the ratio jobs by ratio once it has broken even', () => {
      expect.assertions(1);
      const alloc = allocateResearchPool({ total: 10, jobs: jobs(), ratios: { scribe: 1, club: 1 }, evaluate: feeding(3) });

      expect(alloc['scribe']).toBe(5);
    });

    it('skips a feeder whose storage is full', () => {
      expect.assertions(1);
      const alloc = allocateResearchPool({ total: 10, jobs: jobs(true), ratios: { scribe: 1 }, evaluate: feeding(3) });

      expect(alloc['scribe']).toBe(0);
    });

    it('holds a feeder to the discourse limit', () => {
      expect.assertions(1);
      const alloc = allocateResearchPool({ total: 10, jobs: jobs(), ratios: {}, evaluate: feeding(5, 2) });

      expect(alloc['scribe']).toBe(2);
    });
  });
});
