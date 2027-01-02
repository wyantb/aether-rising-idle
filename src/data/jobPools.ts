import { JOBS } from './jobs.js';
import { RESOURCES } from './resources.js';
import type { ResourceCategory, ResourceEnum } from './resources.js';
import type { SimpleFaithBuyId } from './faithBuys.js';
import type { JobPoolCondition, JobPoolSettings } from '../types/worldState.js';

/** A priority a pool hands out by itself; from then on it is the player's to edit or delete. */
export interface BuiltInPriority {
  id: string;
  name: string;
  condition: JobPoolCondition;
  /** The whole ratio list. When omitted, the pool's own ratios as they stand are copied. */
  ratios?: Record<string, number>;
  /** Ratios set on top of that list, once, when the priority is handed out. */
  overlayOnCreate?: Record<string, number>;
  /** Handed out only once the Building Queue is owned too. */
  needsBuildingQueue?: boolean;
}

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
  /** The name on the pool's row on a narrow screen. */
  shortName: string;
  description: string;
  /** The Faith buy that unlocks the pool. */
  buyId: SimpleFaithBuyId;
  /** The resource category the pool's jobs produce. */
  category: ResourceCategory;
  /** The jobs' `poolGroup` this pool takes; plain jobs when omitted. */
  group?: 'cultural' | 'research';
  /**
   * Set for the research pool, whose placement is its own (`allocateResearchPool`).
   * Its members are every job of the `group`, managed for `resource` unless the
   * job makes something else instead (the scribe's manuscripts), and its
   * ratios are keyed by job id instead of resource.
   */
  research?: { resource: ResourceEnum };
  /** The Jobs tab category filter that keeps the pool's row (`raw`, `manufactured`), and the row's pill. */
  filterCategory: string;
  pill: { label: string; className: string; tooltip: string };
  /**
   * The ratios a pool starts with and the wrench's Restore Default Ratios
   * returns to; a resource not listed has none. Every resource a pool manages is
   * listed, 0s included, so a default can be tuned in place. Each is scaled so
   * the largest is 100.
   *
   * Most pools manage resource's rate/s net income; research behaves differently and optimizes a few goals,
   * principally research/s while not losing discourse.
   * Via listed jobs instead of listed resources.
   */
  defaultRatios: Record<string, number>;
  /** The priorities the pool starts with, top first. The research pool takes none. */
  builtInPriorities?: BuiltInPriority[];
}

export const JOB_POOLS: Record<string, JobPoolDef> = {
  raw: {
    id: 'raw',
    name: 'Raw Resource Pool',
    shortName: 'Raw Resources',
    description: 'A virtual job pool; the people allocated here work raw resource production. First, farmers keep everyone fed, easing off while food is near full. Then the rest go first so no raw resource runs out for the jobs that need it, and then by the ratios set with the wrench (including pool priorities).',
    buyId: 'raw_job_pool',
    category: 'rawMaterial',
    filterCategory: 'raw',
    pill: { label: 'Raw', className: 'pill pill-raw', tooltip: 'Manages raw material jobs' },
    defaultRatios: { food: 0, wood: 60, stone: 60, copper: 0, tin: 0, iron_ore: 0, coal: 0, lime: 0, sand: 0, zinc: 0 },
    builtInPriorities: [
      {
        id: 'builtin_short_copper_tin',
        name: 'Missing copper/tin',
        condition: { kind: 'short', resources: ['copper', 'tin'] },
        overlayOnCreate: { copper: 30, tin: 30 },
        needsBuildingQueue: true,
      },
    ],
  },
  manufactured: {
    id: 'manufactured',
    name: 'Manufactured Resource Pool',
    shortName: 'Manufactured Resources',
    description: 'A virtual job pool; the people allocated here work manufactured resource production. First so no manufactured resource runs short, then by the ratios set with the wrench (including pool priorities). It assumes each job can be staffed usefully; jobs may get overallocated if any resource inputs are actually running short.',
    buyId: 'manufactured_job_pool',
    category: 'manufactured',
    filterCategory: 'manufactured',
    pill: { label: 'Mfg', className: 'pill pill-manufactured pill-tier-1', tooltip: 'Manages manufacturing jobs' },
    // The early city, where libraries and academias kinda all the research cap and every top priority, we'll boost clay/paper plenty
    defaultRatios: { clay: 100, paper: 82, bronze: 60, concrete: 75, iron: 63, glass: 19, steel: 9, brass: 2, steam_parts: 0 },
    builtInPriorities: [
      {
        id: 'builtin_rocket',
        name: 'Building the rocket',
        condition: { kind: 'project', project: 'rocket' },
        // Steam parts first, which fills the fitters; the rest of the workers as for a developed city.
        ratios: { clay: 100, paper: 81, concrete: 23, bronze: 14, iron: 12, glass: 12, steel: 1, brass: 1, steam_parts: 100 },
      },
      {
        id: 'builtin_yyn_monuments',
        name: 'Building multi-monument (y/y/n)',
        condition: { kind: 'buildingAll', monumentIds: ['temple_of_the_grand_forge', 'monument_of_the_unknown'] },
        // Their manufactured bills together, scaled so the largest is 100.
        ratios: { clay: 100, bronze: 12, paper: 20, iron: 12, concrete: 51, glass: 14, steel: 2, brass: 2, steam_parts: 0 },
      },
      {
        id: 'builtin_yny_monuments',
        name: 'Building multi-monument (y/n/y)',
        condition: { kind: 'buildingAll', monumentIds: ['temple_of_the_grand_forge', 'temple_of_the_muse'] },
        // Their manufactured bills together, scaled so the largest is 100, with a little clay and
        // paper so neither stops.
        // then edited a little arbitrarily by brian, bumping up clay and concrete down, so it's a little more generalist
        ratios: { clay: 40, bronze: 30, paper: 20, iron: 30, concrete: 80, glass: 30, steel: 0, brass: 0, steam_parts: 0 },
      },
      {
        id: 'builtin_forge',
        name: 'Building the Grand Forge',
        condition: { kind: 'buildingAny', monumentIds: ['temple_of_the_grand_forge'] },
        // The manufactured part of the Grand Forge's bill, scaled so the largest is 100, with
        // a little clay and paper so neither stops.
        ratios: { clay: 20, bronze: 100, paper: 20, iron: 100, concrete: 85, glass: 33, steel: 0, brass: 0, steam_parts: 0 },
      },
      {
        id: 'builtin_unknown_or_muse',
        name: 'Building other core monuments',
        condition: { kind: 'buildingAny', monumentIds: ['monument_of_the_unknown', 'temple_of_the_muse'] },
        // For the Unknown or the Muse: their manufactured bills (clay 100, concrete 43, glass 11)
        // averaged with a building-cost list in which each building's bill counts as one vote split
        // by resource.
        // paper bumped up semi-arbitrarily; stocking it tends to pay off (27 nat -> 37)
        ratios: { clay: 100, concrete: 67, iron: 34, paper: 37, bronze: 19, glass: 18, steel: 5, brass: 1, steam_parts: 0 },
      },
      {
        id: 'builtin_learned_society',
        name: 'Learned Society researched',
        condition: { kind: 'researched', techIds: ['learned_society'] },
        // For a developed city: the manufactured resources its buildings have cost in all, copy by
        // copy, scaled so the largest is 100. Brass rounds to nothing and is held at 1.
        ratios: { clay: 100, paper: 81, concrete: 23, bronze: 14, iron: 12, glass: 12, steel: 1, brass: 1, steam_parts: 0 },
      },
    ],
  },
  cultural: {
    id: 'cultural',
    name: 'Cultural Resource Pool',
    shortName: 'Cultural Resources',
    description: 'A virtual job pool; the people allocated here work cultural resource production. First so no cultural resource runs short, then by the ratios set with the wrench (including pool priorities). It assumes each job can be staffed usefully; jobs may get overallocated if any resource inputs are actually running short.',
    buyId: 'cultural_job_pool',
    category: 'manufactured',
    group: 'cultural',
    filterCategory: 'manufactured',
    pill: { label: 'Mfg', className: 'pill pill-manufactured pill-tier-1', tooltip: 'Manages cultural jobs' },
    // Plays first, since buildings spend them. The arts build up a stock, sculpture ahead as it
    // pays the most cultural influence per worker.
    defaultRatios: { plays: 100, painting: 8, sculpture: 14, curios: 7 },
    builtInPriorities: [
      {
        id: 'builtin_muse',
        name: 'Building the Muse',
        condition: { kind: 'buildingAny', monumentIds: ['temple_of_the_muse'] },
        // The cultural part of the Muse's bill, scaled so the largest is 100.
        ratios: { plays: 100, painting: 17, sculpture: 17, curios: 11 },
      },
    ],
  },
  research: {
    id: 'research',
    name: 'Research Pool',
    shortName: 'Research Pool',
    description: 'A virtual job pool; the people allocated here work scientific jobs. First supplies the jobs with a ratio, e.g. enough scribes to keep manuscripts from running short, then whichever of the others adds the most research a second, never letting discourse run negative; ratios and options available with the wrench (including pool priorities).',
    buyId: 'research_job_pool',
    category: 'metaphysical',
    group: 'research',
    research: { resource: 'research' },
    filterCategory: 'scientific',
    pill: { label: 'Sci', className: 'pill pill-scientific', tooltip: 'Manages research jobs' },
    defaultRatios: { philosopher: 50, researcher: 0, research_assistant: 0, librarian: 0, chief: 0, scribe: 8 },
  },
};

/** The ratios are whole numbers from 0 to this. */
export const MAX_JOB_POOL_RATIO = 100;

/** A ratio as the pool uses it: a whole number from 0 to `MAX_JOB_POOL_RATIO`. */
export const clampJobPoolRatio = (ratio: number): number =>
  Number.isFinite(ratio) ? Math.min(MAX_JOB_POOL_RATIO, Math.max(0, Math.round(ratio))) : 0;

/** How often, in seconds of ticks, a pool re-places its workers (it also does so when something it depends on changes). */
export const JOB_POOL_INTERVAL_SECONDS = 1;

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

    if (pool.research) {
      // A job that makes no research (the librarian and chief boost it) is managed for research too;
      // one that makes something else instead, like the scribe's manuscripts, for that.
      const own = (Object.keys(job.production) as ResourceEnum[]).find((key) => (job.production[key] ?? 0) > 0);
      const makesResearch = (job.production[pool.research.resource] ?? 0) > 0;
      members.push({ jobId: job.id, resource: own && !makesResearch ? own : pool.research.resource });
      continue;
    }

    const resource = (Object.keys(job.production) as ResourceEnum[])
      .find((key) => (job.production[key] ?? 0) > 0 && RESOURCES[key]?.category === pool.category);
    if (resource) {members.push({ jobId: job.id, resource });}
  }

  return members;
};

const MEMBERS: Record<string, JobPoolMember[]> = Object.fromEntries(
  Object.values(JOB_POOLS).map((pool) => [pool.id, buildMembers(pool)]),
);

/** The key a member's ratio is stored under: the resource, or the job for the research pool. */
export const getJobPoolRatioKey = (poolId: string, member: JobPoolMember): string =>
  JOB_POOLS[poolId]?.research ? member.jobId : member.resource;

/** The jobs a pool manages, in catalog order. */
export const getJobPoolMembers = (poolId: string): readonly JobPoolMember[] => MEMBERS[poolId] ?? [];

/** The pool that manages a job, or undefined for a job no pool manages. */
export const getPoolOfJob = (jobId: string): JobPoolDef | undefined =>
  Object.values(JOB_POOLS).find((pool) => getJobPoolMembers(pool.id).some((member) => member.jobId === jobId));

/** The pools that manage a job producing `resource`. */
export const getPoolsForResource = (resource: string): JobPoolDef[] =>
  Object.values(JOB_POOLS).filter((pool) => getJobPoolMembers(pool.id).some((member) => member.resource === resource));

const copyCondition = (condition: JobPoolCondition): JobPoolCondition => {
  if (condition.kind === 'short') {return { kind: condition.kind, resources: [...condition.resources] };}
  if (condition.kind === 'researched') {return { kind: condition.kind, techIds: [...condition.techIds] };}
  if (condition.kind === 'project') {return { ...condition };}

  return { kind: condition.kind, monumentIds: [...condition.monumentIds] };
};

/** Copy a priority so the copy shares no objects with the original. */
export const copyJobPoolPriority = <T extends NonNullable<JobPoolSettings['priorities']>[number]>(priority: T): T => ({
  ...priority,
  condition: copyCondition(priority.condition),
  ratios: { ...priority.ratios },
});

/** Copy a pool settings record so the copy shares no objects with the original. */
export const copyJobPoolSettings = (
  pools: Record<string, JobPoolSettings> | undefined,
): Record<string, JobPoolSettings> =>
  Object.fromEntries(Object.entries(pools ?? {}).map(([id, pool]) => [id, {
    ...(pool.enabled === undefined ? {} : { enabled: pool.enabled }),
    ratios: { ...pool.ratios },
    ...(pool.priorities ? { priorities: pool.priorities.map(copyJobPoolPriority) } : {}),
    ...(pool.builtInsAdded ? { builtInsAdded: [...pool.builtInsAdded] } : {}),
  }]));
