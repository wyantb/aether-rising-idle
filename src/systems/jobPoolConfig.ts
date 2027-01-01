import { z } from 'zod';
import { JOB_POOLS, JOB_POOL_IDS, MAX_JOB_POOL_RATIO, getJobPoolMembers, getJobPoolRatioKey } from '../data/jobPools.js';
import { MONUMENTS } from '../data/monuments.js';
import { getTechnology } from '../data/technologies.js';
import { JobPoolPrioritySchema } from '../types/worldState.js';
import type { JobPoolCondition } from '../types/worldState.js';

export const JOB_POOL_CONFIG_FORMAT = 'build-grow-job-pools';

const RatiosSchema = z.record(z.string(), z.number().int().min(0).max(MAX_JOB_POOL_RATIO));

const ConfigSchema = z.object({
  format: z.literal(JOB_POOL_CONFIG_FORMAT),
  version: z.literal(1),
  pools: z.record(z.string(), z.object({
    ratios: RatiosSchema,
    priorities: z.array(JobPoolPrioritySchema.extend({ ratios: RatiosSchema })),
    builtInsAdded: z.array(z.string()),
  })),
});

/** The job pool setup as a file holds it: every pool's ratios and priorities, not its switch. */
export type JobPoolConfig = z.infer<typeof ConfigSchema>;

/** A file read as a job pool setup, or what is wrong with it. */
export type JobPoolConfigResult = { ok: true; config: JobPoolConfig } | { ok: false; error: string };

/** The names a pool's ratio lists may use. */
export const getJobPoolRatioKeys = (poolId: string): string[] => [...new Set([
  ...getJobPoolMembers(poolId).map((member) => getJobPoolRatioKey(poolId, member)),
  ...Object.keys(JOB_POOLS[poolId]?.defaultRatios ?? {}),
])];

/** The ids a condition of a pool's priority may list: resources, monuments or technologies. */
export const isJobPoolConditionId = (poolId: string, condition: JobPoolCondition, id: string): boolean => {
  if (condition.kind === 'short') {return getJobPoolMembers(poolId).some((member) => member.resource === id);}
  if (condition.kind === 'researched') {return getTechnology(id) !== undefined;}

  return MONUMENTS.some((monument) => monument.id === id);
};

const conditionIds = (condition: JobPoolCondition): string[] => {
  if (condition.kind === 'short') {return condition.resources;}
  if (condition.kind === 'researched') {return condition.techIds;}

  return condition.kind === 'project' ? [] : condition.monumentIds;
};

/** The path of the first entry of `raw` that parsing dropped as unknown. */
const findUnknownEntry = (raw: unknown, parsed: unknown, path: string): string | undefined => {
  if (typeof raw !== 'object' || raw === null) {return undefined;}

  for (const [key, value] of Object.entries(raw)) {
    const at = path === '' ? key : `${path}.${key}`;
    if (!Object.hasOwn(parsed as object, key)) {return at;}

    const found = findUnknownEntry(value, (parsed as Record<string, unknown>)[key], at);
    if (found !== undefined) {return found;}
  }

  return undefined;
};

/** What the schema cannot say: every name in the file has to be one the game knows. */
const findUnknownName = (config: JobPoolConfig): string | undefined => {
  for (const [poolId, pool] of Object.entries(config.pools)) {
    const at = `pools.${poolId}`;
    if (!JOB_POOL_IDS.includes(poolId)) {return `${at}: there is no such pool`;}

    const keys = new Set(getJobPoolRatioKeys(poolId));
    const lists = [{ at: `${at}.ratios`, ratios: pool.ratios }, ...pool.priorities
      .map((priority, i) => ({ at: `${at}.priorities.${i}.ratios`, ratios: priority.ratios }))];
    for (const list of lists) {
      const names = Object.keys(list.ratios);
      if (names.length === 0) {return `${list.at}: no ratios listed`;}

      const unknown = names.find((name) => !keys.has(name));
      if (unknown !== undefined) {return `${list.at}: "${unknown}" is not in this pool`;}
    }

    if (JOB_POOLS[poolId]?.research && pool.priorities.length > 0) {return `${at}.priorities: this pool takes none`;}

    const seen = new Set<string>();
    for (const [i, priority] of pool.priorities.entries()) {
      if (seen.has(priority.id)) {return `${at}.priorities.${i}.id: "${priority.id}" is used twice`;}
      seen.add(priority.id);

      const unknown = conditionIds(priority.condition).find((id) => !isJobPoolConditionId(poolId, priority.condition, id));
      if (unknown !== undefined) {return `${at}.priorities.${i}.condition: "${unknown}" is not known`;}
    }

    const builtIns = JOB_POOLS[poolId]?.builtInPriorities?.map((entry) => entry.id) ?? [];
    const unknown = pool.builtInsAdded.find((id) => !builtIns.includes(id));
    if (unknown !== undefined) {return `${at}.builtInsAdded: "${unknown}" is not known`;}
  }

  return undefined;
};

/** Read a job pool setup from a file's text. Anything wrong anywhere refuses the whole file. */
export const parseJobPoolConfig = (text: string): JobPoolConfigResult => {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    // TODO BRIAN
    return { ok: false, error: 'it is not valid JSON' };
  }

  const parsed = ConfigSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;

    return { ok: false, error: `${issue.path.join('.') || 'file'}: ${issue.message}` };
  }

  // TODO BRIAN: this and the reasons in `findUnknownName`.
  const extra = findUnknownEntry(json, parsed.data, '');
  const error = extra === undefined ? findUnknownName(parsed.data) : `${extra}: unknown entry`;

  return error === undefined ? { ok: true, config: parsed.data } : { ok: false, error };
};
