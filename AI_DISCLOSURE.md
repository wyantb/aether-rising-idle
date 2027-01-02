## AI Disclosure

* Code: yes (90+%)
* Story text: no
* Proofreading text/grammar: yes
* Building/job/resource text: yes
* Game design: mostly no (it's 95+% my beast; see below)
* Balance: some yes (20% influence? It could infer things like resource values well enough based on the invariants I described)
* Graphics/sound: N/A
* UI design: yes
* Particles UI: yes

Editorialized, that's: I'm a professional software engineer. Objectively, LLMs are orders of magnitude faster at reading and writing code than I can ever be. With the particular models I used (on OpenHands platform I started with Kimi/Minimax/mostly Qwen, later found GLM5.2 and never looked back...until OpenHands went down for a few weeks, ok fine claude let's go), on the other hand, I have actual taste (e.g. the number of times I had to correct the code it generated where it just hardcoded a line for wood, then stone, then ... for a generic mechanism that should be a loop...oy). So game design is largely my beast; early on before the AGENTS.md was solid and tests in place, AI was continually mangling decisions I made. But I did have prompts like "Hey brainstorm some ideas that could go between the iron age and steelworking", or "What resource could be the product of plays + discourse + manuscripts". Building, resource, and job text is a hodgepodge I'd have difficulty tracing the influence of each in; describing what a "copper miner" does for a tooltip is more of a chore than an interesting design decision to me. I did have it help me with tests like "invariant: every manufacturing job should produce at least 1.5x the value, at neutral species stats, of the resources consumed by it", invariants around trade, and then it could infer decent default values for things like resources' baseFactor, baseRarity. I'm still ultimately responsible for balance and shook out ultimate confirmed values via playtesting (e.g. steam engineer production was an _intentional_ wall, and even when I told AI to make the costs steep it wasn't nearly steep enough).

I do think Evolve Idle (I consider this a fork of that), Kittens Game, and Idling to Rule the Gods are the largest influences into the game you see. These influences feel far greater to me in the result than LLM's raw/latent knowledge space/reproduction of other games embedded in the LLM's weights. So, take it or leave it as you will. It's open source, so this is given back to the community in any case.

----------

## Example Prompts

### Space Project

ok, so, getting to space. dr aether knows it's a significant effort, he's gotta put a life up there. that means a big boy rocket, since he doesn't have computers/video/comms.

in our model, that's...a project? maybe a multistage project. like stage1 engine, no sense building the rest til that's done. each 1% chunk of this stage requires infused steel, steam parts (?), and some miscellaneous metals useful for a steam-aether engine (?). stage2, chassis/body, pretty much just metals here, a bit of infused steel for sensitive parts. small amount of glass maybe. stage3, chassis/cockpit, similar but ehhhh also wood for seating, and food to stock? stage4, fuel tank, here's alllll the infused steel. maybe a few other metals for valves knobs whatever.

any missing? landing pad stage before fuel tank? and require 5k infused oil for the actual launch.

current pragmatic balance for incomes amortized - steam parts ~2/s, infused steel maybe ~0.3/s, infused oil maybe ~0.9/s. testable against build-grow-save_2026-12-21T22-13-25-219Z.json.gz if you give it the lattice tuner. (I built up more steam works for quoting these numbers, playing it out a bit, can give you a better space-optimized production chain if it would help testing)

what's that build look like, and what do numbers look like for a 3.5 hour project+launch? (there may be too much oil production right now, if we can only burn it during engine R&D; but note we can also have that be the most expensive stage in general, engines ain't easy)

oh right, engine should also require some research. maybe others too, but lesser amounts they're just stuff. the peeps gotta learn too

...

build-grow-save_2026-12-22T00-25-01-926Z.json.gz has a better baseline for the space project to build from. research is 1k/s even here, cap's kinda irrelevant.

agreed, fusion age gets a tech that unlocks the project. 55k research cost for now. requires drill for oil, secure energy storage, and steel infuser researched

...

"unlock in order"? if I hit 'go' I should be able to see the project complete overnight, conceptually unlocking the launch for when I checkin in the morning

...

etc

### QoL Job Pool Buildout

let's add a QoL FP buy for a kinda of "virtual job". this job can be allocated up to a number of jobs equal to the buildings that underlie the virtual job.

e.g. the "QoL: Raw Resource Job Pool" job pool, a 20FP buy, would add a kind of virtual job as a catchall job allocater. if I add a population to this job, it is _indirectly_ adding that pop to raw resource production. (here 'raw' excludes oil, food via `managedViaPool:false` tagged on each; no job pool will ever manage merchant either)

e.g. if I have this QoL purchase, at the start of a loop, and via the wrench the raw resource job pool has been enabled, and I have 5 pops, I could allocate:
1 to farming
4 to the raw job pool

these _indirectly_ would go to various raw material jobs under the hood. e.g. with a initial ratio for the FP buy:
Wood: 10 (plain number input?)
Stone: 10

the system would auto-allocate jobs using a rough heuristic to send pops to the jobs, to something like 2 lumberjacks, 2 quarriers.
when the virtual job is available, that Job row is present on any dedicated resource tabs (once!) that have production of a raw resource.

job priorities within the virtual job:
first, prefer making every resource have a non-negative income
then, excess workers go to resources with a ratio in the gear dialog
e.g. if I have ratios for wood 10 stone 10 copper 1 tin 1 and enough workers allocated to the virtual job -- every resource (e.g. sand lime etc etc) income rate should be positive. (assuming enough buildings of each type of course - the virtual job allocator can't exceed job's maximum amounts granted via buildings etc). once everything's positive, excess workers are distributed to the ratio'd resources. in the above we'd tend to put more workers on wood and stone to copper/tin, but if we have enough workers we just might end up putting some extra to copper and/or tin as well.

we don't need to allocate virtual jobs to the real underlying jobs every tick. every 5s worth of ticks could do fine, and/or when workers are allocated to/from the virtual job, and/or when buildings that support a matching resource job are built.
when an enabled virtual job is managing a resource, the individual job's << < > >> buttons are all disabled; the job then must be managed through the worker pool virtual job

any qs before start?

### Challenge Requirements

ok, let's update challenges a bit. each challenge has kinda sorta eligibility requirements; e.g. the research surge challenge would have unlockRequirements: `[{ challenge: 'basic_restart_challenge', challengeCount: 1 }]` i.e. it doesn't show up until after the first brc has been completed

### Research Job Pool Buildout

that said let's add another job pool - one for research. this excludes the aetherized jobs shaman/diviner/crystallizer. 20 FP buy unlocked by the raw pool, same as the others.

librarian gets bundled into this role. astronomer...excluded? because their research effect is tiny. (give a similar tiny effect to explorers, modelling their discoveries and getting them included into research tab? not the job pool tho)

philosopher is maybe the only one that gets a default ratio, say of 50.

I expect the rules for the research job pool are a little wonkier than the others - like here we could have both an "enabled" toggle in the dialog along with "Boost research cap when required" (?). or just take a look at the pacing sim rules around librarian - a similar thing here is relevant.

my usual priorities for the research jobs are something like:
max out on philosophers, they produce discourse research cap and research - a great generalist
then researcher/research assistant/librarian/chief to optimize research/s
sub some librarians for some of the above research/s optimization only if we'd be at research cap without them and adding them would get us to the research cap of another tech
all while never allocating researchers that would put discourse/s into the negatives

it's the researcher/assistant/etc balancing that's the real QoL, few if any players would bother doing that juggle. though it does make the prioritization rules of this more specialized than the other three pools, it still adds value.

make a fork of build-grow-save_jobpool-playtest_2026-12-28T00-08-21-200Z.json.gz that has the research job pool, too

...

is there a trick we could take from dynamic or linear programming? if we're simulating allocating different job combinations, that's excessive; a good approximation of the best research/s (given fun rules like the librarian 5% boost) is plenty enough

### Text Edit Q&A

outside of story, how does all text hang together? like earlier we did analysis of voice, descriptive text vs flavor tech, etc within categories of data like jobs vs resources vs ...

same thing here

### Changelog/Release

separately generate a changelog proposal for me, I'll review diff on disk. we're prepping a minor version 0.4.x, the one FP buy isn't worth a major upgrade that's not meaningful content yet

(I then edited...90+% of the lines it made? So wordy. But it beats me having to look through the git diff and/or remember what I'm doing as I go along)
