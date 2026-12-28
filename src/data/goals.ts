import type { BuildingId } from './buildings.js';
import type { TechnologyId } from './technologies.js';
import { getBuildingType } from './buildings.js';
import { JOBS } from './jobs.js';
import { TECHNOLOGIES } from './technologies.js';

/**
 * The first loop tutorial: one ordered list of goals, shown one at a time
 * under the header. Reorder, add or reword entries here. A goal's `id` is what
 * a save records as finished, so keep an id when only its words change.
 * See `game_design/goals.md`.
 */

export type GoalPart =
  | { kind: 'building'; id: BuildingId; count: number }
  | { kind: 'job'; id: string; count: number }
  | { kind: 'tech'; id: TechnologyId }
  | { kind: 'village'; id: string; status: 'discovered' | 'friendly' }
  | { kind: 'monument'; id: string }
  /** Food income at zero or above; passed over if it is on its turn. */
  | { kind: 'food' }
  | { kind: 'rebirth' };

export interface Goal {
  id: string;
  title: string;
  /** All must hold at once for the goal to finish. */
  parts: GoalPart[];
  /** Gives the goal a Help button. */
  help?: {
    paragraphs: string[];
    /**
     * Buildings and techs the goal leads to. The dialog lists every tech on
     * the way there, read from the tech tree.
     */
    buildings?: BuildingId[];
    techs?: TechnologyId[];
  };
}

const building = (id: BuildingId, count = 1): GoalPart => ({ kind: 'building', id, count });
const job = (id: string, count = 1): GoalPart => ({ kind: 'job', id, count });

const jobName = (id: string): string => JOBS[id]?.name ?? id;
const buildingName = (id: BuildingId): string => getBuildingType(id)?.name ?? id;
const techName = (id: TechnologyId): string => TECHNOLOGIES[id].name;

export const GOALS: Goal[] = [
  {
    id: 'first-buildings',
    // TODO BRIAN
    title: 'Build your first work sites',
    parts: [building('hut'), building('lumberjack'), building('quarry'), building('farm', 2)],
  },
  {
    id: 'first-workers',
    // TODO BRIAN
    title: 'Put your people to work',
    parts: [job('lumberjack'), job('quarrier'), job('farmer', 2)],
    help: {
      paragraphs: [
        // TODO BRIAN
        'Open the Jobs tab and use the arrows beside a job to assign your people to it. Each building you raise makes room for more of its workers.',
      ],
    },
  },
  {
    id: 'grow-village',
    // TODO BRIAN
    title: 'Grow your village',
    parts: [building('hut', 3), building('lumberjack', 3), building('quarry', 3), building('farm', 3), building('shed', 2)],
  },
  {
    id: 'hierarchy',
    // TODO BRIAN
    title: `Research ${techName('hierarchy')}`,
    parts: [{ kind: 'tech', id: 'hierarchy' }],
  },
  {
    id: 'estate',
    // TODO BRIAN
    title: `Build an ${buildingName('estate')}`,
    parts: [building('estate')],
  },
  {
    id: 'chief',
    // TODO BRIAN
    title: `Assign a ${jobName('chief')}`,
    parts: [job('chief')],
  },
  {
    id: 'food',
    // TODO BRIAN
    title: 'Keep your food income positive',
    parts: [{ kind: 'food' }],
    help: {
      paragraphs: [
        // TODO BRIAN
        `Your people eat all the time. Build more of the ${buildingName('farm')} and assign more of them as ${jobName('farmer')} until your Food rate is no longer negative.`,
      ],
    },
  },
  {
    id: 'library',
    // TODO BRIAN
    title: `Build a ${buildingName('library')}`,
    parts: [building('library')],
    help: {
      paragraphs: [
        // TODO BRIAN
        `A ${buildingName('library')} raises how much research you can store, which you need for every bigger idea to come.`,
        // TODO BRIAN
        `It costs clay and paper. Keep at least one ${jobName('ceramist')} and one ${jobName('paper_maker')} at work, while your Food, Wood and Stone rates all stay positive.`,
      ],
      buildings: ['pottery_studio', 'paper_mill', 'library'],
    },
  },
  {
    id: 'more-sheds',
    // TODO BRIAN
    title: 'Make more room',
    parts: [building('shed', 5)],
    help: {
      paragraphs: [
        // TODO BRIAN
        `More of the ${buildingName('shed')} means more Wood, Stone and clay on hand for the bigger buildings ahead. Raise them now: once you reinforce them, new ones cost bronze too.`,
      ],
    },
  },
  {
    id: 'mines',
    // TODO BRIAN
    title: 'Mine copper and tin',
    parts: [job('copper_miner'), job('tin_miner')],
    help: {
      // TODO BRIAN
      paragraphs: ['Deeper digging brings up the two metals that make bronze.'],
      buildings: ['copper_mine', 'tin_mine'],
    },
  },
  {
    id: 'bronze',
    // TODO BRIAN
    title: 'Cast your first bronze',
    parts: [job('bronze_caster')],
    help: {
      // TODO BRIAN
      paragraphs: [`A ${jobName('bronze_caster')} turns copper and tin into bronze. Keep both mines staffed so the kiln does not run out.`],
      buildings: ['copper_kiln'],
    },
  },
  {
    id: 'smith',
    // TODO BRIAN
    title: 'Forge bronze tools',
    parts: [job('brazier_tender')],
    help: {
      // TODO BRIAN
      paragraphs: [`Each bronze tool you research lets your ${jobName('brazier_tender')} make one kind of worker more productive. The smith uses up metal, so keep the mines and the kiln working.`],
      buildings: ['brazier'],
    },
  },
  {
    id: 'theatre',
    // TODO BRIAN
    title: 'Stage your first play',
    parts: [job('playwright')],
    help: {
      // TODO BRIAN
      paragraphs: [`A ${jobName('playwright')} turns paper into plays, and plays bring cultural influence.`],
      buildings: ['theatre'],
    },
  },
  {
    id: 'explorers',
    // TODO BRIAN
    title: 'Send out an explorer',
    parts: [job('explorer')],
    help: {
      // TODO BRIAN
      paragraphs: [`Explorers draw maps of the world beyond. They only work while a smith is at work making tools.`],
      buildings: ['explorers_guild'],
    },
  },
  {
    id: 'discover-village',
    // TODO BRIAN
    title: 'Discover another village',
    parts: [{ kind: 'village', id: 'village-1', status: 'discovered' }],
  },
  {
    id: 'befriend-village',
    // TODO BRIAN
    title: 'Befriend your neighbors',
    parts: [{ kind: 'village', id: 'village-1', status: 'friendly' }],
    help: {
      // TODO BRIAN
      paragraphs: ['A village turns friendly once your cultural influence is high enough. Keep plays coming, and watch the Diplomacy tab for how far you have to go.'],
    },
  },
  {
    id: 'iron',
    // TODO BRIAN
    title: 'Enter the Iron Age',
    parts: [job('iron_miner'), job('iron_caster')],
    help: {
      // TODO BRIAN
      paragraphs: ['Mine iron ore, then smelt it into iron.'],
      buildings: ['iron_mine', 'iron_smelter'],
    },
  },
  {
    id: 'blacksmith',
    // TODO BRIAN
    title: 'Forge iron tools',
    parts: [job('blacksmith')],
    help: {
      // TODO BRIAN
      paragraphs: ['Iron tools stack on top of your bronze ones.'],
      buildings: ['blacksmith'],
    },
  },
  {
    id: 'academia',
    // TODO BRIAN
    title: `Found an ${buildingName('academia')}`,
    parts: [building('academia'), job('philosopher')],
    help: {
      // TODO BRIAN
      paragraphs: [`The biggest ideas ahead cost more research than you can store today. Each ${buildingName('academia')} and ${buildingName('library')} raises that limit.`],
      buildings: ['academia'],
    },
  },
  {
    id: 'concrete',
    // TODO BRIAN
    title: 'Make concrete',
    parts: [job('lime_miner'), job('concrete_mixer_job')],
    help: {
      // TODO BRIAN
      paragraphs: ['Lime and stone make concrete, which your greatest works are built from.'],
      buildings: ['limestone_quarry', 'concrete_mixer'],
    },
  },
  {
    id: 'insula',
    // TODO BRIAN
    title: `Build an ${buildingName('insula')}`,
    parts: [building('insula')],
    help: {
      paragraphs: [
        // TODO BRIAN
        `An ${buildingName('insula')} houses more people than a ${buildingName('hut')}. It needs concrete and plays.`,
      ],
      buildings: ['insula'],
    },
  },
  {
    id: 'scriptorium',
    // TODO BRIAN
    title: `Open a ${buildingName('scriptorium')}`,
    parts: [job('scribe')],
    help: {
      // TODO BRIAN
      paragraphs: [`A ${jobName('scribe')} binds your scholars' debates into manuscripts.`],
      buildings: ['scriptorium'],
    },
  },
  {
    id: 'glass',
    // TODO BRIAN
    title: 'Blow your first glass',
    parts: [job('sand_miner'), job('glassblower')],
    help: {
      // TODO BRIAN
      paragraphs: ['Sand becomes glass, which a monument needs.'],
      buildings: ['sand_quarry', 'glassworks'],
    },
  },
  {
    id: 'astronomy',
    // TODO BRIAN
    title: `Research ${techName('astronomy')}`,
    parts: [{ kind: 'tech', id: 'astronomy' }],
    help: {
      paragraphs: [
        // TODO BRIAN
        'This takes a lot of stored research. If it does not fit, build more places that store research first.',
      ],
      techs: ['astronomy'],
    },
  },
  {
    id: 'observatory',
    // TODO BRIAN
    title: `Build an ${buildingName('observatory')}`,
    parts: [building('observatory')],
    help: {
      paragraphs: [
        // TODO BRIAN
        `It needs manuscripts from your ${jobName('scribe')} and discourse from a ${jobName('philosopher')} at your ${buildingName('academia')}.`,
        // TODO BRIAN
        `The ${buildingName('observatory')} also raises how much research you can store.`,
      ],
      buildings: ['observatory'],
    },
  },
  {
    id: 'monuments',
    // TODO BRIAN
    title: `Research ${techName('monuments')}`,
    parts: [{ kind: 'tech', id: 'monuments' }],
    help: {
      paragraphs: [
        // TODO BRIAN
        `${techName('monuments')} stays locked until you have discovered a village that shows you what faith can do. The map knowledge from ${techName('astronomy')} leads you there.`,
      ],
      techs: ['monuments'],
    },
  },
  {
    id: 'first-monument',
    // TODO BRIAN
    title: 'Raise your first monument',
    parts: [{ kind: 'monument', id: 'temple_of_the_grand_forge' }],
    help: {
      paragraphs: [
        // TODO BRIAN
        'Open the City Center tab and switch the monument on. It is built 1% at a time, whenever your stock covers the next step.',
        // TODO BRIAN
        'Each step takes resources and production influence. You gain that influence when production goes on after your storage is full.',
      ],
      techs: ['monuments'],
    },
  },
  {
    id: 'time-travel',
    // TODO BRIAN
    title: 'Time Travel',
    parts: [{ kind: 'rebirth' }],
    help: {
      paragraphs: [
        // TODO BRIAN
        'Your monument has opened the way back. Open the Time Travel tab to start your next Loop. You need some Food in stock to make the trip.',
      ],
    },
  },
];
