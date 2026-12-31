# First loop tutorial

One goal at a time, shown under the main header, walking the player through
the expected path of the first loop to the first time travel. The list is
`GOALS` in `src/data/goals.ts`, in order; `src/systems/goals.ts` holds the
rules.

## When it shows

Only in the first loop (`prestige.rebirthCount` is 0) and while
`settings.showFirstLoopTutorial` is on. The header's close button and
Settings → Gameplay → "Show first loop tutorial" write that one setting.
The Settings control is there only in the first loop.
Progress is recorded either way, so switching it back on resumes at the right
goal.

## Finishing goals

- A goal finishes when all of its parts hold at once, and stays finished
  (`goalsDone`, per world).
- A goal met before its turn is recorded at once and never asked for.
- The food goal asks for Food in stock, since no one is born without it. It is
  judged only on its turn, so a village with enough banked by then passes over
  it. Once finished it stays finished, however low the stock falls later; the
  Food row warns of an empty stock.
- The story goal asks for no unread story entries. It too is judged only on
  its turn, and finishes at once if nothing is unread. It stays finished when
  new entries arrive.
- A goal's `passedBy` names a later goal that finishes it too, so a world
  already beyond it is not sent back: the two steps before smithing are passed
  by the smith, the further bronze tool by the first play, and the two iron
  tool techs by the blacksmith.
- A finished monument finishes everything before time travel, since those
  steps exist to reach it. Befriending a village is the exception: time travel
  needs it too, so it is still asked for.
- A save with no `goalsDone` records what its world already meets.

## Writing goals

Goals are shown strictly in order, so an optional one holds up every goal
after it. Trade is optional and has no goal.

A part is a building count, staffed workers, a researched tech (or any one of
several), a village's
status, a finished monument, food in stock, a read story, or time travel. The header puts the
part's kind before its count (`KIND_LABELS` in `GoalsBar.tsx`), once for each
run of parts of one kind; a read story and time travel have no count. A staffed job
implies its building, so most goals past the opening name only jobs, which
keeps them short enough for a phone. The header has a fixed height, so check
a long goal at phone width.

A goal with `help` has a Help button. Its `buildings` and `techs` make the
dialog list every research step on the way, read from the tech tree, and each
job part adds a "build this, then assign that" line.
