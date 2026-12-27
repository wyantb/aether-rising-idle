import { JOBS } from './jobs.js';
import { RESOURCES } from './resources.js';
import type { ResourceCategory, ResourceEnum } from './resources.js';
import type { SimpleFaithBuyId } from './faithBuys.js';

/**
 * A job pool: a virtual job that hands the workers put in it to a family of
 * real jobs, so the player manages one number instead of many. The pool owns
 * no workers of its own; its size is the workers of the jobs it manages.
 *
 * The managed jobs are derived, not listed: every job with a building whose
 * production includes a resource of `category`, except a job tagged
 * `managedViaPool: false`. A pool's switch and ratios live in
 * `settings.jobPools`.
 */
export interface JobPoolDef {
  id: string;
  name: string;
  description: string;
  /** The Faith buy that unlocks the pool. */
  buyId: SimpleFaithBuyId;
  /** The resource category the pool's jobs produce. */
  category: ResourceCategory;
  /** The ratios a pool starts with; a resource not listed has none. */
  defaultRatios: Partial<Record<ResourceEnum, number>>;
}

export const JOB_POOLS: Record<string, JobPoolDef> = {
  raw: {
    id: 'raw',
    name: 'Raw Resource Pool',
    // TODO BRIAN: Claude-written copy, needs a flavor pass.
    description: 'Hands its people to the raw resource jobs: first so no raw resource runs short, then by the ratios set with the wrench.',
    buyId: 'raw_job_pool',
    category: 'rawMaterial',
    defaultRatios: { wood: 10, stone: 10 },
  },
};

/** How often, in seconds of ticks, a pool re-places its workers (it also does so when something it depends on changes). */
export const JOB_POOL_INTERVAL_SECONDS = 5;

export const JOB_POOL_IDS: readonly string[] = Object.keys(JOB_POOLS);

/** A job a pool manages, and the resource it is managed for. */
export interface JobPoolMember {
  jobId: string;
  resource: ResourceEnum;
}

const buildMembers = (pool: JobPoolDef): JobPoolMember[] => {
  const members: JobPoolMember[] = [];

  for (const job of Object.values(JOBS)) {
    if (job.buildingId === null || job.managedViaPool === false) {continue;}

    const resource = (Object.keys(job.production) as ResourceEnum[])
      .find((key) => (job.production[key] ?? 0) > 0 && RESOURCES[key]?.category === pool.category);
    if (resource) {members.push({ jobId: job.id, resource });}
  }

  return members;
};

const MEMBERS: Record<string, JobPoolMember[]> = Object.fromEntries(
  Object.values(JOB_POOLS).map((pool) => [pool.id, buildMembers(pool)]),
);

/** The jobs a pool manages, in catalog order. */
export const getJobPoolMembers = (poolId: string): readonly JobPoolMember[] => MEMBERS[poolId] ?? [];

/** The pool that manages a job, or undefined for a job no pool manages. */
export const getPoolOfJob = (jobId: string): JobPoolDef | undefined =>
  Object.values(JOB_POOLS).find((pool) => getJobPoolMembers(pool.id).some((member) => member.jobId === jobId));

/** The pools that manage a job producing `resource`. */
export const getPoolsForResource = (resource: string): JobPoolDef[] =>
  Object.values(JOB_POOLS).filter((pool) => getJobPoolMembers(pool.id).some((member) => member.resource === resource));

/** Copy a pool settings record so the copy shares no objects with the original. */
export const copyJobPoolSettings = (
  pools: Record<string, { enabled: boolean; ratios: Record<string, number> }> | undefined,
): Record<string, { enabled: boolean; ratios: Record<string, number> }> =>
  Object.fromEntries(Object.entries(pools ?? {}).map(([id, pool]) => [id, { enabled: pool.enabled, ratios: { ...pool.ratios } }]));
