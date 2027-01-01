/**
 * The research job pool's placement: a pure function over a way to price a
 * staffing. The engine supplies `evaluate`, which reports the real research
 * and discourse net rates a staffing gives (boosters, upkeep and all).
 *
 * The order of the rules:
 *  1. A feeder (a job that makes no research but something the research
 *     jobs live beside, like the scribe's manuscripts) gets workers while
 *     its resource's net rate is negative, unless its storage is full.
 *  2. Jobs with a ratio fill in proportion to it, up to their slots; a
 *     feeder with a full store is skipped.
 *  3. Every other job that is not a feeder is added one worker at a time
 *     wherever the research rate rises most, until a worker would add
 *     nothing or nobody is left. A feeder with no ratio stops at step 1.
 *
 * Discourse is a hard limit: no worker is placed in a job that eats discourse
 * if the net discourse would then be below zero. Workers who fit nowhere
 * under these rules are left out (they go back to the default job).
 */
export interface ResearchPoolJob {
  jobId: string;
  /** The most workers the job holds. */
  room: number;
  /** Whether the job eats discourse, so each worker has to be checked against the limit. */
  consumesDiscourse: boolean;
  /** A job that makes something other than research; its own resource is priced as `feed`. */
  feeder?: boolean;
  /** For a feeder: its storage is full, so it gets no worker. */
  feedFull?: boolean;
}

export interface ResearchPoolRates {
  /** Net research a tick. */
  research: number;
  /** Net discourse a tick. */
  discourse: number;
  /** Net rate of the feeders' resource a tick (none when there are no feeders). */
  feed?: number;
}

export interface ResearchPoolInput {
  total: number;
  jobs: ResearchPoolJob[];
  /** Whole-number ratios by job id; a job without one (or with 0) is left to the optimizer. */
  ratios: Record<string, number>;
  /** The rates of a staffing, by job id. */
  evaluate: (counts: Record<string, number>) => ResearchPoolRates;
}

const EPSILON = 1e-9;

export const allocateResearchPool = (input: ResearchPoolInput): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const job of input.jobs) {counts[job.jobId] = 0;}

  let remaining = Math.max(0, Math.floor(input.total));

  // The discourse limit: adding a worker to a discourse eater is only allowed
  // while the net stays at or above zero.
  const allowed = (job: ResearchPoolJob): ResearchPoolRates | null => {
    counts[job.jobId]!++;
    const rates = input.evaluate(counts);
    counts[job.jobId]!--;

    return job.consumesDiscourse && rates.discourse < -EPSILON ? null : rates;
  };

  // 1. The feeders, to break even. Asked again after each later placement: the
  // discourse a feeder eats may only be there once its producers are placed.
  const feeders = input.jobs.filter((job) => job.feeder && !job.feedFull);
  const feed = (): void => {
    for (const feeder of feeders) {
      while (remaining > 0 && counts[feeder.jobId]! < feeder.room && (input.evaluate(counts).feed ?? 0) < -EPSILON) {
        if (feeder.consumesDiscourse && allowed(feeder) === null) {break;}

        counts[feeder.jobId]!++;
        remaining--;
      }
    }
  };
  feed();

  // 2. The ratio'd jobs, one worker at a time to the one furthest below its share.
  const ratioed = input.jobs.filter((job) => (input.ratios[job.jobId] ?? 0) > 0 && !(job.feeder && job.feedFull));
  const blocked = new Set<string>();
  while (remaining > 0) {
    let pick: ResearchPoolJob | undefined;
    let pickScore = Infinity;

    for (const job of ratioed) {
      if (blocked.has(job.jobId) || counts[job.jobId]! >= job.room) {continue;}

      const score = counts[job.jobId]! / input.ratios[job.jobId]!;
      if (score < pickScore - EPSILON) {
        pick = job;
        pickScore = score;
      }
    }

    if (!pick) {break;}

    if (pick.consumesDiscourse && allowed(pick) === null) {
      blocked.add(pick.jobId);
      continue;
    }

    counts[pick.jobId]!++;
    remaining--;
    // The worker placed may make the discourse a held-back job was waiting for.
    blocked.clear();
    feed();
  }

  // 3. The rest to wherever research rises most.
  const free = input.jobs.filter((job) => (input.ratios[job.jobId] ?? 0) <= 0 && !job.feeder);
  let base = input.evaluate(counts);
  while (remaining > 0) {
    let best: ResearchPoolJob | undefined;
    let bestRates = base;
    let bestGain = EPSILON;

    for (const job of free) {
      if (counts[job.jobId]! >= job.room) {continue;}

      const rates = allowed(job);
      if (!rates) {continue;}

      const gain = rates.research - base.research;
      if (gain > bestGain) {
        best = job;
        bestRates = rates;
        bestGain = gain;
      }
    }

    if (!best) {break;}

    counts[best.jobId]!++;
    base = bestRates;
    remaining--;
    const before = remaining;
    feed();
    if (remaining !== before) {base = input.evaluate(counts);}
  }

  // 4. A worker with nowhere else to go stays in the pool as a feeder, even
  // into full storage, as long as the discourse is there.
  for (const feeder of input.jobs.filter((job) => job.feeder)) {
    while (remaining > 0 && counts[feeder.jobId]! < feeder.room && (!feeder.consumesDiscourse || allowed(feeder) !== null)) {
      counts[feeder.jobId]!++;
      remaining--;
    }
  }

  return counts;
};
