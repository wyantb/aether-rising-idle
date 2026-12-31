/**
 * The first loop tutorial's rules. Every function reads a `WorldState`, so the
 * engine and the reactive store share them. See `game_design/goals.md`.
 */

import { GOALS, type Goal, type GoalPart } from '../data/goals.js';
import { BUILDING_TYPES, getBuildingDisplayName, getBuildingType, type BuildingId } from '../data/buildings.js';
import { JOBS } from '../data/jobs.js';
import { MONUMENTS } from '../data/monuments.js';
import { getTechnology } from '../data/technologies.js';
import type { WorldState } from '../types/worldState.js';

export interface GoalPartProgress {
  label: string;
  current: number;
  target: number;
}

const pluralize = (name: string, count: number): string => {
  if (count <= 1) {return name;}

  return name.endsWith('y') ? `${name.slice(0, -1)}ies` : `${name}s`;
};

const hasMonument = (state: WorldState): boolean =>
  MONUMENTS.some((m) => (state.monuments[m.id]?.completed ?? 0) > 0);

/** How far one part of a goal has come. */
export const getGoalPartProgress = (state: WorldState, part: GoalPart): GoalPartProgress => {
  switch (part.kind) {
    case 'building': {
      const type = getBuildingType(part.id);

      return {
        label: pluralize(type ? getBuildingDisplayName(type, new Set(state.researchedTechnologies)) : part.id, part.count),
        current: state.buildingCounts[part.id] ?? 0,
        target: part.count,
      };
    }
    case 'job': {
      const name = JOBS[part.id]?.name ?? part.id;
      // Some jobs share their building's name, so a goal listing both would read twice.
      const label = BUILDING_TYPES.some((type) => type.name === name) ? `${name} at work` : pluralize(name, part.count);

      return {
        label,
        current: state.jobs[part.id]?.workers ?? 0,
        target: part.count,
      };
    }
    case 'tech':
      return {
        label: getTechnology(part.id)?.name ?? part.id,
        current: state.researchedTechnologies.includes(part.id) ? 1 : 0,
        target: 1,
      };
    case 'anyTech':
      return {
        label: 'Any one',
        current: part.ids.some((id) => state.researchedTechnologies.includes(id)) ? 1 : 0,
        target: 1,
      };
    case 'village': {
      const status = state.exploration.villages.find((v) => v.id === part.id)?.status;
      const met = status === 'friendly' || status === part.status;

      return { label: part.status === 'friendly' ? 'Befriended' : 'Discovered', current: met ? 1 : 0, target: 1 };
    }
    case 'monument':
      return {
        label: MONUMENTS.find((m) => m.id === part.id)?.name ?? part.id,
        current: hasMonument(state) ? 1 : 0,
        target: 1,
      };
    case 'story':
      return { label: 'Story', current: state.storyLog.every((entry) => entry.read) ? 1 : 0, target: 1 };
    case 'food':
      return { label: 'Food', current: Math.max(0, Math.floor(state.resources.food)), target: part.count };
    case 'rebirth':
      return { label: 'Loop', current: 0, target: 1 };
  }
};

export const isFirstLoop = (state: WorldState): boolean => state.prestige.rebirthCount === 0;

/** The goal to show, or `null` once the first loop is over. */
export const getCurrentGoal = (state: WorldState): Goal | null => {
  if (!isFirstLoop(state)) {return null;}

  const done = new Set(state.goalsDone);

  return GOALS.find((goal) => !done.has(goal.id)) ?? null;
};

/**
 * Record what the first loop has achieved. A finished goal stays finished. A
 * goal met ahead of its turn is recorded at once and never asked for, except
 * the food and story goals, which are judged only on their turn. A goal is also
 * finished once its `passedBy` goal is. A finished monument makes
 * every step towards it moot, apart from befriending a village, which time
 * travel also needs.
 */
export const updateGoalProgress = (state: WorldState): void => {
  if (!isFirstLoop(state)) {return;}

  const done = new Set(state.goalsDone);
  const monument = hasMonument(state);
  let allEarlierDone = true;

  for (const goal of GOALS) {
    if (done.has(goal.id)) {continue;}

    let met: boolean;
    const befriends = goal.parts.some((part) => part.kind === 'village' && part.status === 'friendly');
    if (monument && !befriends) {
      met = !goal.parts.some((part) => part.kind === 'rebirth');
    } else {
      // Food gets eaten and new story entries arrive, so these are judged only
      // on their turn: what held earlier may not hold by then.
      const turnOnly = goal.parts.some((part) => part.kind === 'food' || part.kind === 'story');
      const passed = goal.passedBy !== undefined && done.has(goal.passedBy);
      met = passed || ((!turnOnly || allEarlierDone) && goal.parts.every((part) => {
        if (part.kind === 'rebirth') {return false;}
        const { current, target } = getGoalPartProgress(state, part);

        return current >= target;
      }));
    }

    if (met) {
      state.goalsDone.push(goal.id);
    } else {
      allEarlierDone = false;
    }
  }
};

export interface GoalTechPath {
  /** Every tech on the way, each after its prerequisites. */
  techs: string[];
  /** Groups of which any one tech is enough. */
  anyOf: string[][];
}

/** The techs a goal's help leads through, worked out from the tech tree. */
export const getGoalTechPath = (goal: Goal): GoalTechPath => {
  const techs: string[] = [];
  const anyOf: string[][] = [];

  const add = (id: string): void => {
    if (techs.includes(id)) {return;}
    for (const prereq of getTechnology(id)?.prereqs ?? []) {add(prereq);}
    techs.push(id);
  };

  /** A tech and everything before it. */
  const closure = (id: string): string[] => [
    ...(getTechnology(id)?.prereqs ?? []).flatMap(closure),
    id,
  ];

  /** A choice of techs: list what they all share, then the choice. */
  const addAnyOf = (ids: string[]): void => {
    const [first, ...rest] = ids.map((tech) => closure(tech).slice(0, -1));
    (first ?? [])
      .filter((tech) => rest.every((other) => other.includes(tech)))
      .forEach(add);
    anyOf.push([...ids]);
  };

  const addBuilding = (id: BuildingId): void => {
    const required = getBuildingType(id)?.requiresTechs;
    if (!required) {return;}
    if (Array.isArray(required)) {
      required.forEach(add);

      return;
    }
    addAnyOf(required.or);
  };

  goal.help?.buildings?.forEach(addBuilding);
  goal.help?.techs?.forEach(add);
  for (const part of goal.parts) {
    if (part.kind === 'anyTech') {addAnyOf(part.ids);}
  }

  return { techs, anyOf };
};
