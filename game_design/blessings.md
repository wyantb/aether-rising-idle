# Channelling Blessings

The people invest prayer and influence into miscellaneous objects, making
**Blessings** the avatar spends at time travel on equipment for the next
loop. It is a *project*: a build in the City Center, worked by staffed
acolytes, with continuous progress. Constants live in
`src/data/blessings.ts`; the read-only rules in `src/systems/blessings.ts`;
the writes in `GameEngine.processBlessing`.

Blessings are spent on equipment on the time travel screen, including the
one-time story Blessing that introduces it (see "Equipment" in `rebirth.md`).

## Unlocking

- **The tech.** `rites_of_blessing` (Belle Époque) costs research, needs only the
  `faith_production_knowledge` skill (no tech prerequisite), and unlocks the Sanctum and the
  project.
- **Levels.** The tech is `infinite`: it can be bought again, and each level
  allows one more Sanctum. Each level's research cost is the previous level's times the tech's `scaleFactor`, so more acolytes need more research cap, which gives
  the research cap Faith buys a use. See "Tech levels" in `technology.md`.

## The acolyte

- **Sanctum.** Cheap, adds housing and one acolyte slot. A Mystic Circle building. The
  limit is the tech's level (`maxBuildingsFromTechLevel`, never below `maxBuildings`).
- **Acolyte job.** No production or consumption. Its stats are regular ones
  (intelligence primary, dexterity secondary), which rank species for the job
  slot (the job order decides who gets the better species first, as for
  shamans and diviners) and scale the build rate. **Faith Efficiency**
  (`faithEfficiency`, see "Species" below) scales the build rate as a secondary
  mechanic, the way aether sensitivity does for a shaman.

## The project

- **Rate.** Each second the project advances, as a fraction of one Blessing, by the
  sum over staffed acolytes of `BLESSING_PROGRESS_PER_SECOND` scaled by the job's stat factor and by the worker's faith efficiency ÷ 100, so a higher faith efficiency channels faster.
- **Bill.** Influence only. A Blessing costs `BLESSING_BASE_INFLUENCE_COST` times `BLESSING_COST_MULTIPLIER` per Blessing completed this loop.
- **Drawing.** Progress is not stepped: every tick bills that tick's progress
  (its share of the Blessing's cost) from the **single largest** of cultural,
  production, scientific and aetheric influence (live stocks; the first listed wins a
  tie). If that stock cannot cover the tick's bill the tick makes no progress;
  the stocks are never pooled. World Influence is never drawn.
- **Toggle.** Like a monument's: on to build, off to pause. Progress is kept
  while paused. It turns itself off when the target is reached. It can only be
  turned on once the tech is researched. The status is Paused, No acolyte at
  work, Waiting for influence, or Channelling.
- **Target.** The project has a target, the Blessing count this loop it runs up to
  (`BlessingProgress.target`). Turning the toggle on with no target, or one
  at or below the Blessings finished, sets it to `completed + 1`. A target set in
  advance keeps the toggle on from one Blessing to the next until the count is reached,
  then the target clears and the toggle goes off. A target at or below the
  Blessings finished clears. There is no maximum (influence is not capped); an
  unaffordable tick just waits. Pausing keeps the target. It is per world and
  resets at time travel. The City Center shows a text box with a dropdown
  beside the finished count (empty reads "next"); the dropdown lists the next few counts and typing any whole number also works.
- **Idle warning.** With at least one staffed acolyte and the project toggled
  off (including after a Blessing finishes and turns it off), the `idle_acolyte`
  job warning is active (see "Job warnings" in `jobs.md`). It shows on the
  acolyte's job row and the Jobs tab like any job warning, and also as a
  warning icon on the City Center tab, on its Projects tab and on the
  project's heading. An unstaffed Sanctum never warns; a project that is on but
  waiting for influence does not warn.
- **Unstaffed warning.** With the toggle on (a paused project with a target does not warn) and no one working
  the acolyte job (`BLESSING_PROJECT.jobId`), the `unstaffed_project` job
  warning is active (see "Job warnings" in `jobs.md`). It shows on the
  acolyte job's row and in the same City Center places as the idle warning.
- **Per-world.** Blessings completed and progress live on `WorldState.blessings`
  and reset at time travel.
- **Rates.** The draw is a purchase, like a monument step: it does not appear in
  the resource rates.

## Blessings at time travel

Each one the loop completed is one **Blessing** at time travel,
added to pending time travel's `blessings` beside the one-time story
Blessing (see "Equipment" in `rebirth.md`). The player spends it on the
Loop tab's Blessed Equipment sub-tab, and time travel stays locked while
any Blessing is unspent. This is the only place finished Blessings are
spent; nothing carries into the next loop. The Diviner's Staff can be worn at most once (`maxCount`). The Staff of Bounty has no
limit, so there is always somewhere to spend a Blessing (see `rebirth.md`). Other Blessing options are planned.

## Species

`faithEfficiency` is a species stat beside `manaSensitivity`, shown the same
way (Faith Efficiency in the stat tables and Lineage). A time travel never
rolls it. Lineage offers it once the avatar knows
`faith_production_knowledge`, at the same price multiple as Aether Efficiency.

Each species' value is on its def in `src/data/species.ts`.

A save written before the stat existed loads the catalog value.

## Known interactions

- The draw competes with the village 5 threshold (the live maximum of
  cultural and scientific influence) and with the Unknown and Muse monuments'
  influence sinks.
- The acolyte competes with the shaman for the better species through the
  job priority order, and with the infusion cantor, which sits right behind it
  in the suggested order, for faith efficiency.
