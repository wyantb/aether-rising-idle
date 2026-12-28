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
  /** The jobs' `poolGroup` this pool takes; plain jobs when omitted. */
  group?: 'cultural';
  /** The Jobs tab category filter that keeps the pool's row (`raw`, `manufactured`), and the row's pill. */
  filterCategory: string;
  pill: { label: string; className: string; tooltip: string };
  /**
   * The ratios a pool starts with and the wrench's Restore Default Ratios
   * returns to; a resource not listed has none. Every resource a pool manages is
   * listed, 0s included, so a default can be tuned in place. The manufactured
   * and cultural ones follow the bills of the first three monuments, scaled so
   * the largest is 100.
   */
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
    filterCategory: 'raw',
    pill: { label: 'Raw', className: 'pill pill-raw', tooltip: 'Manages raw material jobs' },
    defaultRatios: { wood: 50, stone: 50, copper: 2, tin: 2, iron_ore: 0, coal: 0, lime: 0, sand: 0, zinc: 0 },
  },
  manufactured: {
    id: 'manufactured',
    name: 'Manufactured Resource Pool',
    // TODO BRIAN: Claude-written copy, needs a flavor pass.
    description: 'Hands its people to the manufacturing jobs: first so no manufactured resource runs short, then by the ratios set with the wrench. It assumes the inputs will be there; the raw pool and your own mines have to keep up.',
    buyId: 'manufactured_job_pool',
    category: 'manufactured',
    filterCategory: 'manufactured',
    pill: { label: 'Mfg', className: 'pill pill-manufactured pill-tier-1', tooltip: 'Manages manufacturing jobs' },
    defaultRatios: { clay: 100, bronze: 12, paper: 20, iron: 12, concrete: 51, glass: 14, steel: 2, brass: 2, steam_parts: 0 },
  },
  cultural: {
    id: 'cultural',
    name: 'Cultural Resource Pool',
    // TODO BRIAN: Claude-written copy, needs a flavor pass.
    description: 'Hands its people to the cultural jobs: first so no cultural resource runs short, then by the ratios set with the wrench. It assumes the inputs will be there; the raw pool and your own mines have to keep up.',
    buyId: 'cultural_job_pool',
    category: 'manufactured',
    group: 'cultural',
    filterCategory: 'manufactured',
    pill: { label: 'Mfg', className: 'pill pill-manufactured pill-tier-1', tooltip: 'Manages cultural jobs' },
    defaultRatios: { plays: 100, manuscript: 21, discourse: 0, painting: 17, sculpture: 17, curios: 11 },
  },
};

/** The ratios are whole numbers from 0 to this. */
export const MAX_JOB_POOL_RATIO = 100;

/** A ratio as the pool uses it: a whole number from 0 to `MAX_JOB_POOL_RATIO`. */
export const clampJobPoolRatio = (ratio: number): number =>
  Number.isFinite(ratio) ? Math.min(MAX_JOB_POOL_RATIO, Math.max(0, Math.round(ratio))) : 0;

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
    if (job.buildingId === null || job.managedViaPool === false || job.poolGroup !== pool.group) {continue;}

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
