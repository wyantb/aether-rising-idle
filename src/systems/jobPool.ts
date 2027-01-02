import type { JobPoolBalanceMode } from '../data/settings.js';

/** One job a pool may put workers on. */
export interface PoolJobInput {
  jobId: string;
  /** The resource the job is managed for. */
  resource: string;
  /** The most workers the job can hold (its capacity). */
  room: number;
  /** The net per-tick change one more worker adds to `resource`. */
  yieldPerWorker: number;
  /** The workers on the job now; ties go to the job that already has more. */
  current: number;
  /** What one worker consumes per tick, by input resource. Omitted for a job with no inputs. */
  consumes?: Readonly<Record<string, number>>;
}

export interface PoolAllocationInput {
  /** The workers to place. */
  total: number;
  jobs: readonly PoolJobInput[];
  /** Per-tick net change of each resource with the pool's workers taken off. */
  baseNet: Readonly<Record<string, number>>;
  /** The stock of each resource, for ranking which runs out first. */
  stock: Readonly<Record<string, number>>;
  /** The resources whose storage is full; ratio'd excess workers skip them. */
  full: ReadonlySet<string>;
  /** Weight of each resource; a resource with none gets only break-even workers. */
  ratios: Readonly<Record<string, number>>;
  mode: JobPoolBalanceMode;
  /**
   * The resource the people eat, which the pool feeds whatever its ratio.
   * While `draining` (the stock is near its cap) it takes only the most
   * workers that still lose stock; otherwise the fewest that gain it, ahead of
   * every other job.
   */
  sustenance?: { resource: string; draining: boolean };
}

/** How much closer two balance scores must be to count as a tie (the job already staffed wins). */
const TIE_TOLERANCE = 0.05;

const EPSILON = 1e-9;

/**
 * Decide how many workers each of a pool's jobs gets. Pure: the engine feeds
 * it the world's numbers and writes the answer back.
 *
 *  0. Unless draining, the `sustenance` resource gets one worker more than
 *     its whole eaters need, so its stock climbs.
 *  1. Every resource with a negative income gets workers until it breaks
 *     even, the one that will run out soonest first, until the workers run out.
 *  2. Every resource still without a worker gets one, ratio or not, unless
 *     its storage is full.
 *  3. The excess goes to the resources that have a ratio and are not full,
 *     one worker at a time to the resource furthest below its share, where the
 *     share is measured in net income or in workers (`mode`).
 *  4. Workers that still have nowhere to go fill any job with room, so none
 *     are dropped while a job could take them.
 *
 * A job's inputs are no gate: the pool assumes they will be there and tracks
 * what its workers eat in the incomes it ranks, leaving a shortage to the pool
 * that makes the input (the raw pool covers negative incomes first).
 * Fewer workers than `total` come back only when the jobs have no room left.
 */
export const allocateJobPool = (input: PoolAllocationInput): Record<string, number> => {
  const alloc: Record<string, number> = {};
  const net: Record<string, number> = { ...input.baseNet };
  for (const job of input.jobs) {alloc[job.jobId] = 0;}

  const usable = input.jobs.filter((job) => job.room > 0 && job.yieldPerWorker > EPSILON);
  let remaining = input.total;

  const add = (job: PoolJobInput, count: number): void => {
    alloc[job.jobId] = (alloc[job.jobId] ?? 0) + count;
    net[job.resource] = (net[job.resource] ?? 0) + count * job.yieldPerWorker;
    for (const [input, rate] of Object.entries(job.consumes ?? {})) {
      net[input] = (net[input] ?? 0) - count * rate;
    }
    remaining -= count;
  };
  const roomLeft = (job: PoolJobInput): number => job.room - (alloc[job.jobId] ?? 0);
  const fits = (job: PoolJobInput): boolean => roomLeft(job) > 0;

  const fed = input.sustenance;
  // The workers that would bring a job's resource exactly level, from empty.
  const level = (job: PoolJobInput): number => -(input.baseNet[job.resource] ?? 0) / job.yieldPerWorker;
  // The most workers step 1 puts on a job.
  const limit = (job: PoolJobInput): number =>
    fed?.draining && job.resource === fed.resource ? Math.ceil(level(job) - EPSILON) - 1 : Infinity;

  // 0. The eaters first: the fewest workers that gain stock.
  if (fed && !fed.draining) {
    for (const job of usable.filter((entry) => entry.resource === fed.resource)) {
      const need = Math.floor(level(job) + EPSILON) + 1;
      add(job, Math.max(0, Math.min(need, roomLeft(job), remaining)));
    }
  }

  // 1. Break even, soonest to run out first.
  while (remaining > 0) {
    let pick: PoolJobInput | undefined;
    let pickTime = Infinity;

    for (const job of usable) {
      const rate = net[job.resource] ?? 0;
      if (rate >= -EPSILON || !fits(job) || (alloc[job.jobId] ?? 0) >= limit(job)) {continue;}

      const time = Math.max(0, input.stock[job.resource] ?? 0) / -rate;
      if (time < pickTime) {
        pick = job;
        pickTime = time;
      }
    }

    if (!pick) {break;}

    const need = Math.ceil((-(net[pick.resource] ?? 0) - EPSILON) / pick.yieldPerWorker);
    add(pick, Math.max(1, Math.min(need, limit(pick) - (alloc[pick.jobId] ?? 0), roomLeft(pick), remaining)));
  }

  // 2. A first worker on every resource that has none, whatever its ratio,
  // skipping full storage.
  const staffed = new Set(input.jobs.filter((job) => (alloc[job.jobId] ?? 0) > 0).map((job) => job.resource));
  // Short of workers, the jobs already staffed keep theirs first.
  for (const job of [...usable].sort((x, y) => y.current - x.current)) {
    if (remaining <= 0) {break;}
    if (staffed.has(job.resource) || input.full.has(job.resource) || !fits(job)) {continue;}

    add(job, 1);
    staffed.add(job.resource);
  }

  // 3. The excess, by ratio, skipping full storage.
  const share = (job: PoolJobInput): number => {
    const weight = input.ratios[job.resource] ?? 0;
    const have = input.mode === 'workers' ? (alloc[job.jobId] ?? 0) : (net[job.resource] ?? 0);

    return have / weight;
  };
  const place = (eligible: (job: PoolJobInput) => boolean): void => {
    while (remaining > 0) {
      let pick: PoolJobInput | undefined;
      let pickScore = Infinity;

      for (const job of usable) {
        if (!fits(job) || !eligible(job)) {continue;}

        const score = share(job);
        const close = Math.abs(score - pickScore) <= TIE_TOLERANCE * Math.max(Math.abs(score), Math.abs(pickScore));
        const better = !pick
          || (close ? job.current > pick.current : score < pickScore);
        if (better) {
          pick = job;
          pickScore = score;
        }
      }

      if (!pick) {return;}

      add(pick, 1);
    }
  };

  const hasRatio = (job: PoolJobInput): boolean => (input.ratios[job.resource] ?? 0) > 0;
  place((job) => hasRatio(job) && !input.full.has(job.resource));
  // 4. Nowhere better: a full resource with a ratio, then any job.
  place(hasRatio);
  while (remaining > 0) {
    let pick: PoolJobInput | undefined;
    for (const job of input.jobs) {
      if (job.yieldPerWorker > EPSILON && fits(job) && (!pick || (alloc[job.jobId] ?? 0) < (alloc[pick.jobId] ?? 0))) {pick = job;}
    }
    if (!pick) {break;}

    add(pick, 1);
  }

  return alloc;
};
