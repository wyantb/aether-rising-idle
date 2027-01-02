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
  /** Any one of these techs is enough. */
  | { kind: 'anyTech'; ids: TechnologyId[] }
  | { kind: 'village'; id: string; status: 'discovered' | 'friendly' }
  | { kind: 'monument'; id: string }
  /** No unread story entries; judged only on the goal's turn. */
  | { kind: 'story' }
  /** Food in stock; judged only on the goal's turn. */
  | { kind: 'food'; count: number }
  | { kind: 'rebirth' };

export interface Goal {
  id: string;
  title: string;
  /** All must hold at once for the goal to finish. */
  parts: GoalPart[];
  /**
   * A later goal's id. Once that one is done this one is too, so a world
   * already beyond it is not sent back.
   */
  passedBy?: string;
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
    title: 'Build your first work sites',
    parts: [building('hut'), building('lumberjack'), building('quarry'), building('farm', 2)],
  },
  {
    id: 'first-workers',
    title: 'Put your people to work',
    parts: [job('lumberjack'), job('quarrier'), job('farmer', 2)],
    help: {
      paragraphs: [
        'Open the Jobs tab and use the arrows beside a job to assign your people to it. Each building you raise makes room for more of its workers.',
      ],
    },
  },
  {
    id: 'grow-village',
    title: 'Grow your village',
    parts: [building('hut', 3), building('lumberjack', 3), building('quarry', 3), building('farm', 3), building('shed', 2)],
    help: {
      paragraphs: [
        'Huts, and other future housing, are vital to powering your village. Population will be born automatically; all you need is time.',
        'If you\'re impatient and have plentiful food on hand, you can alone use your cloning vats, from the city center or population tab, to immediately spawn new pops.',
      ],
    },
  },
  {
    id: 'hierarchy',
    title: `Research ${techName('hierarchy')}`,
    parts: [{ kind: 'tech', id: 'hierarchy' }],
    help: {
      paragraphs: [
        'The Chief is an early research-boosting job; they amplify natural population research production and grow more powerful as your population grows.',
      ],
    },
  },
  {
    id: 'estate',
    title: `Build an ${buildingName('estate')}`,
    parts: [building('estate')],
    help: {
      paragraphs: [
        'The Chief is an early research-boosting job; they amplify natural population research production and grow more powerful as your population grows.',
      ],
    },
  },
  {
    id: 'chief',
    title: `Assign a ${jobName('chief')}`,
    parts: [job('chief')],
    help: {
      paragraphs: [
        'The Chief is an early research-boosting job; they amplify natural population research production and grow more powerful as your population grows.',
      ],
    },
  },
  {
    id: 'food',
    title: 'Store some food',
    parts: [{ kind: 'food', count: 50 }],
    help: {
      paragraphs: [
        `No population is born while you have no Food in stock. Your people eat all the time, so keep some banked.`,
      ],
    },
  },
  {
    id: 'library',
    title: `Build a ${buildingName('library')}`,
    parts: [building('library')],
    help: {
      paragraphs: [
        `A ${buildingName('library')} raises how much research you can store, which you need for every bigger idea to come.`,
        `It costs clay and paper. Keep at least one ${jobName('ceramist')} and one ${jobName('paper_maker')} at work, while your Food, Wood and Stone rates all stay positive.`,
      ],
      buildings: ['pottery_studio', 'paper_mill', 'library'],
    },
  },
  {
    id: 'more-sheds',
    title: 'Make more storage',
    parts: [building('shed', 5)],
    help: {
      paragraphs: [
        `More of the ${buildingName('shed')} means more Wood, Stone and other resources on hand for the more advanced buildings ahead. Raise a handful now: once you reinforce them, new ones will cost bronze as well.`,
      ],
    },
  },
  {
    id: 'mines',
    title: 'Mine copper and tin',
    parts: [job('copper_miner'), job('tin_miner')],
    help: {
      paragraphs: ['Deeper digging brings up the two metals that make bronze.'],
      buildings: ['copper_mine', 'tin_mine'],
    },
  },
  {
    id: 'farm-houses',
    title: `Research ${techName('farm_houses')}`,
    parts: [{ kind: 'tech', id: 'farm_houses' }],
    help: {
      paragraphs: [
        `${techName('farm_houses')} lets every ${buildingName('farm')} house people and employ a second ${jobName('farmer')}. If you cannot store enough research for it, build another ${buildingName('library')}.`,
        `Food is vital - with a shortage, your population won't grow until your food reaches positive again.`,
      ],
      techs: ['farm_houses'],
    },
  },
  {
    id: 'bronze',
    title: 'Start casting bronze',
    parts: [job('bronze_caster')],
    help: {
      paragraphs: [`A ${jobName('bronze_caster')} turns copper and tin into bronze. Keep both mines staffed with enough population so the kiln does not run out.`],
      buildings: ['copper_kiln'],
    },
  },
  {
    id: 'bronze-hoe',
    title: `Research ${techName('bronze_hoe')}`,
    parts: [{ kind: 'tech', id: 'bronze_hoe' }],
    passedBy: 'smith',
    help: {
      paragraphs: [
        `${techName('bronze_hoe')} lets a ${jobName('brazier_tender')} make your ${jobName('farmer')}s more productive, and any bronze tool tech can unlock the ${buildingName('brazier')} to build.`,
      ],
      techs: ['bronze_hoe'],
    },
  },
  {
    id: 'bronzesmith',
    title: `Build a ${buildingName('brazier')}`,
    parts: [building('brazier')],
    passedBy: 'smith',
    help: {
      paragraphs: [
        `The ${buildingName('brazier')} is the forge your smith works at. It costs bronze, copper and tin as well as wood and stone, so keep the mines and the kiln working for positive rate/s income.`,
      ],
      buildings: ['brazier'],
    },
  },
  {
    id: 'smith',
    title: 'Actively smith bronze tools',
    parts: [job('brazier_tender')],
    help: {
      paragraphs: [`Each bronze tool you research lets your ${jobName('brazier_tender')} make one kind of worker more productive. The smith uses up metal, so keep the mines and the kiln working.`],
      buildings: ['brazier'],
    },
  },
  {
    id: 'more-tools',
    title: 'Research another bronze tool',
    parts: [{ kind: 'anyTech', ids: ['bronze_axe', 'bronze_chisel', 'bronze_pick'] }],
    passedBy: 'theatre',
    help: {
      paragraphs: [
        `Smith boosts unlock one job at a time, through later research. It's worth researching them all, as your research comes in.`,
      ],
    },
  },
  {
    id: 'theatre',
    title: 'Stage your first play',
    parts: [job('playwright')],
    help: {
      paragraphs: [`A ${jobName('playwright')} turns paper into plays, and plays bring cultural influence. If you're having trouble maintaining all resources with a positive rate, remember to research all the tool-based skills for any smiths that are actively employed.`],
      buildings: ['theatre'],
    },
  },
  {
    id: 'explorers',
    title: 'Employ an explorer',
    parts: [job('explorer')],
    help: {
      paragraphs: [`Explorers draw Maps of the world beyond. Bronze and better machetes help them work faster, like many jobs. As they gather knowledge - specifically Maps - about the world, they automatically find villages that are worth befriending.`],
      buildings: ['explorers_guild'],
    },
  },
  {
    id: 'discover-village',
    title: 'Discover another village',
    parts: [{ kind: 'village', id: 'village-1', status: 'discovered' }],
    help: {
      paragraphs: ['Continue working towards building up your economy while pursuing this goal; one explorer staffed while progressing on other projects is plenty to find the first village. Only far later villages require significant explorer (or later jobs astronomer/diviner) time staffed to find; even then explorer need not be a min-max pursued job.'],
    },
  },
  {
    id: 'view-story',
    title: 'Read your story',
    parts: [{ kind: 'story' }],
    help: {
      paragraphs: [
        'Open Story History, accessed from the book icon at the top of the screen (which opens the global info dialog), to read Dr Aether\'s story to date. Future story events will also appear there, with a few spinning globes to indicate unread events.',
      ],
    },
  },
  {
    id: 'befriend-village',
    title: 'Befriend your neighbors',
    parts: [{ kind: 'village', id: 'village-1', status: 'friendly' }],
    help: {
      paragraphs: ['A village turns friendly once your cultural influence is high enough. Keep plays coming, and watch the Diplomacy tab for how far you have to go.'],
    },
  },
  {
    id: 'iron',
    title: 'Enter the Iron Age',
    parts: [job('iron_miner'), job('iron_caster')],
    help: {
      paragraphs: ['Mine iron ore, then smelt it into iron. Remember to keep food positive, so that your population grows.'],
      buildings: ['iron_mine', 'iron_smelter'],
    },
  },
  {
    id: 'iron-hoe',
    title: `Research ${techName('iron_hoe')}`,
    parts: [{ kind: 'tech', id: 'iron_hoe' }],
    passedBy: 'blacksmith',
    help: {
      paragraphs: [],
      techs: ['iron_hoe'],
    },
  },
  {
    id: 'iron-pick',
    title: `Research ${techName('iron_pick')}`,
    parts: [{ kind: 'tech', id: 'iron_pick' }],
    passedBy: 'blacksmith',
    help: {
      paragraphs: [
        `${techName('iron_pick')} is helpful to have ready before employing your first blacksmith, as it empowers all your copper, tin, and iron miners. This makes it far easier to keep your bronzesmiths and blacksmiths active indefinitely.`,
      ],
      techs: ['iron_pick'],
    },
  },
  {
    id: 'blacksmith',
    title: 'Actively smith iron tools',
    parts: [job('blacksmith')],
    help: {
      paragraphs: ['Blacksmiths operating with Iron tools stack multiplicatively with your active bronzesmiths.'],
      buildings: ['blacksmith'],
    },
  },
  {
    id: 'academia',
    title: `Build an ${buildingName('academia')}`,
    parts: [building('academia'), job('philosopher')],
    help: {
      paragraphs: [`The biggest ideas ahead cost more research than you can store today. Each ${buildingName('academia')} and ${buildingName('library')} raises that limit.`],
      buildings: ['academia'],
    },
  },
  {
    id: 'concrete',
    title: 'Make concrete',
    parts: [job('lime_miner'), job('concrete_mixer_job')],
    help: {
      paragraphs: ['Lime and stone make concrete, which more advanced buildings will require.'],
      buildings: ['limestone_quarry', 'concrete_mixer'],
    },
  },
  {
    id: 'insula',
    title: `Build an ${buildingName('insula')}`,
    parts: [building('insula')],
    help: {
      paragraphs: [
        `An ${buildingName('insula')} houses more people than a ${buildingName('hut')}. It needs concrete and plays.`,
      ],
      buildings: ['insula'],
    },
  },
  {
    id: 'glass',
    title: 'Produce some glass',
    parts: [job('sand_miner'), job('glassblower')],
    help: {
      paragraphs: ['Sand becomes glass, which a monument needs.'],
      buildings: ['sand_quarry', 'glassworks'],
    },
  },
  {
    id: 'astronomy',
    title: `Research ${techName('astronomy')}`,
    parts: [{ kind: 'tech', id: 'astronomy' }],
    help: {
      paragraphs: [
        'This takes a lot of stored research. If it does not fit, build more places that store research first.',
      ],
      techs: ['astronomy'],
    },
  },
  {
    id: 'observatory',
    title: `Build an ${buildingName('observatory')}`,
    parts: [building('observatory')],
    help: {
      paragraphs: [
        `It needs manuscripts from your ${jobName('scribe')} and discourse from a ${jobName('philosopher')} at your ${buildingName('academia')}.`,
        `The ${buildingName('observatory')} also raises how much research you can store.`,
      ],
      buildings: ['observatory'],
    },
  },
  {
    id: 'monuments',
    title: `Research ${techName('monuments')}`,
    parts: [{ kind: 'tech', id: 'monuments' }],
    help: {
      paragraphs: [
        `${techName('monuments')} stays locked until you have discovered a village that shows you what faith can do. The map knowledge from explorers and astronomers leads you there.`,
      ],
      techs: ['monuments'],
    },
  },
  {
    id: 'first-monument',
    title: 'Build your first monument',
    parts: [{ kind: 'monument', id: 'temple_of_the_grand_forge' }],
    help: {
      paragraphs: [
        'Open the City Center tab and switch the monument build to `on`. It is built 1% at a time, whenever your stock covers the next chunk.',
        'Each step takes both resources and production influence. You gain that influence when production goes on after your storage is full. (This gets upgraded later)',
        'Jobs that do not contribute towards progress on the monument - like those for plays, discourse, or manuscripts - can be safely deprioritized or unstaffed entirely while you\'re pursuing this goal and your first time travel. Clay and paper _may_ be useful, as when storage for those is capped you\'ll start producing production influence from those producers.',
      ],
      techs: ['monuments'],
    },
  },
  {
    id: 'time-travel',
    title: 'Time Travel',
    parts: [{ kind: 'rebirth' }],
    help: {
      paragraphs: [
        'With this monument built, Dr Aether has enough knowledge and reason to return to his/her lab and jump back in time.',
        'Open the Time Travel tab to start your next Loop. In general you need a monument built, a village befriended in this Loop, some time to have progressed, and Food in stock to perform jumps.',
        'In the New Loop screen, you will be able to choose from different boosts that will improve your power for the next loop. Try `Foundation - Steel` and `Foundation - Productivity` in the first pass.',
        'If you still feel lost in your first handful of loops, check the FAQ tab in the global info dialog, accessible from the book you see in the topbar header at any time.',
      ],
    },
  },
];
