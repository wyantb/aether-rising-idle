# AI copy pass

Player-facing lines that read as LLM-written, most noticeable first. The call
is by voice, so some may be lines you wrote or already edited. Line numbers
can drift; search by name. Settings are left out.

## 1. Metal tool techs

One template down the whole ladder.

- [ ] **Bronze Hoe** (`src/data/technologies.ts:242`): "Bronze-tipped hoes make farming more productive. Requires a bronzesmith."
- [ ] **Bronze Axe** (`src/data/technologies.ts:250`): "Bronze axes fell trees faster. Requires a bronzesmith."
- [ ] **Bronze Chisel** (`src/data/technologies.ts:258`): "Bronze chisels carve stone with ease. Requires a bronzesmith."
- [ ] **Bronze Pick** (`src/data/technologies.ts:266`): "Bronze picks mine copper and tin more efficiently. Requires a bronzesmith."
- [ ] **Bronze Machete** (`src/data/technologies.ts:282`): "Bronze machetes help our explorers cut further and more quickly into the wild, making more maps. Requires a bronzesmith."
- [ ] **Iron Hoe** (`src/data/technologies.ts:348`): "Iron-tipped hoes till the soil faster than bronze. Requires a blacksmith."
- [ ] **Iron Axe** (`src/data/technologies.ts:356`): "Iron axes fell trees faster than bronze. Requires a blacksmith."
- [ ] **Iron Chisel** (`src/data/technologies.ts:364`): "Iron chisels carve stone faster than bronze. Requires a blacksmith."
- [ ] **Iron Pick** (`src/data/technologies.ts:372`): "Iron picks mine copper, tin, and iron more efficiently. Requires a blacksmith."
- [ ] **Iron Machete** (`src/data/technologies.ts:380`): "Iron machetes equip explorers better than bronze. Requires a blacksmith."
- [ ] **Iron Kiln** (`src/data/technologies.ts:388`): "Iron-reinforced kilns fire clay faster and hotter. Requires a blacksmith."
- [ ] **Iron Press** (`src/data/technologies.ts:396`): "Iron-geared presses squeeze wood pulp into paper more efficiently. Requires a blacksmith."
- [ ] **Steel Hoe** (`src/data/technologies.ts:582`): "Steel-edged hoes turn the soil faster than iron. Requires a steelsmith."
- [ ] **Steel Press** (`src/data/technologies.ts:590`): "Steel-geared presses function more reliably, and support more weight to press out moisture. Requires a steelsmith to keep in working order."
- [ ] **Steel Machete** (`src/data/technologies.ts:598`): "Steel machetes cut explorers a faster path through the wild. Requires a steelsmith."
- [ ] **Steel Axe** (`src/data/technologies.ts:606`): "Steel axes fell trees faster than iron. Requires a steelsmith."
- [ ] **Steel Chisel** (`src/data/technologies.ts:614`): "Steel chisels carve stone faster than iron. Requires a steelsmith."
- [ ] **Steel Pick** (`src/data/technologies.ts:622`): "Steel picks bite deeper into copper, tin, iron, lime and sand. Requires a steelsmith."
- [ ] **Steel Clay Kiln** (`src/data/technologies.ts:630`): "Steel-banded kilns fire clay at hotter, more controlled temperatures, for more productivity. Requires a steelsmith to maintain the kilns in good order."
- [ ] **Steel Mixer** (`src/data/technologies.ts:638`): "Steel-bladed mixers set concrete faster than old methods. Requires a steelsmith to maintain the mixer blades."

## 2. City Center tooltips

Reads like documentation.

- [ ] **City Housing** (`src/components/game/CityCenterPanel.tsx:595`): "The core of your community center, this housing supports your initial population."
- [ ] **City Storage** (`src/components/game/CityCenterPanel.tsx:616`): "The city center provides a small amount of base storage for all resources."
- [ ] **City Library** (`src/components/game/CityCenterPanel.tsx:635`): "The city library provides a place to store the research your people discover."

## 3. Tutorial help

Explains the rule, no opinion.

- [ ] **grow-village** (`src/data/goals.ts:79`): "Huts, and other future housing, are vital to powering your village. Population will be born automatically; all you need is time."
- [ ] **hierarchy** (`src/data/goals.ts:89`): "The Chief is an early research-boosting job; they amplify natural population research production and grow more powerful as your population grows."
- [ ] **estate** (`src/data/goals.ts:99`): "The Chief is an early research-boosting job; they amplify natural population research production and grow more powerful as your population grows."
- [ ] **chief** (`src/data/goals.ts:109`): "The Chief is an early research-boosting job; they amplify natural population research production and grow more powerful as your population grows."
- [ ] **library** (`src/data/goals.ts:129`): "A ${buildingName('library')} raises how much research you can store, which you need for every bigger idea to come."
- [ ] **library** (`src/data/goals.ts:130`): "It costs clay and paper. Keep at least one ${jobName('ceramist')} and one ${jobName('paper_maker')} at work, while your Food, Wood and Stone rates all stay positive."
- [ ] **mines** (`src/data/goals.ts:150`): "Deeper digging brings up the two metals that make bronze."
- [ ] **bronze** (`src/data/goals.ts:171`): "A ${jobName('bronze_caster')} turns copper and tin into bronze. Keep both mines staffed with enough population so the kiln does not run out."
- [ ] **bronzesmith** (`src/data/goals.ts:194`): "The ${buildingName('brazier')} is the forge your smith works at. It costs bronze, copper and tin as well as wood and stone, so keep the mines and the kiln working for positive rate/s income."
- [ ] **smith** (`src/data/goals.ts:204`): "Each bronze tool you research lets your ${jobName('brazier_tender')} make one kind of worker more productive. The smith uses up metal, so keep the mines and the kiln working."
- [ ] **befriend-village** (`src/data/goals.ts:260`): "A village turns friendly once your cultural influence is high enough. Keep plays coming, and watch the Diplomacy tab for how far you have to go."
- [ ] **iron** (`src/data/goals.ts:268`): "Mine iron ore, then smelt it into iron. Remember to keep food positive, so that your population grows."
- [ ] **blacksmith** (`src/data/goals.ts:299`): "Blacksmiths operating with Iron tools stack multiplicatively with your active bronzesmiths."
- [ ] **academia** (`src/data/goals.ts:308`): "The biggest ideas ahead cost more research than you can store today. Each ${buildingName('academia')} and ${buildingName('library')} raises that limit."
- [ ] **concrete** (`src/data/goals.ts:317`): "Lime and stone make concrete, which more advanced buildings will require."
- [ ] **insula** (`src/data/goals.ts:327`): "An ${buildingName('insula')} houses more people than a ${buildingName('hut')}. It needs concrete and plays."
- [ ] **glass** (`src/data/goals.ts:337`): "Sand becomes glass, which a monument needs."
- [ ] **astronomy** (`src/data/goals.ts:347`): "This takes a lot of stored research. If it does not fit, build more places that store research first."
- [ ] **observatory** (`src/data/goals.ts:358`): "It needs manuscripts from your ${jobName('scribe')} and discourse from a ${jobName('philosopher')} at your ${buildingName('academia')}."
- [ ] **observatory** (`src/data/goals.ts:359`): "The ${buildingName('observatory')} also raises how much research you can store."

## 4. Jobs

Flat one-liner plus mechanic.

- [ ] **Lumberjack** (`src/data/jobs.ts:217`): "Cuts wood from nearby forests."
- [ ] **Quarrier** (`src/data/jobs.ts:228`): "Mines stone from quarries."
- [ ] **Farmer** (`src/data/jobs.ts:239`): "Grows food on farmland to feed the population."
- [ ] **Copper Miner** (`src/data/jobs.ts:354`): "Digs deep for copper ore."
- [ ] **Tin Miner** (`src/data/jobs.ts:365`): "Extracts rare tin from sparse deposits."
- [ ] **Bronze Caster** (`src/data/jobs.ts:376`): "Smelts copper and tin into bronze."
- [ ] **Paper Maker** (`src/data/jobs.ts:387`): "Presses wood pulp into sheets of paper. Consumes wood, produces paper."
- [ ] **Iron Miner** (`src/data/jobs.ts:470`): "Sinks deep shafts to dig iron ore. Iron is abundant but lies far below the surface."
- [ ] **Iron Smelter** (`src/data/jobs.ts:482`): "Smelts iron ore in fierce heat to produce workable iron."
- [ ] **Coal Miner** (`src/data/jobs.ts:493`): "Digs coal from seams beneath the hills, excavating it for use. Coal burns hot enough to smelt steel."
- [ ] **Lime Miner** (`src/data/jobs.ts:504`): "Cuts limestone from deep beds and burns it to quicklime. Steel picks, when a steelsmith is staffed, speed the work."
- [ ] **Sand Miner** (`src/data/jobs.ts:516`): "Digs silica-rich sand from open pits. Steel picks, when a steelsmith is staffed, speed the work."
- [ ] **Glassblower** (`src/data/jobs.ts:539`): "Melts sand and blows it into glass. Fine handwork; not improved by metal tools."
- [ ] **Zinc Miner** (`src/data/jobs.ts:780`): "Digs zinc from scattered deposits. A slow, patient profession."
- [ ] **Brass Caster** (`src/data/jobs.ts:791`): "Melts copper and zinc into brass ingots, ready for working."

## 5. Buildings

"X. Provides work for Y."

- [ ] **Hut** (`src/data/buildings.ts:136`): "Basic housing for your population; provides additional pop capacity."
- [ ] **Lumberjack Post** (`src/data/buildings.ts:190`): "Provides work for lumberjacks; increasing wood production."
- [ ] **Quarry** (`src/data/buildings.ts:197`): "Provides work for quarry workers; increasing stone production."
- [ ] **Farm** (`src/data/buildings.ts:204`): "Provides work for farmers, increasing food production."
- [ ] **Grain Silo** (`src/data/buildings.ts:259`): "Stores food for your people."
- [ ] **Copper Mine** (`src/data/buildings.ts:286`): "Digs deep for copper ore. Provides work for copper miners."
- [ ] **Tin Mine** (`src/data/buildings.ts:294`): "Extracts rare tin deposits. Provides work for tin miners."
- [ ] **Paper Mill** (`src/data/buildings.ts:302`): "Processes wood pulp into sheets of paper. Provides work for paper makers."
- [ ] **Bronze Kiln** (`src/data/buildings.ts:313`): "A furnace for smelting copper and tin into bronze."
- [ ] **Library** (`src/data/buildings.ts:321`): "A repository of written research. Each library adds a research cap bonus, which is further upgraded by additional technologies."
- [ ] **Iron Mine** (`src/data/buildings.ts:382`): "Sinks deep shafts for iron ore. Provides work for iron miners."
- [ ] **Coal Mine** (`src/data/buildings.ts:390`): "Excavates seams of coal beneath the hills. Provides work for coal miners."
- [ ] **Iron Smelter** (`src/data/buildings.ts:398`): "A dedicated furnace for smelting raw iron ore into workable iron ingots."
- [ ] **Limestone Quarry** (`src/data/buildings.ts:406`): "Sinks shafts into limestone beds. Provides work for lime miners, who cut and burn the stone to quicklime."
- [ ] **Concrete Mixer** (`src/data/buildings.ts:423`): "Combines burned lime with crushed stone and water to set concrete. Provides work for concrete mixers."
- [ ] **Zinc Mine** (`src/data/buildings.ts:448`): "Opens scattered zinc deposits. Provides work for zinc miners."
- [ ] **Brass Foundry** (`src/data/buildings.ts:456`): "A foundry where copper and zinc are cast into stock brass ingots. Provides work for brass casters."
- [ ] **Steam Works** (`src/data/buildings.ts:464`): "A production factory that works many metals into steam parts (plates, pipes, valves, gauges, tanks etc). Provides work for steam fitters."
- [ ] **Scriptorium** (`src/data/buildings.ts:558`): "Scribes bind recorded discourse and paper into durable manuscripts. Provides work for scribes."
- [ ] **Sand Quarry** (`src/data/buildings.ts:577`): "Digs silica-rich sand from open pits. Provides work for sand miners."
- [ ] **Glassworks** (`src/data/buildings.ts:585`): "A hot furnace where glassblowers melt sand and blow it into glass. Provides work for glassblowers."

## 6. Shed and smith forges

Complete, evenly balanced spec.

- [ ] **Shed** (`src/data/buildings.ts:220`): "Stores a small amount of productive resources. Reinforcement techs expand what a shed can hold, raise how many can be built, and add to its build cost."
- [ ] **Bronzesmith** (`src/data/buildings.ts:336`): "A forge tended by a Bronzesmith, who forms bronze into useful tools. Each active tender boosts matching tool-tech jobs."
- [ ] **Blacksmith** (`src/data/buildings.ts:414`): "A forge tended by a Blacksmith, who forms iron into stronger tools. Each active smith boosts matching tool-tech jobs."
- [ ] **Steelsmith** (`src/data/buildings.ts:439`): "A forge tended by a Steelsmith, who works steel into sturdy, precise tools. Each active smith boosts matching tool-tech jobs."
- [ ] **Bronze Reinforcement** (`src/data/technologies.ts:233`): "Reinforce your sheds with stronger materials, allowing them to hold more and different types of goods. New sheds now cost bronze to build."
- [ ] **Iron Reinforcement** (`src/data/technologies.ts:339`): "Reinforce your sheds with stronger materials, allowing them to hold more and different types of goods. New sheds now cost iron to build."

## 7. Resource tooltips

"The X of Y." encyclopedia entries.

- [ ] **Gold** (`src/data/resources.ts:156`): "The medium of exchange. Spent and earned, never bought or sold."
- [ ] **Research** (`src/data/resources.ts:170`): "Accumulates from everyday discoveries. Used to unlock technologies."
- [ ] **Wood** (`src/data/resources.ts:198`): "The basic building material. Used for construction of many buildings."
- [ ] **Stone** (`src/data/resources.ts:211`): "Mined for sturdy buildings, clay, and other earthen projects."
- [ ] **Copper** (`src/data/resources.ts:224`): "A reddish metal mined from deep deposits. Used in alloys for tools."
- [ ] **Tin** (`src/data/resources.ts:237`): "A soft, silver-white metal. Rare deposits make it prized. Used in alloys for tools."
- [ ] **Iron** (`src/data/resources.ts:250`): "A heavy, dark ore dug from deep deposits. Can be cast into ingots for iron toolmaking."
- [ ] **Zinc** (`src/data/resources.ts:281`): "A bluish-white metal dug from scattered deposits. When alloyed with copper, it makes brass."
- [ ] **Lime** (`src/data/resources.ts:294`): "Limestone cut from deep quarries and burned to quicklime. The raw material for concrete."
- [ ] **Sand** (`src/data/resources.ts:307`): "Silica-rich sand dug from pits. The raw material for glass."
- [ ] **Clay** (`src/data/resources.ts:320`): "Shaped into pottery and other useful wares."
- [ ] **Paper** (`src/data/resources.ts:334`): "Sheets pressed from processed wood pulp. The foundation of literacy and a strong organizing tool for knowledge."
- [ ] **Bronze Ingot** (`src/data/resources.ts:348`): "A strong alloy of copper and tin. Superior to either metal alone, and used for tools."
- [ ] **Iron Ingot** (`src/data/resources.ts:362`): "A tough metal smelted from iron ore. Harder than bronze and the basis for stronger tools."
- [ ] **Steel Ingot** (`src/data/resources.ts:376`): "Iron refined with coal into a harder, tougher metal. The basis for sturdy, precise tools."
- [ ] **Brass Ingot** (`src/data/resources.ts:390`): "A bright, workable alloy of copper and zinc. The metal of valves, gauges, and fittings; so too of beautiful artisanal crafts."
- [ ] **Concrete** (`src/data/resources.ts:418`): "A pourable mix of lime, stone and water that hardens into rock. The foundation of monumental building."
- [ ] **Glass** (`src/data/resources.ts:432`): "Silica melted and blown into lenses, vessels, and windows. A precious classical material."
- [ ] **Plays** (`src/data/resources.ts:446`): "Written works performed for the people. The foundation of cultural influence."
- [ ] **Discourse** (`src/data/resources.ts:468`): "The recorded debates of philosophers. The raw material the Scriptorium binds into manuscripts."
- [ ] **Manuscript** (`src/data/resources.ts:489`): "A bound codex of recorded debates and some cultural stories. The durable form of discourse, kept in libraries and academies."

## 8. Smith-boost techs

"Stronger than ever", three times.

- [ ] **(FP) Bronze Crucible** (`src/data/technologies.ts:290`): "Boosted by your knowledge, bronze production is stronger than ever. Bronze-lined crucibles and tongs speed the casters at the kiln. Requires a bronzesmith."
- [ ] **(FP) Iron Bellows** (`src/data/technologies.ts:404`): "Boosted by your knowledge, iron ingot production is stronger than ever. Iron-fitted bellows keep the smelters hotter for longer. Requires a blacksmith."
- [ ] **(FP) Converter Lining** (`src/data/technologies.ts:646`): "Boosted by your knowledge, steel production is stronger than ever. Steel-plated linings let the converter run hotter and longer. Requires a steelsmith."

## 9. Temples

Tidy lists at a big moment.

- [ ] **Temple of the Unknown** (`src/data/monuments.ts:178`): "Dedicated to the investigation of the unknown, the curious, the unexpected. Inspires your people to yet again redouble their efforts towards all your works."
- [ ] **Temple of the Muse** (`src/data/monuments.ts:207`): "Dedicated to every art your people have learned: the stage, the canvas, the chisel and the workshop. Inspires them to further exploration of art and beauty writ large."

## 10. Other techs

Flat summary, then "Unlocks the X".

- [ ] **Grain Silo** (`src/data/technologies.ts:176`): "Store food for your people."
- [ ] **Mining** (`src/data/technologies.ts:217`): "Dig deeper into the earth to find valuable ores."
- [ ] **Bronze Alloy** (`src/data/technologies.ts:225`): "Combine copper and tin to create a stronger metal."
- [ ] **Trading** (`src/data/technologies.ts:299`): "Open formal trade with outsider villages. Markets and caravanserais may be built once a village is friendly."
- [ ] **Drama** (`src/data/technologies.ts:307`): "Stage written works for the people. Playwrights produce plays, the foundation of cultural influence."
- [ ] **Iron Mining** (`src/data/technologies.ts:323`): "Sink deeper shafts to reach iron ore, far below the copper and tin deposits."
- [ ] **Masonry** (`src/data/technologies.ts:429`): "Cut limestone and burn it into lime, then mix it with stone and water to set concrete that hardens like rock. Unlocks the limestone quarry and the concrete mixer."
- [ ] **Urbanism** (`src/data/technologies.ts:437`): "Stack homes four stories high with concrete and clay. Unlocks the Insula, a dense residential block that houses four people."
- [ ] **Patronage System** (`src/data/technologies.ts:445`): "Wealthy patrons fund the workshops and academies, expanding their capacity. Unlocks the Patronize line of follow-on research."
- [ ] **Manuscript Binding** (`src/data/technologies.ts:453`): "Bind the recorded debates of philosophers into durable codices. Unlocks the Scriptorium and the scribe."
- [ ] **Patronize Library** (`src/data/technologies.ts:461`): "A patron endows every library, adding 100 to its research storage."
- [ ] **Patronize Paper Makers** (`src/data/technologies.ts:469`): "A patron funds a second paper maker at every paper mill."
- [ ] **Patronize Academia** (`src/data/technologies.ts:477`): "A patron endows every academia, adding 375 to its research storage."
- [ ] **Drama Guild** (`src/data/technologies.ts:494`): "A formal guild of dramaturges stages manuscripts as living culture. Unlocks the Drama Guild and lifts playwright productivity."
- [ ] **Dramatic Culture** (`src/data/technologies.ts:502`): "The dramaturge's craft spreads through the scriptorium and paper mill, lifting scribe and paper maker productivity."

## 11. Em dashes

You type " - ".

- [ ] **Coal** (`src/data/resources.ts:268`): "A black, combustible rock dug from seams beneath the hills. Burns far hotter than wood — the first step toward steel."
- [ ] **Iron Smelting** (`src/data/technologies.ts:331`): "Smelt iron ore in fierce heat to produce workable iron — a tougher metal than bronze."
- [ ] **Glassblowing** (`src/data/technologies.ts:510`): "Melt silica sand and blow it into glass — lenses, vessels, and windows. Unlocks the sand quarry, the glassworks, and the glassblower."

## 12. Market and species

Rule-first, or generic fantasy.

- [ ] **Merchant** (`src/data/jobs.ts:250`): "Trades goods at the market. Each merchant carries one buy and one sell trade per tick."
- [ ] **Market** (`src/data/buildings.ts:354`): "Provides 1 merchant job; enabling resource trading. Requires a friendly outsider village to build."
- [ ] **Caravanserai** (`src/data/buildings.ts:362`): "A trading house on the caravan route. It has no staff of its own, but it gives every merchant room for one more trade position. Requires a friendly outsider village to build."
- [ ] **Gnome** (`src/data/species.ts:136`): "Remarkably wise, with vision and intelligence beyond the norm."

## 13. Equipment

Stock fantasy opening.

- [ ] **Aether Crystallizer** (`src/data/equipment.ts:58`): "A lattice of gem and glass that hums when the world aether is thick. Each one you bring into a loop lets your people research Aether Crystallization one level deeper, to build a Crystallization Hall and set crystallizers to coax aether into a stable crystal form."

## 14. Faith buys

Documentation phrasing.

- [ ] **Foundation - Shamanist Aether Rituals** (`src/data/faithBuys.ts:137`): "Grants the Shamanist Aether Rituals skill, which opens the tech of the same name. One-time."
- [ ] **QoL: Queue All Research** (`src/data/faithBuys.ts:194`): "Adds a Queue all button to the research tab, which queues every technology your people have mastered before and is available this loop. One-time."
- [ ] **Trade Partner (marked TODO BRIAN)** (`src/data/faithBuys.ts:646`): "${RESOURCES[first as ResourceEnum]?.name ?? first} can be traded at market without a friendly village."
- [ ] **Extra Trade Routes (marked TODO BRIAN)** (`src/data/faithBuys.ts:650`): "Raises the copy cap of both the Market and the Caravanserai by one per buy."
