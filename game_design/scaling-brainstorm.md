# Scaling brainstorm: influence gates, oil, storage sinks

Status: ideas only, nothing here is decided or built. The built scaling rules
are in `monuments.md` and `rebirth.md`.

## The open problem

**A WI wipe (a challenge that clears the history ring) doesn't slow the tech
climb.** A wiped loop can't afford later monument copies, but nothing on the
tech tree reads villages, monuments or influence. Villages gate FP, species,
trade partners and skills, and skills survive a wipe. A wiped player still
researches at full speed. The challenge gates in `challenges.md` are the
answer; the core climb stays ungated.

## Challenge gates

Village and monument tech gates, and every other challenge idea, live in
`challenges.md`.

## Oil and infused oil (Brian, space-age gate)

Space doesn't need straight oil.

- **Oil (raw):** produces nothing without at least one steam engineer manning
  the pumps. Building and storage silos cost lots of concrete and steel.
  - Riff: make "man the pumps" a steam engineer wrench target (reuses
    `boostPreferences`), so pumps take an engineer off his smith boost.
- **Infused oil (manufactured):** oil only burns when infused with aether +
  influence (to stabilize).
  - Decay based on influence. Riff: key it to history, e.g.
    `decay = base / log10(WI(1))` clamped, not to the live stock, so spending
    influence on infusion doesn't raise decay, and a wiped player's oil leaks.
  - Soft-exponential infusion cost. Riff: scale with how full infused-oil
    storage is (cheap to top up, expensive to stockpile). With decay, that
    sets a natural sustainable level and avoids a worsening idle plateau.
  - Aether comes from the shared world pool, so infusion competes with the
    shamans' district boost.
- More riffs:
  - Stabilize with aetheric influence (aether decay → aetheric influence, not
    built yet). The Monument of the Arcane's WI then makes oil leak less.
  - Infuse only on aether pulses; buffer tanks become worth building.
  - Launch as a 1%-step monument-style project eating infused oil per step;
    decay means building toward a launch window, not stockpiling.
  - Lore: raw oil is inert here like the failed electricity demos; the avatar
    learns aether "wakes" it. Another failure beat before success.

## Storage as a repeatable sink (Brian)

Wanted: novel sinks, above all for research, with growth rates as interesting
as academia and linked labs (`maxBuildingsFromBuilding`). No new storage job
for now: it changes the population economy and needs a rebalance. Every number
in this section is a placeholder.

- **Storage solutions (Brian):** a shed-adjacent build costing a fixed share of
  the clay that can be stored at the current shed count. Each one adds 5% to
  shed storage.
  - Loophole: one bought at few sheds is cheap, and later sheds boost it for
    free. A limit of one per shed mostly closes this.
- **Archive, the research twin:** the same rule paid in research, raising what
  libraries hold.
- **Clay upkeep (Brian):** a per-shed setting that consumes clay/s and adds the
  same boost. Catch: a clay shortage drops the cap, which strands stock and
  gives the job pools a moving demand to chase.

### Growth curves

Each buy costs `price x (cap before it / starting cap)`, where `price` is a
share of the starting cap. "Spend" counts in first-purchase prices, so at
steady income it is proportional to time. Cells are about the cap multiplier (buys).

| Rule | Spend 10 | Spend 100 | Spend 1000 | Cap grows like |
|------|----------|-----------|------------|----------------|
| +5% flat | x1.4 (8) | x3.3 (47) | x10 (181) | time^(1/2) |
| +5% compounding | x1.5 (8) | x6 (37) | x51 (81) | time |
| +5% flat, cost follows cap² | x1.4 (7) | x2.5 (30) | x5.3 (87) | time^(1/3) |

- Flat: buys grow roughly with the square root of time, but only after many
  buys. Below about 20 it feels close to linear.
- Compounding: buys grow with the log of time, but the **cap grows faster**
  than with flat, because cap gained is proportional to total spent.
- To slow the cap harder, raise the cost's power of the cap instead.
- A cost that ignores the sink's own bonus (sheds or libraries only) stays flat
  at a given building count, so buys grow linearly with time.

### To play with

- Does the 5% apply to shed storage or the whole cap, and does it add to or
  multiply the ceramist boost?
- Limit the archive by library or academia count, like labs?
- Which power of the cap, and which share as the price? The share stays at or
  below 100% so a buy is always affordable.
