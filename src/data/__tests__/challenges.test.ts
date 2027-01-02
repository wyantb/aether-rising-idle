import { describe, expect, it } from 'vitest';
import { CHALLENGES } from '../challenges.js';

describe('challenge catalog', () => {
  it('gives every challenge its own short name, ignoring case', () => {
    expect.assertions(1);
    const names = CHALLENGES.map((challenge) => challenge.shortName.toUpperCase());
    const duplicates = names.filter((name, index) => names.indexOf(name) !== index);
    expect(duplicates).toEqual([]);
  });
});
