import { BLESSING_PROJECT } from '../data/blessings.js';
import { getMonumentType } from '../data/monuments.js';
import { RESOURCES } from '../data/resources.js';
import type { ResourceEnum } from '../data/resources.js';
import { ROCKET } from '../data/rocket.js';
import type { JobPoolCondition, WorldState } from '../types/worldState.js';
import { isTechnologyResearchedState } from './engineLogic.js';

/** The techs that open each project a priority can wait on. */
const PROJECT_TECHS: Record<Extract<JobPoolCondition, { kind: 'project' }>['project'], readonly string[]> = {
  rocket: ROCKET.requiresTechs,
  blessings: [BLESSING_PROJECT.requiresTech],
};

/**
 * Whether the player has seen enough of what a priority's condition names,
 * in any loop, for the priority to be shown. A condition is hidden only while
 * it cannot hold, so a hidden priority never changes where workers go: "all
 * of" needs every entry seen, "any of" (and "short of") one of them. A list
 * with nothing picked names nothing and is shown.
 *
 * The answer follows from the condition, so a new priority or option is
 * covered without marking it.
 */
export const isJobPoolConditionSeenState = (state: WorldState, condition: JobPoolCondition): boolean => {
  const tech = (id: string): boolean => (state.prestige.discoveredTechnologies ?? []).includes(id)
    || isTechnologyResearchedState(state, id);
  const monument = (id: string): boolean => getMonumentType(id)?.requiresTechs.every(tech) ?? false;
  const resource = (id: string): boolean => {
    const unlock = RESOURCES[id as ResourceEnum]?.unlocksTech;

    return !unlock || tech(unlock);
  };
  const any = (ids: readonly string[], seen: (id: string) => boolean): boolean => ids.length === 0 || ids.some(seen);

  switch (condition.kind) {
    case 'short': return any(condition.resources, resource);
    case 'project': return PROJECT_TECHS[condition.project].every(tech);
    case 'buildingAny': return any(condition.monumentIds, monument);
    case 'buildingAll': return condition.monumentIds.every(monument);
    case 'researched': return condition.techIds.every(tech);
  }
};
