# Project Conventions

The game is **Aether Rising Idle**, and the repo,
package, deploy paths and export file names are `aether-rising-idle`. Browser
storage keys, the save format id and the job pool file's format id keep the
`build-grow` spelling, so saves and exported files stay compatible. Player-facing text says "Aether" for the world's latent
magic; internal ids, save keys and file names keep the
older "mana" spelling (`mana_instinct`, `worldMana`, `src/data/mana.ts`, and so
on), so saves stay compatible. Player-facing text is "Time Travel" and "Loop"
in the same way: code keeps "rebirth".

## Game Design Docs

Core game rules live in `game_design/`. Read the matching doc before modifying
the system it describes, and keep the implementation consistent with it. If doc
and code drift, fix one of them, but do not change both in uncoordinated
commits.

| Doc (`game_design/`) | Covers |
|-----|--------|
| `buildings.md` | Catalog, costs, job slots, building queue |
| `city-center.md` | Starting provisions, housing, storage |
| `jobs.md` | Jobs, order, tool boosts, pools, warnings |
| `market.md` | Merchants, orders, prices, settlement |
| `population.md` | Housing capacity, births |
| `monuments.md` | Monuments, Temple Boost, skills |
| `blessings.md` | Acolytes, Channelling Blessings |
| `rocket.md` | The rocket project and launch |
| `rebirth.md` | Time Travel, Faith Power, World Influence |
| `mana.md` | Aether, shamans and the other pullers |
| `resources.md` | Resources, caps, influence |
| `technology.md` | Research, eras, queue, skill gates |
| `offline-boost.md` | Banked offline time |
| `goals.md` | First-loop tutorial goals |
| `challenges.md` | Challenges, built and planned |

The docs describe mechanics and formulas and name the def, prop or constant
that holds a value (`COST_SCALE_FACTOR`, `MONUMENT_STEPS`); they do not
restate exact costs, rates, thresholds, multipliers or counts, which live in
`src/data` and the engine and are tuned often.

## Suggested job order

Every new job needs a decided place in the suggested order,
`DEFAULT_JOB_ORDER` in `src/data/jobs.ts`. Choose it when adding the job, next
to the jobs of similar priority, and say where it went.

## UX Design Docs

UI specs live in `ux_design/`, under the same drift rule as the game docs:

- `general-ui.md`: layout, palette, tabs, buttons, tooltips, dialogs, job
  table and order, Solid reactivity reminders. Keep new UI consistent with it.
- `particles.md`: read before adding any `@tsparticles` effect.

## Development Workflow

Use sed, not str_replace, on this platform. str_replace often fails due to missing params.

### Working Style and Scope Discipline
- **Do only what was asked.** If the user requests a UI tweak, fix a bug, or add a
  specific feature, scope the change to exactly that. Do not add extra features,
  refactor unrelated code, or chase "nice to have" improvements in the same commit.
- **80/20 rule:** implement the obvious, direct solution to the stated problem.
  If you see an opportunity for a larger redesign, a speculative feature, or a
  refactoring that goes beyond the request, **mention it after pushing** as an
  optional next step — do not bake it into the PR.
- **Do not break existing working behavior to enable future plans.** If the current
  code handles a case correctly (even awkwardly), leave it alone unless the user's
  request directly touches that area.
- **Check what the engine already guarantees before adding state.** The species work
  needed to know how many people of a species the world held, and the roster now
  says so. Two real bugs surfaced from that: the pool of free workers was blind to
  species, so assigning an elf invented one. Reach for the engine's own invariant
  (`getWorking()`) rather than letting the caller invent a number.
- **Do not debate yourself on core game logic interpretation.** If you notice an
  ambiguity in the given spec, stop and ask the prompter for more examples to resolve
  the ambiguity. If you've looped with yourself 5 or 6 times on how a topic works,
  that's an additional sign to stop and ask the prompter.
- **Keep src/data files readable** Use tests and the type system to enforce invariants
  and cross-reference validity (e.g. jobs requiring a building to exist); e.g. a
  byTech entry that looks like `{ bronze_hoe: ['farmer'] }` maximizes human readability

### Credits
- **Keep About & Credits in step.** Whenever a dependency (runtime, or a notable
  dev tool), a vendored asset or an icon set is added, update the credits data in
  `src/data/credits.ts` in the same change: the library list, the inspirations,
  and `ICON_AUTHORS` for a new icon author. Resource icons are the `icon` prop of
  each `RESOURCES` entry (SVGs in `src/assets/icons/`); the interface icons are
  `UI_ICONS` in `src/data/icons.ts`; the displayed author list derives from the
  icons in use plus `RETIRED_ICON_AUTHORS`.
- **License texts ship as `licenses.html`**, written by `scripts/licensesPage.mjs`
  at build time from the bundled packages. The build fails on a package with no
  license file until its text is added to `MISSING_TEXTS`; a vendored asset that
  needs its license shipped goes in `ASSETS`.

### Icons
- **Icons are game-icons.net icons from `vendor/game-icons.net.svg/`.** Pick one
  from the vendored set (try candidates in the browser pane) and draw it with
  `GameIcon` (it takes `currentColor`). There is no hand-drawn SVG markup.
  Plain text glyphs that are punctuation rather than pictures (`×`, `✕`, `▾`,
  `‹ ›`, `•`) are fine, and so are plain Unicode emoji (e.g. ☺): they carry no
  license burden and browsers render them natively. Use emoji rarely, since
  each browser draws them its own way; the vendored icons are the default. CSS
  hatch patterns are not icons.
- **Lineage is tracked with `git mv`.** A new icon is `git mv`'d from its place
  in `vendor/` to `src/assets/icons/<author>/<name>.svg`, never copied, and the
  file stays byte-for-byte untouched.
- **Replacing an icon:** `git mv` the new one into place; if the old one is now
  used nowhere (`ALL_ICON_IDS`), `git mv` it back to its original path in
  `vendor/`. An icon still used elsewhere stays.
- **Credits follow:** a new author gets an `ICON_AUTHORS` entry
  (`src/data/credits.ts`). Never remove an author's link: when the last icon of
  an author is moved back to `vendor/`, add its folder to `RETIRED_ICON_AUTHORS`.

### Wording
- Do not use "dear", "dearer" or "dearest" for cost or scarcity, in code, comments,
  player copy or docs. Write "expensive", "most expensive", "hardest to produce" or
  "hardest to find" instead.

### Multi-step Projects

If you generate a task list/md file, and you've worked out inconsistencies with the user,
you can keep pushing as you go after each step/task is completed, until the plan is
finished. Stop for ambiguity that must be resolved, not permission to push.

### Commands and Pre-Push Check (required)

| Command | Purpose |
| --- | --- |
| `npm run check` | `lint` + `typecheck` + `test` + `build`. **The full local gate — run this before pushing.** |
| `npm run lint` | ESLint: style + Solid reactivity rules. The required pre-push lint gate. |
| `npm run lint:fix` | Apply autofixable fixes (semicolons, whitespace, braces, quotes). |
| `npm run typecheck` | `tsc --noEmit`: type errors. |
| `npm run test` | `vitest run`: the engine test suite. The default config (`vite.config.ts`) excludes the pacing sim and the slow sim-style tests, so a bare `vitest run`, `test:watch` and `npm run check` never pick them up. |
| `npm run test:pacing` | On demand only: the pacing sim (`pacing.test.ts`), via its own config so the default exclude does not silence it. |
| `npm run test:slow` | On demand only: the slow sim-style tests listed in `vitest.slow.ts` (`SLOW_TESTS`: aether uptime, steam engineer breakeven and sustainability). Never part of `npm run check`, a push or any routine check; run it when touching the systems those sims model. A test that takes several seconds joins `SLOW_TESTS`. |
| `npm run sync:story-debug` | Bring every `src/utils/debugStates/*.json`, root `*.json.gz` save and `*.gz` save under `__saves__/` (any depth; story log only there) in line with the game data: re-inject `story.ts` / `skills.ts` copy by matching story-log entry ids, add beats a world has earned (discovered or friendly villages) but never logged, and fill `prestige.faithSeenOptions` for a world past its first loop with the Faith screen options its prior-loop skills and purchases offered (options only the current loop unlocked stay unseen). Idempotent; prints what it changed. Run it after any story, skill, village-story or Faith screen option edit. |

Before pushing to `main`, the working tree must pass `npm run check`. Do not
push with a failing check; fix the cause instead.

Rules of the gate:
- Lint failures are never silenced with inline disables unless the rule is
  genuinely wrong for the code, and then the disable carries a short reason.
- `npm run lint:fix` is the first response to a lint failure. Only hand-fix what
  the autofixer cannot.
- Solid reactivity rules (`solid/reactivity`, `solid/removed-api`) catch real
  Solid 2 defects. Fix the code; do not turn the rule off.
- Do not commit generated output (`dist/`, `node_modules/`).

### Development Cycle
1. **Make the change**: Edit the source files the task touches, and add or
   update engine tests alongside the behavior you changed.
2. **Run the automated checks**: `npm run check` runs lint, typecheck, tests,
   and the build in one command (the slow tests and pacing sim are on demand only). This is the fast feedback loop, and it
   catches nearly everything.
3. **Commit**: source files only, not generated files.
4. **Offer followup ideas**, after pushing, of ideas that violated 80/20 rules
   from earlier, only as final output/text offered to the human reviewer. Ask
   if manual testing of the UI should be performed at all.

### Pacing sim model

An on-demand balance check (`npm run test:pacing`). How to run, re-measure and
extend it is in the header of `src/systems/__tests__/pacingSim.ts`.

## Nonfunctional Design Principles

- **Derive, don't hardcode.** Use `Object.keys(RESOURCES)`, `CAPPED_RESOURCES`,
  `RESOURCE_DISPLAY_ORDER`, `BUILDING_TYPES`, `JOB_TYPES` and the other
  catalog-derived arrays, never inline lists like `['wood', 'stone', 'food']`.
  Zero-init a `Resource` with `EMPTY_RESOURCE_BASE`, and loop over a cost's
  entries rather than a fixed set, or some costs go silently unpaid.
- **The engine is the single source of business logic and the single writer.**
  Rules, capacities, affordability and rates (`getTickRates()`,
  `getResourceRates()`) live on `gameEngine`. `useGameState` mirrors its state
  and delegates to it; components, hooks and the store never recompute or write
  it. New data is added to the engine and mirrored out.
- **Rates are derived, never measured** from before/after snapshots (see
  `game_design/jobs.md` and `game_design/market.md`).

## Persistence / Saves

The save system is `src/systems/saveSystem.ts` and `src/hooks/useSaveSystem.ts`.

- **The save holds gameplay state only.** Values from `src/data/` are left out,
  so a balance change applies to an old save.
- **Migrations live in `saveSystem.ts`.** Add a step when the *shape* of a saved
  object changes in a way the lenient schemas cannot paper over (a renamed
  field, a restructured object). A purely additive change (a new resource or
  optional field) needs none.
- **`GAME_VERSION` is a release coordinate, not a per-change bump.** Do not bump
  it for an in-development change, even one that affects a saved world. When you
  are about to publish, **ask the user for the desired version**. A different
  major version refuses a save; a different minor version loads it with a
  warning.

**`__compat_saves__/` is read-only for scripts and agents.** It holds saves
kept exactly as a released build wrote them. No script, test or tool writes,
moves, renames, reformats or deletes anything in it, `npm run sync:story-debug`
included. Every file in it stays loadable in every later version
(`compatSaves.test.ts`); fix a failure in the game (a migration step, a lenient
schema field, a fallback in `deserializePayload`), never by touching the save.

## Releases / GitHub Pages

- **Write the changelog entry first.** A release adds a `## <version> (YYYY-MM-DD)`
  section to `CHANGELOG.md`, agreed with the user, before `npm run deploy`.
- `npm run deploy` publishes `GAME_VERSION` (`src/systems/gameVersion.ts`) to the
  `gh-pages` branch after running `npm run check`; it never touches `main`.
  Details are in the header of `scripts/deploy.mjs`.

## Testing

**Engine behavior is covered by Vitest. That is the primary strategy.**
Anything with a rule, a rate, a capacity, or a settlement order belongs in
`src/systems/__tests__/`, asserted against the engine rather than the UI.

- **Do not test math by UI clicking.** Reading a computed number off the screen
  is not a test. UI checks are optional and brief: that a tab or pane appears
  when its condition is met, and that a control is present.
- **`src/data` and the engine are the source of truth for numbers.** Costs,
  rates, thresholds, multipliers and counts change often. Tests do not
  restate them as literals; when a test needs one it reads it from the def
  (`JOBS`, `BUILDING_TYPES`, `TECHNOLOGIES`, `createInitialState()`, the
  exported constants).
- **Do not test data wiring.** A test that only enumerates what is visible in
  `src/data` or in the game UI (a tech's prereqs or period, `requiresTechs`, a
  building granting its job slot, storage appearing once a tech is researched)
  is not written when the content follows a stock scheme. Test novel
  mechanics and engine behavior: rules with a settlement order, a gate, a
  formula, an interaction between systems. Catalog-wide invariants in the
  type system or a single invariant test cover the rest.
- **Story tests assert the id of the beat that fired, never its copy.** The
  copy is placeholder text that gets rewritten freely, so a test checks
  `hasStoryEntry(STORIES.x.id)` (or an entry's `id`), not its `text`.

Writing engine tests:
- **Every test case starts with `expect.assertions(n)`**, where `n` is the
  exact number of assertions the case runs, loop iterations included. It is
  the first statement of each `it`/`test` body, `it.each` included. A case
  whose count follows a catalog needs `n` updated when the catalog changes.
- Reach a game state through the engine, not clicks: its constructor takes an
  optional `WorldState`, and `createTestWorld`
  (`src/systems/__tests__/testWorld.ts`) builds one from a few overrides.
- Tests assert against the job table's numbers, not against values copied
  from the implementation. If a job's rates change, the test should fail.
- `engine.runTicks(n)` advances the world by `n` ticks and notifies
  subscribers once. Use it instead of a loop of `update()` calls: it is the
  same simulation and it is the path the game will use to catch up on a
  backlog of ticks.
- `engine.getState()` returns a **shallow** copy. Nested objects (`resources`,
  `buildingCounts`) are shared, but assigning a top-level scalar (`gameTime`,
  `population`) is a silent no-op: set it with `createTestWorld`, or mutate the
  copy and call `engine.loadState(copy)`.
- Use `toBeCloseTo` for resource amounts. Accumulating a per-tick delta
  over many ticks drifts in floating point (3.75 arrives as
  3.750000000000006).

## Code Organization

### SolidJS / TypeScript Conventions
- `verbatimModuleSyntax` is on: type-only imports must use `import type`, otherwise they
  survive into the bundle and break at runtime (e.g. `SetStoreFunction`, `Component`).
- `moduleResolution: node16` requires relative imports to carry a `.js` extension.
- The game engine must not be mutated through a Solid store proxy: the dev build of
  Solid's store blocks direct proxy writes ("Cannot mutate a Store directly").
- When mirroring engine state into a Solid store, write nested fields one by one.
  Passing the engine's own nested object hits Solid's identity check
  (`setProperty` returns early when `state[property] === value`) and silently skips
  the reactivity update, which freezes the UI counters.
- **Solid stores track at the leaf, not the object.** Reading `state.resources`
  (the proxy object) does NOT subscribe to `state.resources.wood` changes. A hook
  memo that delegates a computation to the engine (which reads its own plain
  `this.state`, invisible to the store) must read the reactive leaves by name —
  `void state.resources[key]` for each resource, `void state.buildingCounts[id]`
  for each building, `void state.jobs[jobId].workers` for each job — to establish
  tracking. The tab-badge memos (`getBuildableBuildingCount`,
  `getUnlimitedJobWorkerCount`, `getResearchableTechCount` in `useGameState.ts`)
  are the worked example. Reading only the parent object makes the badge render
  once and then freeze.
- When we have complex UI/state changes, ask if the Solid reactivity should be tested
  **in the browser** — see `## Testing`.

### Tooltips and Settings
- `src/components/ui/Tooltip.tsx` is the only tooltip implementation (see
  `ux_design/general-ui.md`, "Tooltips").
- **Settings are one bundle.** `WorldState.settings` holds every setting. The
  engine is the single writer, the store mirrors it leaf by leaf, time travel
  and a hard reset copy it across, and `useSettings` is a thin facade over the
  engine's setters. Do not add settings as root properties of the world.

## Debug Conditional Pattern

Gate debug-only features behind `DEBUG` from `src/utils/debug.ts`
(`{DEBUG && <DebugControl />}`, `DEBUG ? [...] : undefined`). Vite tree-shakes
the dead branches, so nothing debug-only ships to production.

## Coding Conventions

ESLint enforces style; `npm run lint:fix` applies it. Use `console.info` for
intentional game-event logging.

### Comments and Docs Describe the Present
- Code comments, doc comments, tests' comments, `game_design/` and `ux_design/` docs
  describe the world **as it is** and the **design intent** behind it. They do not
  narrate change history: no "now always X", "no longer Y", "used to be Z",
  "this equation is now A, not B", "regression: it was ...". Commit messages and
  PRs carry history; there is no changelog doc.
- When behavior changes, rewrite the affected comment or doc so it reads as if the
  current design had always been the design. Delete a comment that only explains
  what was removed.
- Exceptions: a comment explaining *why* a non-obvious current choice exists (state
  the reason, not the history), save-migration code that must name the old format,
  and `tech_debt.md`.

## Player-Facing Copy

- **Claude-written copy gets a marker.** Any player-facing text Claude authors
  (skill, tech, job, faith-buy and monument descriptions, story entries, tooltips)
  carries a `// TODO BRIAN` comment directly above it, so Brian can do a copy and
  flavor pass later. Text Brian wrote verbatim is not marked. When Brian edits a
  line, he removes the marker.
- **Placeholder story text is the story id.** A story entry awaiting real copy
  uses its own `id` (e.g. `'story-astronomy'`) as its `text`, never `PLACEHOLDER`, with a
  `// TODO BRIAN: placeholder story text.` comment after it on the same line, so a
  grep for TODO finds every placeholder.

## Troubleshooting

A browser error like `.../node_modules/.vite/deps/<pkg>.js doesn't provide an
export named '<name>'` is a stale optimized dependency: `npm run clean` and
restart the dev server.
