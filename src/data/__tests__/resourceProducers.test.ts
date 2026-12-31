import { describe, expect, it } from 'vitest';
import { JOBS } from '../jobs.js';
import { RESOURCE_DISPLAY_ORDER, RESOURCES } from '../resources.js';

describe('a resource\'s dedicated job', () => {
  it('is a job that produces it', () => {
    expect.assertions(1);
    const broken = RESOURCE_DISPLAY_ORDER.filter((key) => {
      const jobId = RESOURCES[key].production;

      return jobId !== null && !((JOBS[jobId]?.production[key] ?? 0) > 0);
    });

    expect(broken).toEqual([]);
  });
});
