import { describe, expect, it } from 'vitest';
import GameEngine from '../gameEngine.js';
import { createTestWorld, type WorldOverrides } from './testWorld.js';
import { GOALS, type GoalPart } from '../../data/goals.js';
import { getBuildingType } from '../../data/buildings.js';
import { JOBS } from '../../data/jobs.js';
import { getTechnology } from '../../data/technologies.js';
import { getCurrentGoal, getGoalTechPath } from '../goals.js';
import { deserializePayload, serializeState } from '../saveSystem.js';

const goal = (id: string) => GOALS.find((g) => g.id === id)!;

/** An engine that has had one notification, so its goals are up to date. */
const settled = (overrides: WorldOverrides = {}) => {
  const engine = new GameEngine(createTestWorld(overrides));
  engine.setPaused(false);

  return engine;
};

const done = (engine: GameEngine) => engine.getState().goalsDone;
const current = (engine: GameEngine) => getCurrentGoal(engine.getState())?.id;

const FIRST_BUILDINGS = ['hut', 'lumberjack', 'quarry', 'farm', 'farm'];
const OPENING = GOALS.slice(0, GOALS.findIndex((g) => g.id === 'food')).map((g) => g.id);

const BEFORE_STORY = GOALS.slice(0, GOALS.findIndex((g) => g.id === 'view-story')).map((g) => g.id);

describe('first loop goals', () => {
  it('start at the first goal in a new world', () => {
    expect.assertions(2);
    const engine = settled();
    expect(current(engine)).toBe(GOALS[0]!.id);
    expect(done(engine)).toEqual([]);
  });

  it('stay finished after the buildings are gone', () => {
    expect.assertions(2);
    const engine = settled({ buildings: FIRST_BUILDINGS });
    expect(done(engine)).toContain('first-buildings');
    engine.getState().buildingCounts['hut'] = 0;
    engine.setPaused(false);
    expect(current(engine)).toBe('first-workers');
  });

  it('pass over a goal met ahead of its turn', () => {
    expect.assertions(2);
    const engine = settled({ researchedTechs: ['hierarchy'] });
    expect(done(engine)).toContain('hierarchy');
    expect(current(engine)).toBe('first-buildings');
  });

  it('pass over the food goal when enough is banked on its turn', () => {
    expect.assertions(1);
    const engine = settled({ resources: { food: 100 } });
    engine.getState().goalsDone.push(...OPENING);
    engine.setPaused(false);
    expect(current(engine)).toBe('library');
  });

  it('hold the food goal until enough is banked, then keep it finished', () => {
    expect.assertions(3);
    const part = goal('food').parts[0]! as Extract<GoalPart, { kind: 'food' }>;
    const engine = settled({ resources: { food: part.count - 1 } });
    engine.getState().goalsDone.push(...OPENING);
    engine.setPaused(false);
    expect(current(engine)).toBe('food');
    engine.getState().resources.food = part.count;
    engine.setPaused(false);
    expect(current(engine)).toBe('library');
    engine.getState().resources.food = 0;
    engine.setPaused(false);
    expect(current(engine)).toBe('library');
  });

  it('do not record food banked ahead of the goal\'s turn', () => {
    expect.assertions(1);
    const engine = settled({ resources: { food: 100 } });
    expect(done(engine)).not.toContain('food');
  });

  it('hold the story goal while an entry is unread', () => {
    expect.assertions(3);
    const engine = settled();
    engine.addStoryEntry({ type: 'story', text: 'beat', gameTime: 0 });
    engine.getState().goalsDone.push(...BEFORE_STORY);
    engine.setPaused(false);
    expect(current(engine)).toBe('view-story');
    engine.markAllStoryRead();
    expect(current(engine)).toBe('befriend-village');
    engine.addStoryEntry({ type: 'story', text: 'later beat', gameTime: 0 });
    expect(current(engine)).toBe('befriend-village');
  });

  it('pass over the story goal when nothing is unread on its turn', () => {
    expect.assertions(2);
    const engine = settled();
    engine.markAllStoryRead();
    expect(done(engine)).not.toContain('view-story');
    engine.getState().goalsDone.push(...BEFORE_STORY);
    engine.setPaused(false);
    expect(current(engine)).toBe('befriend-village');
  });

  it('ask a world past the village to read its story only while an entry is unread', () => {
    expect.assertions(2);
    const past = (unread: boolean) => {
      const engine = settled();
      engine.markAllStoryRead();
      if (unread) {engine.addStoryEntry({ type: 'story', text: 'beat', gameTime: 0 });}
      engine.getState().goalsDone.push(...BEFORE_STORY, 'befriend-village');
      engine.setPaused(false);

      return current(engine);
    };
    expect(past(true)).toBe('view-story');
    expect(past(false)).toBe('iron');
  });

  it('do not send a world with a working smith back to the steps before it', () => {
    expect.assertions(1);
    const engine = settled();
    const before = GOALS.slice(0, GOALS.findIndex((g) => g.id === 'bronze-hoe')).map((g) => g.id);
    engine.getState().goalsDone.push(...before, 'smith');
    engine.setPaused(false);
    expect(current(engine)).toBe('more-tools');
  });

  it('finish a choice of techs on any one of them', () => {
    const part = goal('more-tools').parts[0]! as Extract<GoalPart, { kind: 'anyTech' }>;
    expect.assertions(part.ids.length);
    for (const id of part.ids) {
      expect(done(settled({ researchedTechs: [id] }))).toContain('more-tools');
    }
  });

  it('leave only time travel once a monument stands and a village is friendly', () => {
    expect.assertions(1);
    const engine = settled({ monuments: { temple_of_the_grand_forge: 1 }, friendlyVillages: 1 });
    expect(current(engine)).toBe('time-travel');
  });

  it('still ask to befriend a village when a monument stands first', () => {
    expect.assertions(1);
    const engine = settled({ monuments: { temple_of_the_grand_forge: 1 } });
    expect(current(engine)).toBe('befriend-village');
  });

  it('are gone after the first loop', () => {
    expect.assertions(1);
    const world = createTestWorld();
    world.prestige.rebirthCount = 1;
    expect(getCurrentGoal(world)).toBeNull();
  });

  it('keep tracking while the header is switched off', () => {
    expect.assertions(2);
    const world = createTestWorld({ buildings: FIRST_BUILDINGS });
    world.settings.showFirstLoopTutorial = false;
    const engine = new GameEngine(world);
    engine.setPaused(false);
    expect(done(engine)).toContain('first-buildings');
    engine.setShowFirstLoopTutorial(true);
    expect(current(engine)).toBe('first-workers');
  });

  it('survive a save, and load from a save that has none', () => {
    expect.assertions(3);
    const engine = settled({ buildings: FIRST_BUILDINGS });
    engine.setShowFirstLoopTutorial(false);
    const payload = serializeState(engine.getState());
    const loaded = deserializePayload(payload);
    expect(loaded.goalsDone).toEqual(done(engine));
    expect(loaded.settings.showFirstLoopTutorial).toBe(false);

    const old = structuredClone(payload) as Partial<typeof payload>;
    delete old.goalsDone;
    delete (old.settings as Partial<typeof payload.settings>).showFirstLoopTutorial;
    const world = deserializePayload(old as typeof payload);
    expect([world.goalsDone, world.settings.showFirstLoopTutorial]).toEqual([[], true]);
  });

  it('name only things the game has', () => {
    const parts = GOALS.flatMap((g) => g.parts);
    expect.assertions(1 + parts.filter((p) => p.kind === 'building' || p.kind === 'job' || p.kind === 'tech').length);
    expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length);
    for (const part of parts) {
      if (part.kind === 'building') {expect(getBuildingType(part.id)).toBeDefined();}
      if (part.kind === 'job') {expect(JOBS[part.id]).toBeDefined();}
      if (part.kind === 'tech') {expect(getTechnology(part.id)).toBeDefined();}
    }
  });

  it('list the library\'s techs from the tech tree, prerequisites first', () => {
    const { techs } = getGoalTechPath(goal('library'));
    const needed = ['pottery_studio', 'paper_mill', 'library'].flatMap((id) => getBuildingType(id)!.requiresTechs as string[]);
    expect.assertions(needed.length + techs.flatMap((id) => getTechnology(id)!.prereqs).length);
    for (const id of needed) {expect(techs).toContain(id);}
    techs.forEach((id, index) => {
      for (const prereq of getTechnology(id)!.prereqs) {
        expect(techs.slice(0, index)).toContain(prereq);
      }
    });
  });
});
