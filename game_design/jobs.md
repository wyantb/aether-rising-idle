# Jobs

Jobs define how your population is employed. Each job has a base production rate
per worker, a capacity (often tied to buildings), and optional default status.

## Core Rules

- **Jobs produce resources per tick.** The engine's tick rate is `TICKS_PER_SECOND` (`systems/ticks.ts`).
  Each worker in a job generates a fixed rate per tick.
- **Job capacity comes from buildings.** Each building of a given type adds
  one capacity slot for its associated job. E.g., three Lumberjack Camps → three Lumberjack job slots.
- **A job may wait for a tech** (`requiresTech` on the job def, the librarian). Until it is researched the job has
  no slots, whatever buildings and monuments grant, and is not listed; anyone assigned to it returns to the default job.
- **Uncapped jobs** (Settler, Unemployed) have no capacity limit and can be set as the
  "default" job. When a population point becomes available (new life), it
  is assigned to the default job automatically.
- **Default job indicator.** Jobs that can be defaulted show a `(D)` button.
  Jobs that cannot be defaulted, or are currently the default, show a blank
  space for layout consistency.
- **Food consumption.** Each population point (life) consumes food every
  tick, at a rate set by its species (`foodConsumption` in
  `src/data/species.ts`). This applies regardless of job.
- **Jobs have a priority order.** The Jobs panel lists the jobs top to bottom,
  and the player can move a job up or down with the buttons next to its name,
  or drag it by the handle to any place in the list. The order decides which
  species fills which job slot: the engine fills jobs top to bottom, assigning
  the best available species to each one, then rebalances after every change.
  Settler and Unemployed are always at the bottom and cannot be moved.
  The order holds every job, including the ones that are not on screen, so
  a job whose building is not up yet appears where the player left it once
  the building is.
- **The suggested order.** The wrench button before the Jobs tab's filters
  opens a dialog with "Use suggested job order" (the `suggestedJobOrder`
  setting). While it is checked the jobs follow `DEFAULT_JOB_ORDER`, the drag
  handles and arrows are hidden, and a job takes its suggested place when its
  building goes up. Unchecking the box leaves the jobs where the suggested order
  has them, and the player arranges them from there. New worlds start with it
  on. A save from before the setting loads with it off, in its own order.
  It carries across time travel like the other settings.
  The same dialog has an on/off checkbox for each job pool the player owns,
  the same switch as the pool's own wrench.
- **A drag places a job among the jobs on screen.** The place a job is dropped
  on is counted among the jobs the player can see, so a job that is not on
  screen does not take a spot. The visible jobs keep the places they hold in
  the full order, so a job that is not on screen stays where it was.
- **Rates are derived, not measured.** The rate shown for a resource is the
  net per-tick rate summed over staffed jobs, multiplied by the tick frequency. The engine must not derive rates from a before/after
  snapshot of the resource amounts: that lags a tick behind and folds
  one-off events such as building costs into the rate. Market flows are
  included in these rates; see `game_design/market.md`.
- **Temple Boost column.** Once any monument's Devotion that unlocks temple boosts is owned, each
  job row has a Temple Boost button that assigns one of the temples' boost
  slots to the job, multiplying its production. Pure boosters cannot take one,
  nor can the jobs flagged `noTempleBoost` (shaman, diviner, oil and steel infusers, crystallizer, dramaturge).
  See `game_design/monuments.md`, "World Influence boosts".

## Merchants

- **The Merchant job gives trade capacity.** A worker assigned to it becomes
  a merchant and can carry market orders. It produces and consumes nothing
  beyond the food every worker eats.
- **Everything else about merchants lives in `game_design/market.md`.** How
  many trades a merchant carries, how those trades are allocated, how they
  settle, and what happens when a merchant is removed are all market rules.

## Job Catalog

See src/data/jobs.ts

### Building → Job Mapping

| Building | Job Provided |
|----------|-------------|
| Lumberjack Camp | Lumberjack (+1 capacity) |
| Quarry | Quarrier (+1 capacity) |
| Market | Merchant (+1 capacity) |
| Sand Quarry | Sand Miner (+1 capacity) |
| Glassworks | Glassblower (+1 capacity) |
| Observatory | Astronomer (+1 capacity) |
| Steel Furnace | Steelworker (+1 capacity) |
| Steelsmith | Steelsmith (+1 capacity) |
| School Supply Depot | Supply Administrator (+1 capacity) |
| Shaman Hut | Shaman (+1 capacity) |

Not every building appears in this table. A building that grants no job slot
is listed in `game_design/buildings.md` instead. The Caravanserai is one of
them: it adds no worker, but it gives every merchant an extra trade
position.

## Affected resources

A job may list `affectsResources`: resources it influences without producing
or consuming them. The Supply Administrator lists paper and research, since it
lifts the output of paper makers, philosophers and scribes. The Diviner lists geo knowledge (maps), since it boosts explorers. A resource's tab
and the Jobs-tab resource filter treat such a job as using every resource it
lists, so it appears (with its building) under each of them.

## Shaman

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Shaman | Shaman Hut | research | — | wisdom / intelligence |

The shaman's main effect is not its research. A staffed shaman pulls aether from
the world pool, and the aether caught boosts one district's production. The
pull scales with the shaman's aether sensitivity, not the job stats. See
`game_design/mana.md`.

## Acolyte

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Acolyte | Sanctum | — | — | intelligence / dexterity (faith efficiency scales the build rate) |

The acolyte makes nothing itself: staffed acolytes work on
Channelling Blessings in the City Center, at a rate set by their stats and, as a
secondary mechanic, their faith efficiency. See `game_design/blessings.md`.

## Diviner

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Diviner | Scrying Pavilion | divination time (hidden) | — | wisdom / intelligence (aether sensitivity governs the pull) |

The diviner pulls world aether like a shaman and, while it captures enough,
boosts astronomers, explorers and the rare-ore miners by the divinations the wrench switches on. See `game_design/mana.md`.

## Oil Infuser

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Oil Infuser | Infusion Chamber | infused oil | oil | intelligence / wisdom; needs aether sensitivity |

An aether job (`aetherTech`, `aetherScaled`): it pulls aether, works only
while each worker captures its need, and scales its production by the aether
efficiency. See `mana.md`, Infusers. A `starved_infuser` job warning shows
while it is staffed and not working.

## Steel Infuser

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Steel Infuser | Steel Infusion Hall | infused steel | steel | intelligence / wisdom; needs aether sensitivity |

The oil infuser's twin: an aether puller (`aetherScaled`) with its own
`aetherPull` and `aetherNeed`; the two infusers share the
`starved_infuser` warning. It sits right behind the oil infuser in the default
job order.

## Infusion Cantor

| Job | Building | Production | Consumption | Boost |
|-----|----------|------------|-------------|-------|
| Infusion Cantor | Infusion Chantry | none | none | `1 + coef x log10(World Influence) x faith efficiency ÷ 100` per cantor on both infusers' output |

A booster (`boosts.worldInfluenceCoef` replaces `perWorker`, listing `infuser`
and `steel_infuser` under Infusion Cantors). It reads the *current* World
Influence, so the boost follows the world as it grows; the boost grows only logarithmically.
**Faith Efficiency** is the only stat the
job reads: each cantor's share scales with the staff's average (100 is
neutral), and it ranks species for the job slot. Like a shaman's boost it multiplies production only: the infusers pull the
same aether and burn the same oil or steel. A cantor's boost adds to other
cantors' (the granter's workers sum).

## Crystallizer

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Crystallizer | Crystallization Hall | aether crystals, per aether captured | none | wisdom / intelligence; needs aether sensitivity |

An aether job with `aetherProportional`: it makes crystals in proportion to the
aether each worker captures, with no minimum. See `mana.md`, Crystallizers and
the aether floor.

## Oil driller

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Oil Driller | Steam Drill Derrick | oil | — | constitution / intelligence |

A job may list `poweredBy`: booster jobs that must each be working and
powering it, or it does nothing. The oil driller lists the steam engineer and
the diviner. A booster powers a job when it is staffed, has a researched,
switched-on target tech that lists the job (the steam engineer's `drill_oil`,
the diviner's `divination_oil`; both are entries of rate 0), and, for a
diviner, is working (see `mana.md`). Both list `oil` in
`affectsResources`, so they sit with the driller on the Oil tab. The engine gives an unpowered job a
production multiplier of 0, and a `unpowered_driller` job warning shows
while the driller is staffed and not powered. The engineer's upkeep (coal and
steam parts) is what the powered job costs; the driller consumes nothing itself.

When the diviner powers a job, how well the diviners work scales its
production (`getDivinerEfficiencyState`): the diviner's `aetherNeed.minEfficiency` while each diviner captures just what it needs, rising linearly to full yield at `aetherNeed.fullMultiple` times that need.

## Tool boosts

- **Boosts stack in two layers** (`getJobToolBoost`, which returns the final
  multiplier, base 1). Within one granter (a job with `boosts`, such as the
  bronzesmith), the contributions of its workers and matching techs sum:
  `n` workers at `perWorker` `p` give `1 + n×p`. Across granters the per-granter
  factors **multiply**, so iron tools compound on bronze tools. A smith perk
  changes the first layer (see `rebirth.md`, Faith buys).
- **A granter that cannot pay its consumption grants nothing**
  (`getActiveGranters`): a starved smith is simply absent that tick.
- **The smiths front-load their boost onto a single worker**, so their
  buildings declare a steep `scaleFactor` (see `buildings.md`).
- **The tool splits** per metal tier are in `technology.md`, Patterns; the
  tech-to-job mapping and the `perWorker` values are in `src/data/jobs.ts`.

## Explorer cache finds

The chance of a cache find is `CACHE_CHANCE_PER_TICK`
(`explorationSystem.ts`) times the explorer's stat factor and tool boost, the
same two multipliers as its geo-knowledge. The engine works it out per job and
`rollCaches` rolls against it. `getCacheChancePerTick(jobId)` exposes it for the
job tooltip, which shows it below a divider.

## Job pools

A **job pool** is a virtual job that hands the workers put in it to a family
of real jobs, so the player manages one number instead of many. Pools are data
(`JOB_POOLS` in `src/data/jobPools.ts`), so a second pool, over another set of
jobs, is another entry. Two are built: the **Raw Resource Pool**, unlocked by the
one-time Faith buy *QoL: Raw Resource Job Pool*, and the **Manufactured Resource Pool**,
unlocked by *QoL: Manufactured Resource Job Pool*, the **Cultural Resource Pool**
over the cultural jobs, unlocked by *QoL: Cultural Resource Job Pool*, and the
**Research Pool**, unlocked by *QoL: Research Job Pool*; each of those three
needs the raw buy first and nothing else (see `rebirth.md`). The research pool places
its workers by its own rules (below).

- **On by default from the next loop.** A pool is off when bought. Time travel
  (`enableNewJobPools`) switches on every owned pool the player has never
  switched, so a pool comes on in the first new loop after its Faith buy. A pool
  the player has switched keeps that choice in every later loop.
- **Members.** A pool manages every job with a building whose production
  includes a resource of the pool's `category` (`getJobPoolMembers`), except a job
  tagged `managedViaPool: false`: the oil driller (oil), the
  merchant, and the salon host (discourse stays by hand). A job also belongs to the pool only when its
  `poolGroup` matches the pool's `group`: the cultural jobs (playwright,
  painter, sculptor, artisan) carry `poolGroup: 'cultural'`, so the manufactured
  pool, which takes the plain group, leaves them to the cultural pool (`group: 'cultural'`). The
  manufactured pool's category is `manufactured`, so the aether-manufactured infusers are
  never members. A job the pool manages is managed for that one resource.
- **The pool owns no workers.** Its size is the workers on its member jobs and its
  limit is the sum of their capacities; no job goes over its own. Putting a worker in
  the pool (`assignJobPoolWorkers`) places it on a member job, taking someone
  from the people with no job; taking one out sends it back to the default job.
  Births, time travel and the new-loop default job never touch a pool: a new loop
  starts with an empty pool, while the switch and ratios carry over like every
  setting.
- **The switch and ratios** are `settings.jobPools[poolId]`: `enabled` and a
  `ratios` record by resource, each a whole number from 0 to `MAX_JOB_POOL_RATIO`
  (`clampJobPoolRatio`; a saved value outside the range reads clamped). A pool starts off with its `defaultRatios`, plain numbers on the def that list every resource the pool manages (each scaled so the largest is 100; the cultural ones put plays, which buildings spend, ahead of the arts). The wrench's Restore Default Ratios writes them back. Switching
  on leaves the workers already on the member jobs where they are (they count
  toward the pool at once); switching off does the same. While a pool is on, its
  member jobs' own worker buttons are locked and `assignWorkers` refuses them.
- **Placement** (`allocateJobPool` in `src/systems/jobPool.ts`, a pure function the
  engine feeds) runs about every `JOB_POOL_INTERVAL_SECONDS` seconds of ticks
  (`processJobPools`), and also on the next tick after the switch, a ratio or the
  balance setting changes, or a building adds a job slot. Batched ticks run it on the
  same ticks as single ones. It places the pool's workers in this order:
  Net income counts a starved consumer too: a job that cannot pay for its inputs
  drops out of the shown rates, so its need counts for each input it is short of
  now or that is flagged short for a consumer (the input stall behind the resource
  panel's warning; `getPoolNetRates`). The wants and the queue button read the
  same figure.

  0. **The people** (a pool with a food job, see below). While food is not near
     its cap, farmers come before every other job.
  1. **Break even.** Every managed resource with a negative net income gets workers
     until its income is zero, the one that runs out soonest (stock over deficit) first;
     with too few workers the later ones go short.
  2. **A first worker.** Every managed resource still without a worker gets one, even
     with no ratio or use yet, unless its storage is full.
  3. **The ratios** (of the active priority, see below, or else the pool's own).
     The rest go one at a time to the ratio'd resource furthest below its
     share, counted in net income (default) or in workers, per
     `settings.jobPoolBalance`. A resource without a ratio gets only its break-even
     workers. A resource whose storage is full is skipped (full from 99% of the
     cap until it falls under 90%, so the pool does not flip-flop at the cap), unless
     nothing else has room.
  4. **Anywhere.** Workers that still have no place fill any member job with room.
  A near-tie keeps the workers where they stand. So does a move the next pass
  would only undo: a job's yield follows the species working it, which follows
  the headcounts, so two splits can each ask for the other. The pool tries the
  new split, and if it asks for the standing one back without leaving any
  resource less short, nothing moves (`isJobPoolSwapBack`).
- **Food.** The farmer is a raw pool member, and everyone eating is the demand
  for it: food's net income covers what people, jobs, trades and decay take.
  The raw pool's default food ratio is 0. The pool feeds the people whatever
  the ratios in use, a priority's included (the `sustenance` input of
  `allocateJobPool`):
  - **Building up.** It places the fewest farmers that gain food, before any
    other job, until the stock reaches `FOOD_POOL_EASE_AT` of the cap.
  - **Easing off.** From there it keeps the most farmers that still lose food
    (at most one fewer than building up), so the stock drains slowly until it
    is under `FOOD_POOL_REFILL_UNDER` of the cap. Other shortages come first.
    A food ratio adds nobody meanwhile.
  - **A food ratio** above 0 puts extra workers on food while building up.
  - **Short of food.** The pool row warns while it is building up and its
    planned split still loses food (`isJobPoolShortOfFood`), whether the pool
    has too few people or the farms too few slots.
- **Inputs.** The pool is optimistic: it places a member's workers as if its inputs will
  be there, and counts what they eat in the input incomes it ranks. The rates shown
  to the player stay the real ones, so a shortage is visible. The raw pool reacts to
  negative incomes first the next time it runs; if it has no workers or slots left to
  cover an input, that input drains and the jobs that eat it stand idle until the player
  builds more or assigns more workers.
- **Net income** is `getTickRates` with the pool's own jobs taken out and put back at
  the planned size, so what other jobs consume counts. A member's per-worker yield uses
  its current staff's stat factor (1 while empty), the tool, Faith, World Influence,
  district and temple boosts; the species mix of a planned split is not predicted.
  Species are re-dealt from the counts afterwards (`balanceWorkers`).
- **Where it shows.** A pool row (`JobPoolRow.tsx`) sits above the jobs on the Jobs
  tab and once at the top of the Producer Jobs of each resource tab whose resource it
  manages, once its Faith buy is owned. The population tab lists every owned pool's row
  at the top of its Global Jobs, as one place to manage the pooled jobs; it lists no
  member jobs. The
  exception is a member that is a global job, the farmer, which it lists until
  the pool is on and staffs it. A row has the
  wrench (switch and ratios, one number per resource of the member jobs already built),
  `« ‹ › »` and a count
  (`Off` while switched off). The balance setting is the last section of Settings →
  Gameplay, shown once a pool is owned.

### Pool priorities

The raw, manufactured and cultural pools each keep an ordered list of
**priorities** (`settings.jobPools[poolId].priorities`), each a name, a switch,
a condition and a whole list of ratios. The topmost priority that is on and
whose condition holds (`getActiveJobPoolPriority`) is used in place of the
pool's ratios; with none, the pool's own apply. Nothing is mixed between lists.
A new priority starts as a copy of the pool's ratios. The research pool has no
priorities.

A priority is listed only once the player has seen, in any loop, what its
condition names: every monument or tech of an "all of", one of an "any of" or a
"short of", the project's tech (`isJobPoolConditionSeenState`). A hidden one
cannot hold, keeps its place in the order (the arrows trade places with the
next listed one), and is exported and imported like any other. The editor
offers only seen resources, monuments, projects and techs.

The conditions (`JobPoolConditionSchema`):

- **Short of** one or more resources: some entry of the building queue needs
  more of one than is on hand. Each queued copy is priced on its own, and one
  that costs more than storage holds, or is past its copy cap, does not count.
- **A project is being built:** the rocket or Channelling Blessings is switched on.
- **Building any of** some monuments: at least one of them is switched on.
- **Building all of** some monuments: every one of them is switched on.
- **Researched all of** some technologies, in this loop.

A condition with nothing picked never holds.

A pool's `builtInPriorities` are handed out once the pool is owned (the raw one
also needs the Building Queue buy), whichever buy comes last, and on loading a
world that already owns them. `builtInsAdded` remembers them, so a deleted one
does not come back. **Restore default job pools**, beside the export and import in
Settings, puts every pool's ratios and priorities back to the catalog's after a
confirm (`restoreDefaultJobPools`): priorities the player made are deleted and
deleted built-ins return. Which pools are switched on stays. From then on they are ordinary priorities. Priorities carry
over between loops like every setting.

**Settings → Saves & Data** exports every pool's ratios and priorities as a
readable JSON file and imports one after a confirm (`jobPoolConfig.ts`). An
import replaces those for the pools in the file and touches nothing else,
the pool switches included. A file with anything wrong in it is refused whole, with the
first fault named: an unknown or missing entry, a ratio that is not a whole
number from 0 to `MAX_JOB_POOL_RATIO`, an unknown resource, monument or
technology, or a repeated priority id. A resource a ratio list leaves out is 0.

A 0.4.2 save whose stored ratios for a pool are exactly that version's defaults
loads with the current defaults (`upgradeJobPoolRatios`), once.

### Pool wants and the queue button

A resource pool **wants** a building (`getJobPoolWants`) when the pool fills
every slot of the job it powers and would put more workers there, the job's
resource is holding the city back (a queued building is short of it, or its
stock is falling), and another copy can be built. The **amount** wanted is the
further copies that would seat the workers the pool would put on the job given
room, less the copies already queued. A pool that is on and wants something
carries a warning on its row that lists the buildings and any amount above one,
with or without Building Queue. The research pool wants none.

With Building Queue, rows have a **Q** button:

- On a job row it queues one more of the building that gives the job its slots
  (`BUILDING_FOR_JOB`). Settler and Unemployed have their default button there.
  Job rows have it on wide screens only.
- On a pool row each press queues one of each wanted building, so a want of
  several takes that many presses, each building dropping out once its amount
  is queued. When nothing wanted can be queued, a press queues one of each
  whose job is fully staffed (`getJobPoolQueuePlan`). Both go in job order, up
  to the room in the queue. On a narrow screen it takes the slot of the job
  rows' temple boost.

A copy cannot be queued past a building limit or village gate (queued copies
count), when it costs more than storage holds, or when the queue is full; the
button is then greyed out and its tooltip says why.

### The research pool

The research pool (`group: 'research'`, `research: { resource: 'research' }` on its def) manages
the jobs tagged `poolGroup: 'research'`: the philosopher, researcher, research assistant,
librarian, chief and scribe. The astronomer, the explorer and the aether jobs (shaman, diviner,
crystallizer) are not members. Its ratios are keyed by job id, not by resource, and
`defaultRatios` gives the philosopher and the scribe one. Its placement is `allocateResearchPool`, which prices
a staffing through the engine (`createResearchPricer`: the net research and discourse a
tick, with boosters, upkeep and the chief's population bonus) instead of the net-income model of
the other pools. The pricer reads what a staffing cannot change (stat factors, district, Faith and
World Influence multipliers, the population's own research) once per pass, and what only the boosters
change (the research assistant's and librarian's effects) once per count of them, so a trial staffing is a few
multiplications:

1. **The scribe, a feeder.** The scribe makes manuscripts, not research, and is managed for manuscripts
   (the pool's member list gives it that resource). It gets workers while manuscripts' net income is negative
   (at most its slots, and within the discourse limit), and none while manuscript storage is full (full from 99% of
   the cap until it falls under 90%), unless research storage is full too (same margin): manuscripts pay
   scientific influence as they are made, so a full store of them still earns, and the Scribes keep their slots. Beyond break-even it takes part by its ratio like any other job (step 2); with no ratio
   it gets its break-even workers, the optimizer never places it, and it takes others only as in step 4.
2. **Ratios.** Jobs with a ratio fill in proportion to it, up to their slots.
3. **The optimizer.** Every other job except the scribe (the librarians included) gets workers one at a time wherever the
   net research rate rises most, stopping when no job adds research.
4. **Anyone left** goes to the scribe while it has a slot and the discourse for it, whatever its ratio and
   however full the manuscripts, so the pool keeps its people. Only then do workers go to the default job.

Discourse is a hard limit: a job that eats discourse (the researcher) is never given a worker that would take
the net discourse rate below zero, so when discourse is already negative the pool places none of them.
The limit is asked again as workers go in: a job held back while its producers are still unplaced is
retried after each placement.

## Required stats

A job's `JOB_STATS` entry may carry `requires: { stat, min }`
(`REQUIRED_STAT_MINIMUM`). The shaman and diviner require aether
sensitivity, the acolyte and infusion cantor faith efficiency. It is a priority, never a gate: a
worker given to the job always gets some species. Among the species still free,
those with at least `min` of the stat are tried first, then the rest, and each
group is ordered by the required stat, then the primary stat, then the
secondary stat, highest first. A world of only humans therefore still staffs
every job. Jobs without `requires` take the species with the best job factor.

## Job category flags

`aetherTech` and `steamtech` are optional flags on a job in `src/data/jobs.ts`.
The Jobs tab's Aether and Steam category filters select the jobs carrying them
(the shaman and diviner; the steam fitter, steam engineer and oil driller). An option appears only when
a visible job carries the flag.

## Job warnings

A job warning flags a likely player mistake. The kinds live in
`src/data/jobWarnings.ts`; `getJobWarnings` (`systems/jobWarnings.ts`, read
through `engine.getJobWarnings()`) derives the active ones from the world on
every read, and nothing is saved.

- **Low aether efficiency.** A job flagged `aetherTech` (the shaman) warns
  once per species that has a worker staffed on it and a `manaSensitivity` below `LOW_MANA_SENSITIVITY_THRESHOLD`. A species at or above the
  threshold, an unstaffed job and a job without the flag never warn.

- **Idle booster.** A staffed job with `targetConfig` that powers no target
  (none researched, or every box unchecked) warns once, since it consumes and
  boosts nothing. Unstaffed, or with any target on, it never warns.

- **Starved diviner.** A staffed diviner warns while the aether it captures is
  below the diviner's `aetherNeed.need` per diviner (see `mana.md`), since it then boosts
  nothing.

- **No food.** The farmer warns while the food stock is at or below zero,
  since births stall and time travel is locked until the people eat again (see
  `population.md`). It shows whether or not the job is staffed.

- **Idle acolyte.** A staffed acolyte warns while Channelling Blessings
  is toggled off, since it then makes no progress (see `blessings.md`). It
  also shows on the City Center tab, the City Center's Projects tab and the
  project's heading. Unstaffed, or with the project on, it never warns.

- **Unstaffed project.** A project that is switched on or has a target (the
  Channelling Blessings) while the job that builds it has no workers warns on that
  job, since it makes no progress. The project def names the job
  (`BLESSING_PROJECT.jobId`). It shows on the job's row, the City Center tab,
  the City Center's Projects tab and the project's heading. A project that is
  off with no target never warns.

The Jobs tab shows a warning icon while any warning is active and its tooltip
gives the count. The job's row shows the icon beside its name, with a tooltip
naming the species and its value, or, for an idle booster, saying the booster
is doing nothing and pointing at the wrench.

## Classical Age jobs

Three jobs arrive with the Glass / Observatory chain (see
`game_design/buildings.md`):

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Sand Miner | Sand Quarry | sand | — | strength / constitution |
| Glassblower | Glassworks | glass | sand + wood | dexterity / intelligence |
| Astronomer | Observatory | research + geo_knowledge | — | intelligence / wisdom |

- **Sand Miner** is a mining job (strength/constitution), sped by a steel
  pick when a steelsmith is staffed, like the lime miner. Iron picks do not
  boost it: sand arrives after the Iron Age, so iron tools are its baseline.
- **Glassblower** is fine handwork (dexterity/intelligence) and is **not**
  improved by metal tools.
- **Astronomer** needs only the capacity slot the Observatory provides. It produces a large amount of geo_knowledge plus research, reflecting star-chart surveying.

## Steel Age jobs

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Steelworker | Steel Furnace | steel | iron + coal | wisdom / strength |
| Steelsmith | Steelsmith | — (boost) | steel | none |

- **Steelworker** is a converter in the iron smelter's mold: it turns iron ingots and coal into steel. Steel's `baseFactor` clears the manufactured-value floor in `catalogValueInvariants`.
- **Steelsmith** is the third tool forge. Each of its boosts is set per job and they multiply with the bronzesmith's and blacksmith's, like theirs with each
  other. `steel_pick` covers the copper, tin, iron, lime and sand
  miners; `steel_mixer` the concrete mixer; `steel_kiln` the
  ceramist; `steel_press` the paper maker. `optimized_coal`, a Steam Age tech, boosts the coal miner by a smaller amount per smith.

## Victorian Age jobs

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Salon Host | Salon | discourse | coffee | charisma / wisdom |
| Painter | Painter Studio | painting | paper + plays | dexterity / charisma |
| Sculptor | Sculpture Studio | sculpture | clay + plays | dexterity / strength |
| Artisan | Artisan Workshop | curios | wood + brass + glass + plays | dexterity / intelligence |
| Researcher | Research Club | research | discourse | intelligence / wisdom |
| Research Assistant | Research Lab | research + discourse | paper | intelligence / dexterity |

- **Artisan** joins wood, brass fittings, glass and plays into curios, a cultural manufactured good. The output is worth more than its inputs by at least the floor in `catalogValueInvariants`. Curios carry `productionInfluence`, which is set so one artisan's influence stays under a dramaturge's.
- **Salon Host** produces several philosophers' worth of discourse. Its coffee use is a fraction of what one trade position carries, so one position feeds more than one host.
- **Researcher** drinks several philosophers' worth of discourse, which is what limits how many can work.
- **Research Assistant** is also a boost job: each one lifts philosophers and researchers by a fraction.

## Belle Époque jobs

| Job | Building | Production | Consumption | Stats (primary/secondary) |
|-----|----------|------------|-------------|---------------------------|
| Supply Administrator | School Supply Depot | — (boost) | none | none |
| Zinc Miner | Zinc Mine | zinc | none | strength / dexterity |
| Brass Caster | Brass Foundry | brass | copper + zinc | wisdom / constitution |
| Steam Fitter | Steam Works | steam parts | steel + copper + brass | intelligence / dexterity |
| Steam Engineer | Steam Engine House | — (boost) | coal + steam parts | none |

- **Supply Administrator** is a pure boost job in the smiths' mold. With School Supply Network each one lifts paper makers, philosophers and scribes (per-job amounts on the tech def).
- **Zinc Miner** is slower than the copper, tin and coal miners: zinc lies in scattered deposits.
- **Brass Caster** is the bronze caster's mold with zinc in place of tin.
- **Steam Fitter** turns steel, copper and brass straight into steam parts,
  with no intermediate plate or tube resource.
- **Steam Engineer** is the strongest boost job and the most expensive to run. Its
  upkeep is more coal than three coal miners dig and more steam parts than
  three fitters make, so one engineer needs a whole production chain behind
  it. It is a boost job in the smiths' mold (`boosts.byTech`, one tech per
  target), with two differences.
  - **Targets.** Each target tech lifts one job: bronze caster, iron smelter, steelworker, brass caster, concrete mixer and paper maker (per-engineer amounts on the tech defs). Boosts add per engineer
    and multiply with other granters, as the smiths' do.
  - **Configuration (`targetConfig`).** The player chooses which researched
    targets the engineer powers, with the wrench button on its job row. Only
    the chosen targets are boosted. Consumption scales by economies of scale:
    N chosen targets cost `1 + consumptionPerExtraTarget × (N - 1)` times the base (`targetConfig` on the job def), so every extra target is cheaper
    than a second engineer. The multiplier scales the base upkeep (coal and
    steam parts) only. **Powered jobs consume more as they produce more.**
    The engineer's
    `consumptiveBoost.byTech` (same shape as `boosts.byTech`) gives, per
    tech and target job, the per-engineer additive consumption rate, kept
    apart from the output rate so a target produces slightly more than it consumes extra: each target's output boost is a little above its consumption boost. Rates add per engineer. Only configurable boosters have a `consumptiveBoost`; the
    smiths and other tool boosts raise output alone. The powered job's affordability check, rates and
    resource breakdowns use the scaled consumption, so a job that cannot pay
    the scaled inputs stalls. The choices are a
    persistent preference (`prestige.boostPreferences`: job, then target
    tech, then on or off), saved with the prestige ledger and carried across
    every time travel. In the first loop, before any time travel, every
    researched target is on, including ones researched later, until the player
    unchecks it. The first time a target is researched, its default (on in
    the first loop, off afterwards) is recorded as its preference; in later
    loops the recorded choice applies as each target is researched, and a
    target never seen before stays off until ticked. A staffed engineer with no target on does
    nothing: it consumes nothing, boosts nothing, and raises the idle-booster
    job warning.
- **Explorers** need no tool forge: a slot from the Explorer's Guild is enough.
- **Dramaturges** lift artists and sculptors with Dramatic Works.
- **Explorers** also produce a trickle of research (the astronomer's rate), their survey notes, and are not in the research pool. With Professional Explorers they produce a multiple of their base geo-knowledge and consume paper per worker; with no paper in stock they
  stall like any consuming job.
