import { z } from 'zod';
import { JOB_POOLS, JOB_POOL_IDS } from '../data/jobPools.js';
import { JobPoolPrioritySchema } from '../types/worldState.js';

export const JOB_POOL_CONFIG_FORMAT = 'build-grow-job-pools';

const ConfigSchema = z.object({
  format: z.literal(JOB_POOL_CONFIG_FORMAT),
  version: z.literal(1),
  pools: z.record(z.string(), z.object({
    ratios: z.record(z.string(), z.number()),
    priorities: z.array(JobPoolPrioritySchema).optional(),
    builtInsAdded: z.array(z.string()).optional(),
  })),
});

/** The job pool setup as a file holds it: every pool's ratios and priorities, not its switch. */
export type JobPoolConfig = z.infer<typeof ConfigSchema>;

/** Read a job pool setup from a file's text, or undefined when it is not one. */
export const parseJobPoolConfig = (text: string): JobPoolConfig | undefined => {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return undefined;
  }

  const parsed = ConfigSchema.safeParse(json);
  if (!parsed.success) {return undefined;}

  const valid = Object.entries(parsed.data.pools).every(([poolId, pool]) => {
    const ids = (pool.priorities ?? []).map((priority) => priority.id);

    return JOB_POOL_IDS.includes(poolId)
      && new Set(ids).size === ids.length
      && (!JOB_POOLS[poolId]?.research || ids.length === 0);
  });

  return valid ? parsed.data : undefined;
};
