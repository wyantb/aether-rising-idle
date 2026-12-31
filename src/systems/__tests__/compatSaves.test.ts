import { partialDeepStrictEqual } from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { describe, it, expect, vi } from 'vitest';
import { getGameState, resetGameState } from '../../hooks/useGameState.js';
import { useSaveActions } from '../../hooks/useSaveSystem.js';
import { serializeState } from '../saveSystem.js';
import { isJobTechLocked } from '../../data/jobs.js';
import type { SavePayload } from '../../types/saveFile.js';

/**
 * Every file in `__compat_saves__/` is a save exactly as a released build wrote
 * it, and every one must load in this build. This test only reads them: a
 * failure is fixed in the game, never in the save.
 */
const COMPAT_DIR = fileURLToPath(new URL('../../../__compat_saves__', import.meta.url));

const compatSaves = existsSync(COMPAT_DIR)
  ? readdirSync(COMPAT_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(COMPAT_DIR, join(entry.parentPath, entry.name)))
    .sort()
  : [];

/** The parts of a saved world that a load must carry over unchanged. */
const keptParts = (payload: SavePayload) => ({
  tick: payload.tick,
  gameTime: payload.gameTime,
  population: payload.population,
  resources: payload.resources,
  workers: Object.fromEntries(Object.entries(payload.jobs).map(([id, job]) => [id, job.workers])),
  buildingCounts: payload.buildingCounts,
  technologies: Object.fromEntries((payload.researchedTechnologies ?? []).map((id) => [id, true])),
  villages: Object.fromEntries((payload.exploration?.villages ?? []).map((v) => [v.id, v.status])),
  monuments: payload.monuments ?? {},
  loops: payload.prestige?.rebirthCount ?? 0,
});

/**
 * A job whose tech the save has not researched holds nobody, so the loaded
 * world has those people on the default job.
 */
const releaseLockedJobs = (kept: ReturnType<typeof keptParts>, payload: SavePayload): ReturnType<typeof keptParts> => {
  const workers: Record<string, number> = { ...kept.workers };
  for (const jobId of Object.keys(workers)) {
    if (!isJobTechLocked(jobId, payload.researchedTechnologies ?? [])) {continue;}
    workers[payload.defaultJob!]! += workers[jobId]!;
    workers[jobId] = 0;
  }

  return { ...kept, workers };
};

/**
 * Import one save the way the Settings panel does, into a new game. Throws
 * when the game refuses it, or loads it with parts missing.
 */
const loadCompatSave = async (name: string): Promise<void> => {
  const bytes = readFileSync(join(COMPAT_DIR, name));

  resetGameState();
  const result = await useSaveActions().importFromFile(new File([bytes], name));

  if (!result.ok) {
    throw new Error(`refused (${result.code}): ${result.error}`);
  }

  // The file as written, read without the game's loader, so that anything the
  // loader drops shows up as a difference.
  const gzipped = bytes[0] === 0x1f && bytes[1] === 0x8b;
  const written = JSON.parse((gzipped ? gunzipSync(bytes) : bytes).toString('utf8')) as { state: SavePayload };
  const expected = releaseLockedJobs(keptParts(written.state), written.state);
  const loaded = keptParts(serializeState(getGameState().gameEngine.getState()));

  const changed = (Object.keys(expected) as (keyof typeof expected)[]).filter((part) => {
    try {
      // The load may add to a part (a new job, a new resource), never lose from it.
      partialDeepStrictEqual(loaded[part], expected[part]);

      return false;
    } catch {
      return true;
    }
  });

  if (changed.length > 0) {
    throw new Error(`loaded, but these differ from the file: ${changed.join(', ')}`);
  }
};

describe('compatibility saves', () => {
  it('has nothing it cannot load in __compat_saves__/', async () => {
    expect.assertions(1);
    const failures: string[] = [];
    const warn = vi.spyOn(console, 'warn');

    for (const name of compatSaves) {
      warn.mockClear();

      try {
        await loadCompatSave(name);
      } catch (error) {
        failures.push(`${name}: ${(error as Error).message}`);
      }

      // The loader warns and carries on when it drops something it no longer knows.
      failures.push(...warn.mock.calls
        .map((call) => String(call[0]))
        .filter((message) => message.startsWith('Save contains unknown'))
        .map((message) => `${name}: ${message}`));
    }

    warn.mockRestore();
    resetGameState();
    expect(failures).toEqual([]);
  });
});
