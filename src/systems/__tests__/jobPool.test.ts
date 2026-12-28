import { describe, expect, it } from 'vitest';
import { allocateJobPool } from '../jobPool.js';
import type { PoolAllocationInput, PoolJobInput } from '../jobPool.js';

const job = (jobId: string, resource: string, room: number, yieldPerWorker: number, current = 0): PoolJobInput =>
  ({ jobId, resource, room, yieldPerWorker, current });

const base = (overrides: Partial<PoolAllocationInput> = {}): PoolAllocationInput => ({
  total: 4,
  jobs: [job('a', 'wood', 10, 1), job('b', 'stone', 10, 1)],
  baseNet: { wood: 0, stone: 0 },
  stock: { wood: 100, stone: 100 },
  full: new Set(),
  ratios: { wood: 1, stone: 1 },
  mode: 'workers',
  ...overrides,
});

const sum = (alloc: Record<string, number>): number => Object.values(alloc).reduce((a, b) => a + b, 0);

describe('allocateJobPool', () => {
  it('fixes a shortage before it looks at any ratio', () => {
    expect.assertions(2);
    // Stone runs at -2.5: three workers at yield 1 break it even, whatever the ratios say.
    const alloc = allocateJobPool(base({ baseNet: { wood: 0, stone: -2.5 }, ratios: { wood: 100, stone: 0 }, total: 3 }));

    expect(alloc['b']).toBe(3);
    expect(sum(alloc)).toBe(3);
  });

  it('serves the resource that runs out soonest first when workers are short', () => {
    expect.assertions(2);
    const alloc = allocateJobPool(base({
      total: 2,
      baseNet: { wood: -1, stone: -1 },
      stock: { wood: 50, stone: 5 },
    }));

    expect(alloc['b']).toBe(1);
    expect(alloc['a']).toBe(1);
  });

  it('splits the excess by ratio, counted in workers', () => {
    expect.assertions(2);
    const alloc = allocateJobPool(base({ total: 8, ratios: { wood: 3, stone: 1 } }));

    expect(alloc['a']).toBe(6);
    expect(alloc['b']).toBe(2);
  });

  it('splits the excess by net income, so a slower job gets more workers for the same ratio', () => {
    expect.assertions(1);
    const alloc = allocateJobPool(base({
      total: 9,
      jobs: [job('a', 'wood', 20, 1), job('b', 'stone', 20, 0.5)],
      mode: 'income',
    }));

    expect(alloc['b']).toBeGreaterThan(alloc['a']!);
  });

  it('gives a resource with no ratio only enough workers to break even', () => {
    expect.assertions(2);
    const alloc = allocateJobPool(base({ total: 6, baseNet: { wood: 0, stone: -1 }, ratios: { wood: 1 } }));

    expect(alloc['b']).toBe(1);
    expect(alloc['a']).toBe(5);
  });

  it('gives every resource a first worker, ratio or not, unless its storage is full', () => {
    expect.assertions(4);
    const jobs = [job('a', 'wood', 10, 1), job('b', 'stone', 10, 1), job('c', 'copper', 10, 1)];
    const alloc = allocateJobPool(base({ total: 5, jobs, baseNet: {}, ratios: { wood: 1 } }));

    expect(alloc['b']).toBe(1);
    expect(alloc['c']).toBe(1);
    expect(alloc['a']).toBe(3);

    const full = allocateJobPool(base({ total: 5, jobs, baseNet: {}, ratios: { wood: 1 }, full: new Set(['copper']) }));
    expect(full['c']).toBe(0);
  });

  it('skips a full resource, and never drops a worker while a job has room', () => {
    expect.assertions(3);
    const alloc = allocateJobPool(base({ total: 4, full: new Set(['stone']) }));

    expect(alloc['b']).toBe(0);
    expect(alloc['a']).toBe(4);

    const everyFull = allocateJobPool(base({ total: 4, full: new Set(['wood', 'stone']) }));
    expect(sum(everyFull)).toBe(4);
  });

  it('never goes over a job room and places fewer workers only when every job is full', () => {
    expect.assertions(3);
    const alloc = allocateJobPool(base({ total: 9, jobs: [job('a', 'wood', 2, 1), job('b', 'stone', 3, 1)] }));

    expect(alloc['a']).toBe(2);
    expect(alloc['b']).toBe(3);
    expect(sum(alloc)).toBe(5);
  });

  it('keeps the workers where they are when two resources are about even', () => {
    expect.assertions(1);
    const alloc = allocateJobPool(base({
      total: 1,
      jobs: [job('a', 'wood', 5, 1, 0), job('b', 'stone', 5, 1, 1)],
    }));

    expect(alloc['b']).toBe(1);
  });

  it('places a consuming job as if its inputs will be there', () => {
    expect.assertions(2);
    const jobs = [{ ...job('caster', 'bronze', 10, 1), consumes: { copper: 1 } }];
    const alloc = allocateJobPool(base({ total: 3, jobs, baseNet: { copper: 0, bronze: 0 }, ratios: {} }));

    expect(alloc['caster']).toBe(3);
    expect(sum(alloc)).toBe(3);
  });

  it('counts what planned workers eat in the input incomes it ranks', () => {
    expect.assertions(1);
    const jobs = [job('mine', 'copper', 10, 1), { ...job('caster', 'bronze', 10, 1), consumes: { copper: 1 } }];
    const alloc = allocateJobPool(base({ total: 6, jobs, baseNet: { copper: 2.5, bronze: 0 }, ratios: { bronze: 1 } }));

    expect(sum(alloc)).toBe(6);
  });
});
