import type { Component } from 'solid-js';

/**
 * The dialog's FAQ tab: free-form strategy notes. An introduction is always
 * shown; below it, each question is a collapsible `<details>` entry that starts
 * closed, with the question as its `<summary>` and its answer in `<p>`s and `<ul>`s.
 */
const FaqView: Component = () => (
  <div class="faq-view">
    <h3>FAQ</h3>
    <p>Spoilers abound in here. You&apos;ve been warned :). Early loop 1-6 game balance closely skews to the FP buys I made in the 'designed' sequence, but you do you. Looping extra times for more stats/FP buys can be useful, but is not assumed for the timings I quote in that section.</p>
    <p>Hint: clicking or tapping on a resource in the side panel (desktop) or heatmap (mobile) brings up a dedicated tab focused on consumption/production of that resource, both in terms of jobs and buildings, and sometimes more. I've found it very convenient.</p>
    <details class="faq-entry">
      <summary>What is the 'designed' sequence of early loops 1-6 and matching FP buys?</summary>
      <div class="faq-answer">
        <p>First loop: first buy a hut, lumberjack post/quarry, and farm. Huts increase your population cap; it&apos;ll take some time for new population to be born, but ultimately they&apos;ll greatly increase your productive capacity and every life contributes a bit of research as a result of day-to-day discoveries. Research like hierarchy is your early research/s boost; the paper making -&gt; library line gets you increased research cap for more expensive technologies. Keep everything in decent balance and you&apos;ll proceed through to the iron age. Once you&apos;ve researched bronze machete, it&apos;s worth staffing an explorer up until you discover Riverrun. Beyond that isn&apos;t necessary (unless you&apos;re ITRTG&apos;s Arty, who&apos;s playstyle isn&apos;t (yet!) supported). They&apos;ll want a bit of play production to make them friendly (play auto-produces cultural influence). In my playtesting I can get the iron techs, village1 friendly, and start building the first monument at around the 1 hour mark. With first monument completed at around the 1h 30min mark. As soon as that&apos;s complete, you can time travel (from the dedicated tab); you&apos;ll want to do so ASAP.</p>
        <p>First loop FP buys: I recommend "Foundation - Steel" (unlocks new content, acting as a intro guide to a common unlock mechanic) and "Foundation - Productivity" (10% production boost for many resources). Life 2 is balanced around this assumption; though there&apos;s nothing stopping you from time traveling extra to accumulate additional FP/power even at this point, my balancing doesn&apos;t require it. I kept climbing higher.</p>
        <p>Second loop: do accept the default allocation of 4 humans, 1 elf. The elf, whose DNA you collected in Life 1, has far better stats than your humans, and you&apos;ll have a chance to get more every time a new birth is rolled. In this life, job order on that tab becomes relevant - the job on the top of the job order list will take species that perform best at the job; then the job below it picks the best species; on and on until all jobs have a species allocation. In my playtesting for example, in this life I put ceramist first (I always needed more clay) and paper maker second, so that elves would staff these jobs before anything else and boost those jobs&apos; productions compared to human staffers.</p>
        <p>That serves as an introduction to the species mechanic; we&apos;ll have plenty more species to work with later, meaningfully specializing in different roles. Otherwise, in the second loop: keep building, keep staffing jobs, and keep researching. Villages 1-3 are all within reach of exploration + making friendly this birth; village 1 via explorer and 2/3 potentially via astronomer. Village 2 will enable trading coffee - buying some of this will help you staff salon hosts, producing enough discourse to power a few extra Victorian-era researchers. This is worth it - you&apos;ll want to build monument 2 to help you make village3 friendly, and monument 2 requires a significant amount of research. Once monuments 1 and 2 are built, and villages 1-3 are friendly, you&apos;ve got a new mechanic/FP buy available - early uses of world aether. I completed loop2 around the 1h 50min mark.</p>
        <p>Second loop FP buys: I recommend "Foundation - Shamanist Aether Rituals" (this will improve your ability to make monuments) and "Foundation - Craftsmanship" (I think this has better ROI than early storage; your mileage may vary).</p>
        <p>Third loop: always keep a shaman staffed, they&apos;re cheap and powerful, and you have no other early use of aether anyway. Climb away! I recommend climbing to a friendly village 4 this loop - the gnomes there will unlock more knowledge of faith/influence to Dr Aether. And building one of each monument. You will likely hit steam this loop - no need to pursue! It&apos;s crazy expensive to maintain the infra and coal etc. We need moar powa... I completed loop3 around the 2h 10min mark.</p>
        <p>Third loop FP buys: I recommend "Foundation - Research Cap"</p>
        <p>Fourth loop: this is the first loop you&apos;ll be granted a Blessed item - a diviner&apos;s staff. (Assuming you reached the gnome village last loop). Village 5 discovery will require that you made use of a fair amount of diviner-boosted exploration time (it&apos;s the steepest maps cost yet to find them anyway, you will want them boosting your explorers). It&apos;s also the first loop you have three loop layers of influence, powering up each of your monuments and therefore influence production. Power your diviner, get village 5 discovered and friendly, all while pursuing additional temples. Get an acolyte running ASAP; for best results you want 3 Blessings for buys this loop. This is the first loop I built more than one of any monument, as my loops were getting longer to reach the new heights. Should be doable in...3h? (My test loop was slow because I left the game sitting at misc points without pursuing any coherent goal)</p>
        <p>Fourth loop FP buys: I recommend "Foundation - Storage" and "Forge Devotion(1)". Then the diviner&apos;s staff and aether crystallizer. Loop 5 was my final designed setup loop before we gun for space in loop 6.</p>
        {/* TODO BRIAN */}
        <p>Fifth loop: climb high, build strong! In the timing you&apos;ll hit here, 2 of each monument will serve you well for the FP boosts at each one built. And get crystallizers up and running as quick as you can, except when working towards infused oil. Only run the steam/infuser pair for the minimum amount of time to make village6 friendly; I wasn&apos;t aiming for more than that. In general with each new earlygame loop the space of good options to FP-buy/work to expands - it would definitely be plausible, for example, to setup an overnight loop to get 4 Blessings and therefore additional aether to work worth with for next loop. In any case - with village 6 friendly, 6 monuments worth of FP gains, a healthy world influence, at least 3 Blessings, and a decent bank of aether crystals to diffuse in the next loop, you&apos;re ready to tackle the quest for space. I completed loop5 around the 3h 45min mark; taking more time to build more crystallized aether will make the next loop more efficient is worth it.</p>
        <p>Fifth loop FP buys: I recommend "Foundation - Infusion Cantors", "Scientific Devotion(1)", and "Single Yield - Coal" 1-3. Then the diviner&apos;s staff and two aether siphons. Convert max crystallized aether to diffused aether for this birth - at least 25 or so (that&apos;s 276 Aether Crystals).</p>
        {/* TODO BRIAN */}
        <p>Sixth loop: to space we go! This is a big balancing act - doing the usual buildup of 2/2/x monuments and finishing out the research tree is expected. Then, assuming you reached village6 before, aether is the big limiter for building the multipart rocket; you need Divined Maps from a diviner&apos;s guidance to raise derricks, and a steam engineer staffed to source oil; you need steel and oil both getting infused at max possible rates (hence the diffused aether and aether siphon); you&apos;ve got a lot of rocket parts to build. I ran the rocket build and some extra temple builds (for the FP) overnight; 10h 47min or so loop timing.</p>
        <p>Sixth loop FP buys: it&apos;s up to you, now! I went with production influence (later QoL buys), and started a BRC (Basic Restart Challenge) - just remember your ABCs at this point - Always Be Challenging. (At least, in spirit; the demo doesn&apos;t have enough challenges to meaningfully support this beyond a few days, yet. Call that a TODO)</p>
      </div>
    </details>
    <details class="faq-entry">
      <summary>Too many spoilers! Just give me designed loop goals and time travel buys for loops 1-6</summary>
      <div class="faq-answer">
        <p>First up: all the "Foundation" FP buys are absolutely high ROI, designed to get you feeling powerful quickly. Get &apos;em.</p>
        <p>Otherwise... Yeah, relatable. I do recommend paying attention to story hints, though, even if you&apos;re not particularly into the story; some mechanics benefit from preparation in loop N-2, to perform a prep task in N-1, to achieve a final goal in loop N. The hints describe these goals in addition to the designed sequence above. Without further interruption...</p>
        <p>Loop 1:</p>
        <ul>
          <li>Achieve: Village 1 friendly, first monument built (1/0/0). ~1h 30min.</li>
          <li>Buy: "Foundation - Steel" and "Foundation - Productivity".</li>
        </ul>
        <p>Loop 2:</p>
        <ul>
          <li>Achieve: Village 1-3 friendly, first and second monument built (1/1/0). ~1h 50min.</li>
          <li>Buy: "Foundation - Shamanist Aether Rituals" and "Foundation - Craftsmanship".</li>
        </ul>
        <p>Loop 3:</p>
        <ul>
          <li>Achieve: Village 1-4 friendly, first through third monuments built (1/1/1). ~2h 10min.</li>
          <li>Buy: "Foundation - Research Cap"</li>
        </ul>
        <p>Loop 4:</p>
        <ul>
          <li>Achieve: Village 1-5 friendly, 6 optional. 4 monuments built in total (2/1/1 or 1/2/1). 3 Blessings prepared through projects. ~3h.</li>
          <li>Buy: "Foundation - Storage" and "Forge Devotion(1)". Equipment: Diviner&apos;s staff and more importantly Aether Crystallizer.</li>
        </ul>
        <p>Loop 5:</p>
        <ul>
          <li>Achieve: Village 1-6 friendly. 6 monuments built in total (2/2/2). 3 Blessings. &gt;= 276 aether crystals made. ~3h 45min.</li>
          <li>Buy: "Foundation - Infusion Cantors", "Scientific Devotion(1)", and "Single Yield - Coal" 1-3. Equipment: Diviner&apos;s staff and two Aether Siphons. Aether Crystal: convert all to diffused aether.</li>
        </ul>
        <p>Loop 6:</p>
        <ul>
          <li>Achieve: the BIG project. Could be done overnight nicely. Doable in 6h for sure, but your timing will vary based on the quality of your prep.</li>
          <li>Buy: I went for "Production Influence" but there are a lot of good choices at this point, including the QoL series.</li>
        </ul>
      </div>
    </details>
    <details class="faq-entry">
      <summary>What species should I allocate for new loops?</summary>
      <div class="faq-answer">
        <p>Early on, take as much non-human species as you can, while always keeping at least 1 human in all loops.</p>
        <p>Elves and Gnomes both have some valuable, initially hidden stats, that make them strong (when not literally required) at Aether (Shaman, Diviner, Infusers, ...) and Influence (Acolytes, ...) jobs respectively.</p>
        <p>I cap at 1 human, 2 elves, 2 gnomes for a while - humans are still worth boosting, stats wise, since some Challenges will require an entirely human species allocation later.</p>
      </div>
    </details>
    <details class="faq-entry">
      <summary>What&apos;s the deal with steam technology?</summary>
      <div class="faq-answer">
        <p>Steam is intentionally designed as powerful, AND far too expensive to make use of when it&apos;s first researched. Hence the story beat. This represents that Dr Aether has the _knowledge_ to make it work, but between aether interfering with materials (requiring more maintenance) and it being mildly impractical technology period (only used because of the electric discovery/emergency)...it stays impractical to use at that time. With a few boosts to productivity, species stats, temple boosts and other FP buys - by the time loop 6 rolls out, it&apos;s just barely viable to run a single engineer powering a single function to achieve the first big 'quest'.</p>
      </div>
    </details>
    <details class="faq-entry">
      <summary>What&apos;s the deal with aether?</summary>
      <div class="faq-answer">
        <p>Aether is, in my head, mana, just with a more greek/scientific flair - hence the story beats.</p>
        <p>More importantly, aether, somewhat like steam parts, is a _sparse_ resource. In any loop - apart from the first, where you only have shamans to make use of aether - it is designed to force a heavy tradeoff between jobs that make use of it.</p>
        <p>So for example in any loop where you&apos;re making use of the crystallizers to prep for a future heavy-aether-using loop, I would _only_ employ crystallizers for the bulk of time as your aether consumers. When building towards the initial capstone multistage project, you want to have spent all your crystallized aether and have a few aether siphons on hand.</p>
        <p>All of this takes time, intentionally so - aether and influence gates are designed to be soft gates on progress, unlike material production which Dr Aether has down strongly, having come from a materially productive world.</p>
        <p>Doing your homework leading up to achieving a big goal, in this way (crystallizers and acolytes acting as prep for future loop) is a core design element.</p>
      </div>
    </details>
    <details class="faq-entry">
      <summary>What&apos;s the deal with the market?</summary>
      <div class="faq-answer">
        <p>Yes, it is currently underpowered. Yes, it teaches a mechanic (resources accessible only via trade) that does not payoff later. Call both of those parts a work in progress. I like the core conceit of not needing to tax your people for money - it&apos;s a medium of exchange, not tax, your people worship you - but those two details are currently a weakness of the system.</p>
      </div>
    </details>
    <details class="faq-entry">
      <summary>Does population management get easier?</summary>
      <div class="faq-answer">
        <p>Easily, yes. Primarily via three interlocking upgrades, I think:</p>
        <ul>
          <li>Every loop you get more powerful species stats - at minimum this makes it easier to sustain every production chain because you need fractionally fewer workers to sustain the same net productivity.</li>
          <li>FP earns you a variety of QoL purchases. Once you&apos;ve got the building queue, research queue, queue all research, and the different &apos;virtual job pools&apos;, balancing different activities is easier.</li>
          <li>Various FP buys allow you to pursue multiple goals at once. For example, once you&apos;ve got "Foundation - Research Cap" and "Production Influence", it is practical to build monument 1 while still building up your research cap towards the other monuments and beyond. There are fewer tradeoffs in pursuing the core technologies and core 3 monuments, at that point.</li>
        </ul>
      </div>
    </details>
  </div>
);

export default FaqView;
