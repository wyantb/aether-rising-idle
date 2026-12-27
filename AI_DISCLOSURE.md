## AI Disclosure

Code: yes (90+%)
Story text: no
Proofreading text/grammar: yes
Building/job/resource text: yes
Game design: mostly no (see below)
Balance: some yes (20% influence? It could infer things like resource values well enough based on the invariants I described)
Graphics/sound: N/A
UI design: yes
Particles UI: yes

Editorialized, that's: I'm a professional software engineer. Objectively, LLMs are orders of magnitude faster at reading and writing code than I can ever be. With the particular models I used (on OpenHands platform I started with Kimi/Minimax/mostly Qwen, later found GLM5.2 and never looked back...until OpenHands went down for a few weeks, ok fine claude let's go), on the other hand, I have actual taste (e.g. the number of times I had to correct the code it generated where it just hardcoded a line for wood, then stone, then ... for a generic mechanism that should be a loop...oy). So game design is largely my beast; early on before the AGENTS.md was solid and tests in place, AI was continually mangling decisions I made. But I did have prompts like "Hey brainstorm some ideas that could go between the iron age and steelworking", or "What resource could be the product of plays + discourse + manuscripts". Building, resource, and job text is a hodgepodge I'd have difficulty tracing the influence of each in; describing what a "copper miner" does for a tooltip is more of a chore than an interesting design decision to me. I did have it help me with tests like "invariant: every manufacturing job should produce at least 1.5x the value, at neutral species stats, of the resources consumed by it", invariants around trade, and then it could infer decent default values for things like resources' baseFactor, baseRarity. I'm still ultimately responsible for balance and shook out ultimate confirmed values via playtesting (e.g. steam engineer production was an _intentional_ wall, and even when I told AI to make the costs steep it wasn't nearly steep enough).

I do think Evolve Idle (I consider this a fork of that), Kittens Game, and Idling to Rule the Gods are the largest influences into the game you see. These influences feel far greater to me in the result than LLM's raw/latent knowledge space/reproduction of other games embedded in the LLM's weights. So, take it or leave it as you will. It's open source, so this is given back to the community in any case.

## Example Prompts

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

