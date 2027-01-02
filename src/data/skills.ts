/**
 * Skills: permanent capabilities granted to the global player/avatar.
 *
 * A skill survives every rebirth (it lives on `prestige.skills`, saved as a
 * plain string array of ids). Once the avatar knows something, it knows it in
 * every future world. Skills are shown on the Avatar tab of the LabLoopScreen.
 *
 * A skill marked `hidden` works like any other skill (techs and Faith buys
 * can require it) but is left out of every player-facing skill list.
 *
 * The starting skills (`STARTING_SKILL_IDS`) are known from the very first
 * world: a new game starts with them, and a save that lacks one gains it on
 * load.
 */

export interface Skill {
  id: string;
  name: string;
  description: string;
  /** Left out of player-facing skill lists. The skill still gates content. */
  hidden?: boolean;
}

export const SKILLS = {
  faith_instinct: {
    id: 'faith_instinct',
    name: 'Faith Instinct',
    description: 'Discovering the people of Hephaestia and their temple led you to consider - slowly - is faith a provable force, in this universe? You...wonder. Is it good to be king? Opens Monuments research.',
  },
  inspiring_faith: {
    id: 'inspiring_faith',
    name: 'Inspiring Faith',
    description: 'Your people have raised a monument to you, and their faith in you is no longer in doubt. You will continue to grow, to empower your people, to seek the truth of this multiverse. It\'s good to be the king. Your quest continues.',
  },
  steel: {
    id: 'steel',
    name: 'Steel',
    description: 'You poured your will into proving that greater works are possible. Your people feel your expertise; they trust; they submit to your ultimate authority.',
  },
  bronze_forging: {
    id: 'bronze_forging',
    name: 'Bronze Forging',
    description: 'Your bronzesmiths have learned to share their craft with the casters. Opens the Bronze Crucible tech.',
    hidden: true,
  },
  iron_forging: {
    id: 'iron_forging',
    name: 'Iron Forging',
    description: 'Your blacksmiths have learned to share their craft with the smelters. Opens the Iron Bellows tech.',
    hidden: true,
  },
  steel_forging: {
    id: 'steel_forging',
    name: 'Steel Forging',
    description: 'Your steelsmiths have learned to share their craft with the steelworkers. Opens the Converter Lining tech.',
    hidden: true,
  },
  smithing_mastery: {
    id: 'smithing_mastery',
    name: 'Smithing Mastery',
    description: 'HIDDEN EDIT IF CHANGED You have mastered the forge. Opens the Smithing Perks Faith buys.',
    hidden: true,
  },
  vault_keeping: {
    id: 'vault_keeping',
    name: 'Vault Keeping',
    description: 'HIDDEN EDIT IF CHANGED You have mastered the city vaults. Opens the City Vault Faith buys.',
    hidden: true,
  },
  mana_instinct: {
    id: 'mana_instinct',
    name: 'Aether Instinct',
    description: 'Aether...There\'s some power infused in the air, here. Aristotle was right after all - a touch of the divine infuses the everyday. Hmph. You hardly understand how, but your people may be able to work with it. The elves you\'ve been able to clone in your vats, at least.',
  },
  shamanism: {
    id: 'shamanism',
    name: 'Shamanist Aether Rituals',
    description: 'A few gifted people seem to be at one with the Aether in this universe; you\'ve tasked them with empowering others\' works. Opens the Shamanist Aether Rituals tech.',
  },
  mana_knowledge: {
    id: 'mana_knowledge',
    name: 'Aether Knowledge',
    description: 'You have learned. Oh, have you learned. Aristotle can weep or rejoice; one way or another, you can work with this energy of the heavens. Opens the aether-related Faith upgrades.',
  },
  faith_production_knowledge: {
    id: 'faith_production_knowledge',
    name: 'Faith Production Knowledge',
    description: 'The gnomes of Per-Thoth had been tasked to maintain a device, which you have now taken to your lab for study. Slowly unravelling its secrets, you know this will prove to be a font of knowledge; immediately you expect you could reproduce its effects to convert more of the works of your people to faith, to world influence. Consumption need not prevent your people from bolstering your power.',
  },
  aether_study: {
    id: 'aether_study',
    name: 'Aether Study',
    description: 'The people of Atlantis teach you much about aether, the properties of the materials of this universe, how faith and Influence affect both, and more.',
  },
  informed_infusion: {
    id: 'informed_infusion',
    name: 'Infusion Cantors',
    description: 'What Atlantis taught you about Influence, and its link to aether, is now second nature. Opens the Infusion Cantors tech.',
    hidden: true,
  },
  merchant_expertise: {
    id: 'merchant_expertise',
    name: 'Merchant Expertise',
    // TODO BRIAN: Claude-written copy, needs a flavor pass.
    description: 'You know how trade is done between peoples. Opens Trade Partners and Extra Trade Routes in the Faith tab.',
  },
  instinctive_memory: {
    id: 'instinctive_memory',
    name: 'Instinctive Memory',
    description: 'Every technology your people have ever mastered requires less of your attention to repeat. Shows past discoveries on the research tab and lets you queue them.',
    hidden: true,
  },
  building_queue: {
    id: 'building_queue',
    name: 'Building Queue',
    description: 'HIDDEN EDIT IF CHANGED Your people remember what you asked them to raise. A building you cannot afford yet goes on a queue and is built as soon as its costs are met.',
    hidden: true,
  },
  electric_useless: {
    id: 'electric_useless',
    name: 'Electric Useless',
    description: 'You tried some electric jawn, shit broke. Alas.',
    hidden: true,
  },
  knows_oil_dissipates: {
    id: 'knows_oil_dissipates',
    name: 'Knows Oil Dissipates',
    description: 'HIDDEN EDIT IF CHANGED You learned, divining for oil, that it will not keep: left unstabilized it dissipates from storage.',
    hidden: true,
  },
  mastery_of_restraint: {
    id: 'mastery_of_restraint',
    name: 'Mastery of Restraint',
    description: 'HIDDEN EDIT IF CHANGED You have led the smallest of peoples to the stars. Opens the Smallholdings and Crowded Insulae techs.',
    hidden: true,
  },
  quest_for_power: {
    id: 'quest_for_power',
    name: 'Quest for Power',
    description: 'Your people have the knowledge, the power, to build rockets and escape this world. This only revealed that the dangers to overcome are close, and watching. Knowledge is power, and you have the will to seek far more of it than these creatures ever will. You commit to challenging yourself in new ways; only through self-imposed limits can you reach greater heights and break through these controlling abominations. Leviathons - they must fall. You cannot fail.',
  },
  basic_restart_completed: {
    id: 'basic_restart_completed',
    name: 'Basic Restart Completed',
    description: 'HIDDEN EDIT IF CHANGED You have completed the Basic Restart Challenge.',
    hidden: true,
  },
  restricted_population_completed: {
    id: 'restricted_population_completed',
    name: 'Restricted Population Completed',
    description: 'HIDDEN EDIT IF CHANGED You have completed the Restricted Population Challenge.',
    hidden: true,
  },
  cloned_population_completed: {
    id: 'cloned_population_completed',
    name: 'Cloned Population Completed',
    description: 'HIDDEN EDIT IF CHANGED You have completed the Cloned Population Challenge.',
    hidden: true,
  },
  research_surge_completed: {
    id: 'research_surge_completed',
    name: 'Research Surge Completed',
    description: 'HIDDEN EDIT IF CHANGED You have completed the Research Surge Challenge.',
    hidden: true,
  },
  research_skill: {
    id: 'research_skill',
    name: 'Research',
    description: 'You a scientist, not a filthy neutral. You talk and think good.',
    hidden: true,
  },
} as const satisfies Record<string, Skill>;

export type SkillId = keyof typeof SKILLS;

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

export const getSkill = (id: string): Skill | undefined =>
  (SKILLS as Record<string, Skill>)[id];

/** Whether the skill is left out of player-facing skill lists. */
export const isSkillHidden = (id: string): boolean => getSkill(id)?.hidden === true;

/** Skills the avatar knows from the very first world. */
export const STARTING_SKILL_IDS: readonly SkillId[] = ['research_skill'];

/**
 * The skill list with every starting skill added, in order, without
 * duplicates. A loaded save passes through this, so an old save gains them.
 */
export const withStartingSkills = (skills: readonly string[]): string[] => [
  ...skills,
  ...STARTING_SKILL_IDS.filter((id) => !skills.includes(id)),
];
