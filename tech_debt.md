# Tech Debt

Known issues and planned work that is deliberately not done yet.

## Saves need a browser with the Compression Streams API

**Status:** Open, accepted for now.

**Where:** `src/systems/compression.ts`, called from `src/systems/saveSystem.ts`.

**The problem.** Saves are gzipped with the browser's Compression Streams API.
Safari only shipped `CompressionStream` in 17.4, so an older Safari cannot
save or load at all. The game reports this with a "no-compression" message
rather than failing quietly, and it keeps playing; the player just cannot
persist their progress.

**The fix.** Fall back to storing the plain JSON when the browser has no
Compression Streams API. The save format does not change: the `BG1:` prefix
names the encoding, so a second prefix could mark an uncompressed save. The
cost is a larger localStorage footprint, which is the reason compression was
chosen in the first place.

**Why it is not done now.** The game targets Chrome, Edge and Firefox. The
message tells anyone on an old Safari exactly what is wrong, and the export
and import buttons still work in a browser that has the API.

**Related.** If the state ever grows past the localStorage quota, the storage
backend should move to IndexedDB, which is asynchronous and has far more room.
The save format does not need to change for that: only the transport does.

## Long tick runs block the main thread

**Status:** Open, accepted for now.

**Where:** `GameEngine.runTicks`, called by the catch-up in `fire` and by
`jumpAhead`.

**The problem.** A catch-up (up to `CATCHUP_MAX_MS`) or a boost jump
(`BOOST_JUMPS`) runs all its ticks in one synchronous block, and the cost of a
tick grows with game progress, so the longest jump can stall the UI in a late
world.

**The fix.** Profile the per-tick path (`node --cpu-prof`) first: resource
generation, the granter and tool boost lookups and `getMaxStorage` are the
likely hot spots. If that is not enough, run the ticks in chunks or in a Web
Worker.

**Why it is not done now.** No stall has been measured in play.
