/**
 * Every story beat in one place.
 *
 * The story log (`WorldState.storyLog`) survives rebirth, so an entry with a
 * stable `id` fires once *ever*: the engine dedupes on the log. The rebirth
 * entry is meant to repeat, so it is not in this catalog by id; only its text
 * is (`rebirthStoryText`).
 *
 * An entry still waiting for real copy uses its own story id as its text, with a
 * `// TODO BRIAN` comment after it.
 * Claude-written copy carries a `// TODO BRIAN` marker above it.
 */

export interface StoryBeat {
  /** Stable id, deduped against the surviving story log. */
  id: string;
  text: string;
  /**
   * Optional second blob of text, shown two newlines under the beat in the
   * story view. The player can dismiss it (a soft delete kept in
   * `storySettings.dismissedHints`) and restore every hint from Settings.
   */
  hint?: string;
}

export const STORIES = {
  intro: {
    id: 'story-intro',
    text: 'Earth was in peril. A leviathon, some supposedly "psionic" (as if!) creature of nightmares, appeared above the planet with an ultimatum. In response, sponsored by every black ops budget you could get your hands on, you and your research team invented the most impressive technology in all human history - a time machine. After limited small-scale test runs, you were ready to scale it up. But it appeared your sponsor had second thoughts. Or got compromised. You had to make a quick decision, and so you did - you pumped up the machine far higher than it\'s ever gone. You saw some anomalous sensor readings while powering up, but it didn\'t matter. You had one shot. Now, you find yourself stranded. You have your lab and all its devices, but few materials and no maps to the surrounding lands. How did that happen...and more importantly, where are you?',
  },
  village1: {
    id: 'story-village-1',
    text: '(Riverrun) You find some poor peoples, living a simple agrarian life near your village. They have sharp ears, tall, with a proud bearing, like the elves in stories you read during your childhood. Odd. Impossible? There should\'ve been some sign of these people in the archaeological record, or still living, or... Regardless, it seems to you like they\'re oddly productive at farming; perhaps you could trade with them for some surplus. Barter is simple enough even if you can\'t meaningfully communicate yet.',
    hint: 'HINT: initially, villages can be befriended by producing cultural influence via plays (or later cultural products). The first cultural influence landmark is not steep; the cost is worth the benefit.',
  },
  village1Friendly: {
    id: 'story-village-1-friendly',
    text: '(Riverrun) Your people, as simple as their plays are, have impressed these elves; you feel...empowered, somehow. Ignoring that, you start trading with them. You also take the opportunity, in the chaos of these initial celebrations, to collect some elvish DNA samples. You expect you might be able to clone them, later in your lab, if you can adapt enough of it to your existing cloning vats.\n\n"Nice prize you\'ve got there, child". An old man remarks to you. You send him a quick, suspicious look. You meant to grab the hair, and dust - gold mines of DNA - in private. "No harm meant, good stranger. We are looking forward to seeing your gifts in our world." You stand confused - we? Who is we? Who\'s watching? Uneasy, you look away for just a second, and the old man is gone.\n\nTroubling.',
  },
  village1FriendlySecondLife: {
    id: 'story-village-1-friendly-second-life',
    text: '(Riverrun) A little more prepared for a confusing encounter, you collect more DNA from the same village of elves your people impressed early in the prior timeline. But - no old man, no young woman, no one out of place that suspects a thing.\n\nSomehow...also frustrating. Your job, your essence, your pride is being able to discover new information. Make sense of the confusing. Tame the wild. But here, with these people, you have no means of gaining knowledge. Frustrating.',
  },
  astronomy: {
    id: 'story-astronomy',
    text: 'Finally, you\'re getting somewhere on this poor planet. Your people know enough to build an observatory; with that and paper, you think you might be able to find _when_ you are, by comparing to the constellations you recall.',
  },
  village2: {
    id: 'story-village-2',
    text: '(Hephaestia) These peoples...you find more of the sharp-eared "elves". But these are richer, more numerous, more developed. And they have a decent temple in the center of their town; none of your people are allowed access, but you can tell they hold great reverence for it. Surely it\'s a superstition, but...maybe...no. You have work to do, you must carry on.',
    hint: 'HINT: the cultural influence to make Hephaestia friendly is designed to be impractical to generate in your first loop. You do you, but I expect you\'ll be bored if you sit around that long as the content is designed to time travel sooner than that.',
  },
  observatoryBuilt: {
    id: 'story-observatory-built',
    text: 'The Observatory stands tall. As your people begin charting the stars, you put them together, and refuse to accept it. Surely, they\'re misrecording the data? These are no constellations you\'re familiar with. Sure they have yet to disobey any of your orders, but they are acting oddly. So far you have the exact control you expected, from your cloning and inborn training programs. So why...\n\nDays later, your people report a troubling development. "A great beast in the sky", they say. You take a look yourself, and it\'s still far off, but you cannot forget what you see. A leviathon. The harbinger of the end from your own time. From, you\'re slowly coming to realize, your own world. It is here, as well. Why? How? You also think back to that elvish monument. Do they...worship this being? It\'s focused to that section of the sky, now that you can compare. "Proud", hpmh. You suddenly realize - they\'re simpletons seeking shelter in a storm. There must be some way of developing more power and capability on this rock; YOU built that time machine with your drive, your vision, your knowledge. There IS a way.\n\nAfter firming your resolve, you begin to head back to your lab; but there\'s a young woman inside the building with you, hand on the foundation of the telescope. "Marvelous machine; how did you ever come up with such a...\'unique\' concept? Melting sand to focus rays of light into a tight spot." You react quickly, this time; ever since the visit from the old man you\'ve always walked around with a primitive weapon. You grab your spear, and turn back to her - but she, too, is already gone. How did she get in? You are reminded of the old man, making some vague comment and disappearing. Are they connected?\n\nFrustrating. This is the second time you\'ve been surprised here, and you have no recourse you can think of.',
  },
  monumentFirstProgress: {
    id: 'story-monument-first-progress',
    text: 'You have organized your people to begin construction on a great work; you believe it will inspire them to greater works. This will take some time and significant effort, but you hope the effect is worth it.',
  },
  monumentFirstComplete: {
    id: 'story-monument-first-complete',
    text: 'The structure is complete. You don\'t often come out of your lab, _your_ domain, to be amongst your people as they do their work, but today calls for it. You begin the inspection - windows functional; motifs appropriate; forges ventilated; all appears to be in order.\n\nThere\'s one final alignment to perform, as the star shining on this world aligns - focusing the glass apex onto a dais of your most beautiful pottery, loosely encased in bars worked of bronze and iron. The light strikes, and...\n\nYou feel a rush. You...have never felt anything like this before. Never with your old lovers. Never from a eureka moment. Your people look upon you, stars in their eyes, as you throw out your arms and scream - this energy is...amazing. You feel you could do anything. You feel...you need to work with this energy in your lab. Minutes have passed, and you\'re coming down from the high, but it must mean something. This, you know to the deepest core of your being. You must work with this. You also consider - you\'ve seen no sign of the old man, the young woman, but you feel they must be watching anyway. You don\'t trust them. But your time machine is charged by now; perhaps, just perhaps, you could sneak right under their eyes if you begin again with this new energy.',
  },
  firstRebirth: {
    id: 'story-first-rebirth',
    text: 'You have done it. Every dictator, every president, every capitalist in your old world would be envious of you now. You\'ve exercised this great power, from the faith your people put in you. You don\'t know how you know, but you know your people will work more smoothly to create your works, now.\n\nAnd your other projects have worked out excellently. Whatever these elves are, however they are, you\'ve successfully used their DNA; your people are not just human anymore. These elves seem strong and skilled; you should prioritize key jobs going to them instead of your own.',
    hint: 'HINT: befriending each village gains you more faith power. The cost to befriend Hephaestia is more easily reachable after you re-build the Temple of the Grand Forge, with a prior-loop World Influence (WI(1)) in the tank.',
  },
  village2Friendly: {
    id: 'story-village-2-friendly',
    text: '(Hephaestia) Productive traders, these people are - it seems like the coffee they source could be an amusing commodity for your people. You consider tasking several of your merchants to obtain a steady supply of it. If only they had tea...',
  },
  village3: {
    id: 'story-village-3',
    text: '(Ásgarth) These elves seem immediately aware of your status as a being of some instinctive power, endowed from your people\'s trust. It seems it will take more effort to earn their trust. You expect it\'s worth it - they seem yet more organized, disciplined, intelligent...and you see odd flashes of light in the distance. They have great capabilities they\'re clearly not sharing with strangers.',
  },
  village3Friendly: {
    id: 'story-village-3-friendly',
    text: '(Ásgarth) Finally. With a second monument in place - a grand nexus of science after your own heart - your people\'s works are all the more appealing. They agree to interchange ideas, and share a few "parlor tricks".\n\nAnd oh, what parlor tricks - there\'s latent energy, call it aether, infusing the air. Aristotle\'s revenge - the heavenly bodies are entirely real here. (You quietly muse to yourself - you, Dr Aether - surely, nominative determinism only goes so far. You shake your head; you have real work to do.)\n\nYou can barely use any trick to observe or measure it, but your own elves seem to have some natural skill in manipulating it, when guided and pressed to do so. Your mind whirls with ideas - perhaps if you go back in time yet again, you could work this aether in from the very start of your society.',
  },
  electricity: {
    id: 'story-electricity',
    text: '(Researched Electricity) Your people are continuing to develop well, reaching new heights in productivity. Your newly professionalized explorers can find rarer resources, such as zinc, to make a simple voltaic pile. With that you figure it\'s time to develop the most generalized technology for energy transmission - electric wires, centralized power stations, all the good things powering modernity. Laying wire should be slow with the size of your civilization as it is, but plausible. You gather some parts from your lab for a demonstration, and task your people with making some wire and gathering other materials. You\'re ready. You connect the wires, preparing to demonstrate a simple spark, a representation of the possible.\n\nIt doesn\'t work. You freeze.\n\nWhat? How? No spark. No measurable effect at all. How?\n\nYou take the device back to your lab, increasingly what you think of as your domain. It works. Back outside. It fails.\n\nNO. You refuse. This is nonsense. This defies all common sense - how could wood and coal burn, how could any chemistry work, how could any biological being function in a universe where electrons cannot charge down a wire. How?\n\n...It takes days, you run every experiment you can imagine, but you find no evidence to the contrary. Electric "doesn\'t work". You...simply must carry on, with alternatives.',
  },
  steamParts: {
    id: 'story-steam-parts',
    text: '(Researched Steam Parts) Your alternative to electric - steam. What a world. In small scale testing, outside of your lab of course, steam engines work just fine - wood burns, coal burns hotter, and steam can drive a turbine like anything in your own world. Excellent.\n\nUnfortunately, after a few days of running the machine, a problem is obvious - the engine, gears, tanks etc break down easily. And it even requires burning more coal than you\'d expect. Does the aether have some corrosive effect on the metals you\'re using here? It must, and there may be no easy solution for that.\n\nYou do observe that your people get more productive as you bolster their faith in you, every time you travel back in time. You may need much more before running a true steam empire becomes a practical possibility.',
    hint: 'HINT: Outright, you should not run steam engineers in your first loop where you discover the technology; the benefits do not outweigh the costs. Dr Aether\'s ambition outruns his/her capabilities when first researched (in loop 3 of my \'designed\' sequence from the FAQ). It becomes viable to run for target jobs after a few loops - it doesn\'t become practical to run wholesale, for all jobs, for far longer than that.',
  },
  village4: {
    id: 'story-village-4',
    text: '(Per-Thoth) Your explorers find a village of, seemingly, gnomes. How odd, that yet more fantastical species from your world exist here. No matter. Here, they seem to be of great mind and some fair dexterity. But with that mind, aloof. And they\'re very cautious of a small device in one of their buildings. Curious...',
  },
  village4Friendly: {
    id: 'story-village-4-friendly',
    text: '(Per-Thoth) You have impressed yet another people; they feel your influence permeating the land, they willingly submit to your authority, even unto sharing all they know about the device. They were tasked with guarding it by their former "liege", who you gather is some kind of...demigod? Like yourself. You are unsure if they\'ll make an appearance, but you commit yourself to making great gains in collaborating with these gnomes. You collect DNA; you collect the device; you start running experiments and exploring the functions of this..."influence converter". With this as a foundation, you know you can gauge the depths of this faith, this demi-natural power infusing the world, granted by your people\'s belief in you.',
    hint: 'HINT: With village 4 (Per-Thoth) friendly, build monuments to taste for FP (or refer to the FAQ \'designed\' sequence for a hint of how many to build). Then that\'s all you need - time travel whenever, and keep the default allocated equipment for your next loop. Recommended species allocation - at least 1 human, 1 gnome, then max elves. 1/2/2 (human/elf/gnome) is a good allocation for a good while. Regardless, next loop, you\'ll use the auto-allocated equipment to find village 5.',
  },
  protoDivinersStaff: {
    id: 'story-proto-diviners-staff',
    text: 'Actually working with this influence converter in your lab manages to be slow, painful. It resonated with the gnomes; it may yet resonate with your own people, yet...it\'s frustrating, yet again. It hardly seems to have some real, physical effect that you can see and measure. You just sense it, with some sixth sense, doing...something.\n\nSomething. Fantastic. All your powers of observation; all your tools; all your knowledge - something. In a quiet moment, you put your hands on the converter, lean on it, and curse in desperation. "BULL, I MUST know! This device has a purpose, I WILL see into it!"\n\nA moment of weakness. You close your eyes for a moment; you feel...tired. Drained. As you slump to the floor, you bump a cloudy gem on the floor. Confusing; it wasn\'t there before. Picking it up, you can see - you can intuit the flow of the land, you sense where there are different pockets of materials, so much data your mind just digests fluidly. You stop focusing through the gem; if you set this on a staff, perhaps your people could work it as well for greater finds. Perhaps there are yet more people, and rare resources like oil, to be found.\n\nSo. The converter helps make your people\'s faith material. You smirk. Power. That will do.',
    hint: 'HINT: Next loop you\'ll want to use this diviner\'s staff (Diviner Dedication research -> Scrying Pavilion building -> Diviner job) to find village 5, which you must befriend for new skills for Dr Aether, while in parallel building up some Blessings using the Per-Thoth device (Rites of Blessing research -> Sanctum building -> Acolyte job) to allocate for the loop after. This tradeoff is as designed - deciding what to optimize for _within_ a loop, to better prepare for _future_ loops and achieve some goal - this is an intentional recurring design element of the game.',
  },
  divinerDedication: {
    id: 'story-diviner-dedication',
    text: '(Researched Diviner Dedication) You find that your diviners seem to work best with full access to the world aether, with no shamans or others also making use of it. But aether also, as you\'ve already observed, naturally dissipates; running both captures more of the ambient pulses. You\'ll have to decide which jobs to prioritize... A natural enemy of industrialization. You frown. There must be something you can learn, from other peoples here, to capture more aether; it\'s impractical for your people to wander in anarchy to travel with the pulses.',
  },
  ritesOfBlessing: {
    id: 'story-rites-of-blessing',
    text: '(Researched Rites of Blessing) Your most devoted people can create Blessings, working as Acolytes, it seems. You\'ll need more knowledge to make more interesting equipment, and it\'s all such a fleeting power, but with some foresight, you\'re sure to achieve greater heights. You know it, deep in your heart.',
    hint: 'HINT: This is one realization of the within-loop optimization design element. Acolytes consume your Influence to build Blessings, which scale at 10x cost; by spending those Blessings on chosen Equipment, in your lab/when time travelling, you can optimize towards a particular goal. Assuming you\'re at loop 4 in the \'designed\' sequence from the FAQ, 2 Blessings here + village 5 friendly will get you an Aether Crystallizer. Or 3 Blessings, the third for getting a Diviner\'s Staff again, if you didn\'t make village 6 friendly yet (I did not) and want to gain a skill that will help towards completing the pre-challenge \'questline\'. Regardless; next loop, aether wise, you\'ll focus primarily on powering those crystallizer jobs - no shamans and comparatively minimal if any diviner time only for village 6 - to prepare for a grand goal and unlocking Challenges.',
  },
  village5: {
    // TODO mention aetheric wards
    // FAQ order - discovered & friendly in loop4
    id: 'story-village-5',
    text: '(Srivijaya) These elves seem to have great skill in working with the aether; they have some water dancers that seem to command the sea and sky to do their bidding. Your people also report some Being, sometimes walking among the people, that the elves all defer to. Once again - curious...',
  },
  village5Friendly: {
    // FAQ order - discovered & friendly in loop4
    // grants mana knowledge, i.e. steel and oil infusion; required diviner to get there
    id: 'story-village-5-friendly',
    text: '(Srivijaya) Once again, your people have converted another city to your sway. They teach you about how aether is a form of energy, of information, how they can sway the weather itself to their will and boost their exploration and farming efforts. While you don\'t have the same knack for instinctual control of the aether as them, you\'re a scientist. Surely you can figure out something to do with this aetheric energy. With this in mind, you set your will to working with their experts for a few days.\n\nIn this way, you find yourself walking through the central plaza, and a musclebound man drops out of the sky before you. He demands, "Stop! What foul words have you poisoned my worshippers with? Years of service, and you think you can take them from me?" You hesitate a moment; you also put your hands in your sleeves in preparation, and reply "Surely we could work together? Teach me of what you know and we -". "NO!". He attacks, quickly, with a spear pulled from what seems like thin air; it connects at your heart, but you feel hardly more than a bee sting. Your eyes open wide; he went for the kill; you must do the same. You take one of your blessed steel daggers, striking away his spear, and lunge with the other - seemingly right as your own counterattack touches him, he screams and disappears into a burst of blue motes. Aether? You slow down; feel your heart pounding; gather your wits.\n\nYou also slowly notice your people, and those of Srivijaya, watching you. You were never one for speeches, so you simply declare "I protect my own." That seems enough; your people calm, slowly dispersing and whispering to themselves, and go back to work.\n\nThe old man, young woman, and this musclebound brute - you wonder again, what are these people, these demigods? You suppose you are one, now; no simple skin and lab coat could block a spear to the heart. Well. You\'ll just have to make them cooperate, once you can find them, if they won\'t of their own volition.',
    hint: 'HINT: Build monuments to taste, or the \'designed\' count as seen in FAQ, build up at least 2/3 Blessings from Acolytes (2 for just crystallizer, or 3 for crystallizer+diviner staff, as hinted earlier and in \'designed\' FAQ sequence), then time travel anytime. The knowledge of infusion will benefit you most if used in the next loop instead of this one/immediately.',
  },
  aetherCrystallization: {
    id: 'story-aether-crystallization',
    text: '(Researched Aether Crystallization) Your people have learned enough, from you and through direct experience with aether, to work on coaxing it into a stable, crystal form. It is a slow process, and benefits from exclusive access to the world\'s pulses of aether. You believe you can take them to your lab, and with some of your own technology in your own domain, diffuse it in the world when you next travel back through time. Perhaps a few hundred crystals should help your efforts.',
    hint: 'HINT: Seriously, unstaff all your shamans while you\'re working seriously on generating aether crystals. Oil infusers and steel infusers are heavy users of aether as well; you\'ll rarely want to run them heavily without diffused aether and aether siphons active. Running a single diviner while you\'re still working towards finding village 6 is worthwhile, but definitely unstaff the diviner afterwards. Crystallizers will give pretty solid benefits to the aether baseline, in the form of diffused aether, if you get >= 276 aether crystals this loop.',
  },
  divineOil: {
    id: 'story-divine-oil',
    text: '(Researched Drill for Oil) Ah, oil. The stuff of wars, both to control and to feed the engine of logistical excellence. You could recognize the viscous liquid in any universe. And as you\'ve come to expect - of course, nothing is simple, not here - oil seems to diffuse when exposed to the air here. Some dissipating effect from the aether? Perhaps there\'s less aether permeating underground? Whatever the case, you\'ll need more tools to make use of it. You\'ll find a way; of that, by now, you\'re sure. This gives you renewed hope you could build rockets and access space, discover more properties of how this universe functions.',
  },
  village6: {
    // TODO mention aetheric wards
    // FAQ order - discovered & friendly in loop5
    id: 'story-village-6',
    text: '(Atlantis) Now this - this is an impressive culture. Elves and gnomes, all living together, hidden away on this floating island powered by some massive aethertech structures. You\'ll need some impressive creation of your own to sway them to your will.',
  },
  village6Friendly: {
    // FAQ order - discovered & friendly in loop5
    id: 'story-village-6-friendly',
    text: '(Atlantis) Infused oil, infused steel - with a sample of these goods in hand, and your increasingly powerful Influence domain, your admiration becomes mutual. They have deeply studied the aether, and are the rare society that have avoided the gaze of any demigods to date. They bring a unique perspective to your powers; working with a few of their experts, you gauge the depth of the gnomes\' influence converter and your other works; you sense there\'s a way for your most connected devotees to boost any infusion works you set your mind to.\n\nOil; steel; engines. Your mind churns. It will require some prep, the aether of this world is thin for the ambition you have in mind, but possible. You\'re convinced: you will put a devoted man or woman in space.',
    hint: 'HINT: If you\'ve built Monuments to taste, have some decent storage of Aether Crystals (276 is enough to grant 25 Diffused Aether in the next loop; 456 for 30 Diffused Aether; costs increase from there), and some Blessings (at least 3 recommended - the diviner\'s staff is required for oil, and two Aether Siphons are worth buying to make Aether notably more available), you\'re ready to time travel and tackle space.',
  },
  rocketStudy: {
    id: 'story-rocket-study',
    text: '(Researched Rocketry) It begins; your quest for space, for knowledge of the stars above. Your calculations indicate that you\'ll need significant stores of infused oil to make it off-planet. You\'ll need to have applied your people\'s faith to achieve greater storage, and have some diffused aether and/or siphons to prepare the oil in any rational timeframe. It\'s all doable; you will achieve.',
  },
  rocketLaunch: {
    id: 'story-rocket-launch',
    text: 'Space. Your tests, so far, are working; building this rocket was far more involved than you ever expected. The engine, in particular, took a huge number of tests and rework; your people were committed, but confused every step of the way. No matter. Your rocket is ready. Your devotee is ready. For this first launch, one is enough; you can gather a lot of data with one circuit around the planet, she just needs to take good notes.\n\nToday\'s the day. Veni, vidi, emisi.\n\nYour people vacate the immediate area; you order liftoff; she primes the pumps and starts the engine. Slow to start, it climbs; higher, higher, leaving a blue-mote tinged trail of exhaust, all the way to the sky. You take a moment, breathing in deeply - this is impressive. A new world, new physics, so many complications, and still - success. You close your eyes to absorb the fanatical energy of your people.\n\nAnd then you hear screams. Screams? You frown and look to the sky. A leviathon! A leviation, here, it must have observed your rocket and come to put an end to anything novel it hasn\'t seen before. Your devotee is surely lost; you can see an explosion at the end of your rocket\'s steam trail. For a moment, you find yourself in shock.\n\nNO! Yet again, no! You scream with anger, with all your power, but in the moment it\'s a show of impotence. The leviathon stands there, just outside the planet\'s atmosphere, undaunted. Passive, or watching? You can\'t tell. You can\'t know. Not yet. You should return to your lab, and consider what challenges you must set yourself to overcome. With one last look at the sky - at your next foe - you do so. You must not accept this.',
    hint: 'HINT: For FP gains, with 6 villages friendly/monuments built... And having reached space... challenges are now unlocked. New challenges will unlock as you complete more challenges, to greater heights. ABC - always be challenging - from this point forward; you can find challenges from your lab, the time travel page.',
  },
  basicRestart1: {
    id: 'story-basic-restart-1',
    text: 'One challenge done. Simple, but you have proven to yourself that you can start all over again, in this universe, and reach great heights. The leviathon, unlike that brute of a man, or the old man or young woman, repeats its actions exactly. Why? You frown. You haven\'t seen any of them again during your self imposed challenge.\n\nYet again, you tell yourself: no matter. They will show in time, or you\'ll force them to after dealing with this leviathon.\n\nRegardless - it\'s subtle, but your people are yet again more devoted to your works, and you continue collecting the best DNA samples from your people to splice together in your lab\'s cloning vats. Such challenges build your own confidence; your own power; your confidence in obedience. You should do more.',
    hint: 'NOTE: As of v0.4.x, This is the approximate end of story content! Fighting leviathons would introduce a steadier ITRTG like scaling mechanic on World Influence; you\'d need exponentially more to deal with each in sequence. Climbing higher would give some scaling benefit; unlock challenges; etc. Give it a review on galaxy.click if you enjoyed it - I enjoyed getting to this point and am happy to develop it further. If not, perhaps the resource heatmap for mobile and resources like aether represent my meaningful contributions to the genre.',
  },
  researchSurge3: {
    id: 'story-research-surge-3',
    text: 'Your research prowess is undeniable. With your skill and intelligence, you have no limits. You\'ve proven your skill; this gives you ideas on achieving yet more.',
    hint: 'NOTE: If you got this far, congratulations and thank you! Let me know so that when I add post-RSC#3 content, I can ensure your reward is backfilled on future versions.',
  },
} as const satisfies Record<string, StoryBeat>;

/** Id prefix of the log entries written when the avatar gains a skill. */
export const SKILL_ENTRY_ID_PREFIX = 'skill-gained-';

/** The hint text of a catalog beat, or undefined when it has none. */
export const getStoryHint = (storyId: string): string | undefined =>
  (Object.values(STORIES) as readonly StoryBeat[]).find((b) => b.id === storyId)?.hint;

/**
 * Text for the rebirth log entry. Under the opening line it lists what the loop
 * gained, one line per kind; a kind with nothing to list is left out.
 */
export const rebirthStoryText = (
  gained: { villages: readonly string[]; skills: readonly string[] },
): string => [
  'You enter your lab, ready to time travel again.',
  ...(gained.villages.length > 0 ? [`Villages befriended: ${gained.villages.join(', ')}`] : []),
  ...(gained.skills.length > 0 ? [`New skills: ${gained.skills.join(', ')}`] : []),
].join('\n');
