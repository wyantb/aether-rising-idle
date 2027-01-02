import { For, Show, createSignal } from 'solid-js';
import type { Component } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { getGameState } from '../../hooks/useGameState.js';
import { JOB_STATS, getJobCategoryPills, jobProducesResource, JOBS } from '../../data/jobs.js';
import type { JobCategoryPill } from '../../data/jobs.js';
import { RESOURCES, RESOURCE_DISPLAY_ORDER } from '../../data/resources.js';
import type { ResourceEntry } from '../../data/resources.js';
import type { ResourceEnum } from '../../data/resources.js';
import { getFocusedResource } from '../../hooks/useResourceFocus.js';
import { SPECIES } from '../../data/species.js';
import type { JobStats } from '../../systems/stats.js';
import { getWeightedStatFactor, getAverageStats, PRIMARY_WEIGHT, SECONDARY_WEIGHT } from '../../systems/stats.js';
import { NEUTRAL_STAT, STAT_LABELS } from '../../data/species.js';
import type { StatName } from '../../data/species.js';
import type GameEngine from '../../systems/gameEngine.js';
import type { Job } from '../../types/worldState.js';
import { TICKS_PER_SECOND } from '../../systems/ticks.js';
import { WarningIcon, WrenchIcon } from '../ui/icons.js';
import { LOW_MANA_SENSITIVITY_THRESHOLD } from '../../data/jobWarnings.js';
import Tooltip from '../ui/Tooltip.js';
import { formatRatePercent } from '../../utils/formatNumber.js';
import AetherParticles from './AetherParticles.js';
import DivineParticles from './DivineParticles.js';
import SteamParticles from './SteamParticles.js';
import JobConfigDialog from './JobConfigDialog.js';
import ShamanConfigDialog from './ShamanConfigDialog.js';
import TempleBoostButton from './TempleBoostButton.js';
import QueueButton from './QueueButton.js';
import { getBuildingType } from '../../data/buildings.js';
import { BUILDING_FOR_JOB } from '../../data/jobs.js';
import type { QueueBlock } from '../../systems/engineLogic.js';
import NetProductivity, { getJobStatFactors, perSecond } from './NetProductivity.js';
import { getCurrentBreakpoint } from '../../hooks/useBreakpoint.js';
import { createHoldRepeater } from '../../utils/holdRepeat.js';

/** Why the queue button of a job row queues nothing. */
const QUEUE_BLOCK_TEXT: Record<QueueBlock, string> = {
  locked: 'not unlocked yet.',
  limit: 'building limit reached.',
  village: 'needs another friendly village.',
  storage: 'the next one costs more than your storage holds.',
  full: 'the building queue is full.',
};

/** The label shown inside a category pill. */
const PILL_LABELS: Record<JobCategoryPill['category'], string> = {
  raw: 'Raw',
  manufactured: 'Mfg',
  scientific: 'Sci',
  boost: 'Boost',
};

/**
 * The tooltip text for a category pill, explaining what the pill means and,
 * for manufactured, the tier.
 */
const pillTooltip = (pill: JobCategoryPill): string => {
  switch (pill.category) {
    case 'raw':
      return 'Produces raw materials';
    case 'manufactured':
      return `Produces manufactured goods (tier ${pill.tier ?? 1})`;
    case 'scientific':
      return 'Produces research or knowledge';
    case 'boost':
      return 'Boosts other jobs (no direct output)';
    default:
      return '';
  }
};

/** The CSS class for a pill, encoding its category and (for mfg) its tier. */
const pillClass = (pill: JobCategoryPill): string => {
  if (pill.category === 'manufactured') {
    return `pill pill-manufactured pill-tier-${pill.tier ?? 1}`;
  }

  return `pill pill-${pill.category}`;
};

/** The display text for a pill, with the tier shown for manufactured. */
const pillText = (pill: JobCategoryPill): string => {
  if (pill.category === 'manufactured') {
    return `${PILL_LABELS.manufactured} (${pill.tier ?? 1})`;
  }

  return PILL_LABELS[pill.category];
};

/** Render the category pills for a job, one per produced-resource category. */
const renderCategoryPills = (jobId: string, showTags: boolean): JSX.Element => {
  const pills = showTags ? getJobCategoryPills(jobId) : [];

  return (
    <div class="job-row-pills">
      <For each={pills}>
        {(pill) => (
          <Tooltip content={pillTooltip(pill)} placement="top">
            <span class={pillClass(pill)}>{pillText(pill)}</span>
          </Tooltip>
        )}
      </For>
      <Show when={JOBS[jobId]?.aetherTech}>
        <span class="aether-pill">
          <AetherParticles direction="in" radius={11} count={20} />
        </span>
      </Show>
      <Show when={JOBS[jobId]?.steamtech}>
        <span class="steam-pill">
          <SteamParticles radius={14} count={10} />
        </span>
      </Show>
      <Show when={JOBS[jobId]?.divinetech}>
        <span class="divine-pill">
          <span class="divine-corner">
            <DivineParticles radius={16} />
          </span>
        </span>
      </Show>
    </div>
  );
};

/**
 * Jobs whose headline output is not the first entry of their production
 * table. The astronomer is a map-maker; its research is a side effect.
 */
const HEADLINE_RESOURCE: Record<string, string> = { astronomer: 'geo_knowledge' };

/**
 * What a puller job's workers each take from the aether: the share of the pool
 * they pull per second, what that is catching now, and the least they need to
 * work. Nothing for a job that pulls none. The values are read inside the JSX
 * so an open tooltip follows the pool.
 */
const AetherDrawLines: Component<{
  jobId: string;
  draw: ReturnType<typeof getGameState>['getAetherDraw'];
}> = (props) => {
  const draw = () => props.draw(props.jobId);

  // What is caught rounds down and the need rounds up, so a starved job never
  // reads as having enough.
  const nowText = (captured: number): string => (Math.floor(captured * 100 + 1e-9) / 100).toFixed(2);
  const needText = (need: number): string => (Math.ceil(need * 100 - 1e-9) / 100).toFixed(2);

  const status = (): string => {
    const current = draw();
    if (!current) {return '';}

    const parts: string[] = [];
    if (current.captured > 0 || current.need !== undefined) {parts.push(`now ${nowText(current.captured)}/sec`);}
    if (current.need !== undefined) {parts.push(`needs ${needText(current.need)}/sec`);}

    return parts.join(', ');
  };

  return (
    <Show when={draw()}>
      <div class="tooltip-stat">{`${formatRatePercent(draw()?.share ?? 0)} of Aether/sec`}</div>
      <Show when={status()}>
        <div class="tooltip-stat">{`(${status()})`}</div>
      </Show>
    </Show>
  );
};

/**
 * The one line a job with no direct output shows in place of its stat lines:
 * the average of the stats that decide it, who they come from, and how well the
 * job is working. Read inside the JSX so an open tooltip follows the world.
 */
const EffectivenessLine: Component<{
  jobId: string;
  effectiveness: ReturnType<typeof getGameState>['getJobEffectiveness'];
  statsText: (stats: StatName[]) => string;
}> = (props) => {
  const text = (): string => {
    const current = props.effectiveness(props.jobId);
    if (!current) {return '';}

    return `${props.statsText(current.stats)}, operating at ${Math.round(current.factor * 100)}% ${current.effect} effectiveness`;
  };

  return (
    <Show when={text()}>
      <div class="tooltip-stat">{text()}</div>
    </Show>
  );
};

/**
 * Build the tooltip content for a job row.
 *
 * Shows the job description, the average stats of its workers (with a
 * species breakdown), and the per-worker income calculation. Every stat
 * gets a line of its own, and the section breaks are rules rather than
 * text, so the tooltip reads the same however narrow the screen is.
 */
const getJobTooltip = (
  jobId: string,
  species: Record<string, number>,
  state: ReturnType<typeof getGameState>['state'],
  engine: GameEngine,
  getAetherDraw: ReturnType<typeof getGameState>['getAetherDraw'],
  getJobEffectiveness: ReturnType<typeof getGameState>['getJobEffectiveness'],
): JSX.Element => {
  const job = state.jobs[jobId];

  if (!job) {
    return '';
  }

  const jobStats: JobStats | undefined = JOB_STATS[jobId] || undefined;
  const hasWorkers = Object.values(species).some((c) => c > 0);

  const avg = getAverageStats(species, (speciesId) =>
    state.species[speciesId]?.stats ?? {
      strength: NEUTRAL_STAT,
      dexterity: NEUTRAL_STAT,
      constitution: NEUTRAL_STAT,
      intelligence: NEUTRAL_STAT,
      wisdom: NEUTRAL_STAT,
      charisma: NEUTRAL_STAT,
      manaSensitivity: NEUTRAL_STAT,
      faithEfficiency: NEUTRAL_STAT,
    },
  );

  const parts = Object.entries(species)
    .filter(([, c]) => c > 0)
    .map(([id, c]) => {
      const name = state.species[id]?.name ?? id;

      return `${c} ${name}`;
    })
    .join(' + ');

  const statValue = (statName: StatName): string =>
    `${STAT_LABELS[statName] ?? statName}: ${Math.round(avg[statName])}`;

  const statLine = (statName: StatName): string => `Avg ${statValue(statName)} (from ${parts})`;

  // A lone species needs no head count.
  const staffed = Object.entries(species).filter(([, c]) => c > 0);
  const source = staffed.length === 1
    ? state.species[staffed[0]![0]]?.name ?? staffed[0]![0]
    : parts;
  const effectivenessLine = () => (
    <EffectivenessLine
      jobId={jobId}
      effectiveness={getJobEffectiveness}
      statsText={(stats) => `Avg ${stats.map(statValue).join(', ')} (from ${source})`}
    />
  );

  // Smiths (brazier_tender, blacksmith) and the dramaturge are `byTech`
  // granters: they lift other jobs' productivity rather than producing
  // goods, so the stats/net-productivity tooltip does not fit. Show the
  // boosts they are currently granting to the jobs they improve instead. A
  // granter that also produces goods (the research assistant) keeps the
  // production tooltip and lists its boosts under it.
  const producesGoods = Object.keys(JOBS[jobId]?.production ?? {})
    .some((key) => RESOURCES[key as keyof typeof RESOURCES]?.category !== 'influence'
      && !(RESOURCES[key as keyof typeof RESOURCES] as ResourceEntry | undefined)?.hidden);
  const isByTechGranter = Boolean(JOBS[jobId]?.boosts?.byTech) && !producesGoods;
  const pullsAether = JOBS[jobId]?.aetherPull !== undefined;
  if (isByTechGranter) {
    // A granter that pulls aether (the diviner) consumes it in every state.
    const aetherConsumed = pullsAether && (
      <>
        <div class="tooltip-divider" />
        <div class="tooltip-stat">Consumes:</div>
        <AetherDrawLines jobId={jobId} draw={getAetherDraw} />
      </>
    );

    const breakdown = engine.getGranterBreakdown(jobId);

    // The consumed resource, for the "cannot afford" message.
    const consumedName = Object.keys(JOBS[jobId]?.consumption ?? {})
      .map((key) => RESOURCES[key as keyof typeof RESOURCES]?.name ?? key)
      .join(', ');

    if (!breakdown || breakdown.activeWorkers <= 0) {
      return (
        <div class="tooltip-job">
          <div class="tooltip-description">{job.description}</div>
          <div class="tooltip-divider" />
          <div class="tooltip-stat">No workers assigned.</div>
          <div class="tooltip-stat">Grants tool boosts when staffed.</div>
          {aetherConsumed}
        </div>
      );
    }

    if (breakdown.starved) {
      return (
        <div class="tooltip-job">
          <div class="tooltip-description">{job.description}</div>
          <div class="tooltip-divider" />
          <div class="tooltip-stat">
            {breakdown.activeWorkers} worker{breakdown.activeWorkers > 1 ? 's' : ''} assigned.
          </div>
          <div class="tooltip-stat">
            {pullsAether
              ? 'Not enough aether, no boosts granted.'
              : `Cannot afford ${consumedName}. No boosts granted.`}
          </div>
          {effectivenessLine()}
          {aetherConsumed}
        </div>
      );
    }

    return (
      <div class="tooltip-job">
        <div class="tooltip-description">{job.description}</div>
        <div class="tooltip-divider" />
        <div class="tooltip-stat">
          {breakdown.activeWorkers} worker{breakdown.activeWorkers > 1 ? 's' : ''} assigned.
        </div>
        {effectivenessLine()}
        <div class="tooltip-divider" />
        <div class="tooltip-stat">Boosts granted:</div>
        <For each={breakdown.entries}>
          {(entry) => (
            <div class="tooltip-stat">
              {`${entry.jobName}: ×${(1 + entry.boost).toFixed(2)} (${entry.techName})`}
            </div>
          )}
        </For>
        {breakdown.entries.length === 0 && (
          <div class="tooltip-stat">None yet — research tool techs.</div>
        )}
        {aetherConsumed}
      </div>
    );
  }

  if (!jobStats && jobId !== 'chief' && !hasWorkers) {
    return <div class="tooltip-description">{job.description}</div>;
  }

  const primaryFactor = jobStats?.primary
    ? getWeightedStatFactor(avg[jobStats.primary], PRIMARY_WEIGHT)
    : 1;
  const secondaryFactor = jobStats?.secondary
    ? getWeightedStatFactor(avg[jobStats.secondary], SECONDARY_WEIGHT)
    : 1;

  // Find the resource this job produces (first non-zero entry).
  // The first resource in the job's production table is the headline unless
  // the job names one (HEADLINE_RESOURCE); the others are side products,
  // shown as "Also" lines.
  const producedEntries = Object.entries(job.production)
    .filter(([key, rate]) => rate > 0 && !(RESOURCES[key as keyof typeof RESOURCES] as ResourceEntry | undefined)?.hidden);
  const headlineKey = HEADLINE_RESOURCE[jobId];
  const producedResource = producedEntries.find(([key]) => key === headlineKey)
    ?? producedEntries[0];
  const sideProduced = producedEntries.filter(([key]) => key !== producedResource?.[0]);

  // Resources this job consumes each tick, in catalog order, with their
  // display names. Consumption is a flat per-worker cost (not stat-scaled),
  // so the rate shown is the catalog value as-is.
  // A job a steam engineer powers consumes more by a specified factor
  const consumptionBoost = engine.getJobConsumptionBoost(jobId);
  const consumedResources = RESOURCE_DISPLAY_ORDER
    .map((key) => ({ key, name: RESOURCES[key].name, rate: (job.consumption[key] ?? 0) * consumptionBoost }))
    .filter((entry) => entry.rate > 0);

  // Explorers roll a per-tick cache-find chance that scales with the same
  // stat factor and tool boost as their geo-knowledge production. Show the
  // effective chance (per worker, per tick) and the per-second rate below a
  // divider, so the player can see what raises it. The gate must be open for
  // any find to happen, so the section says so when it is closed.
  const isExplorer = jobId === 'explorer';
  const cacheChancePerTick = isExplorer && hasWorkers
    ? engine.getCacheChancePerTick(jobId)
    : 0;
  const cacheChancePerSecond = cacheChancePerTick * 5;

  // Chief special case: shows stats and research bonus based on pop.
  if (jobId === 'chief' && hasWorkers) {
    const chiefFactor = getWeightedStatFactor(avg['wisdom'], PRIMARY_WEIGHT)
      * getWeightedStatFactor(avg['charisma'], SECONDARY_WEIGHT);

    // Compute natural research from the whole population.
    // baseResearch is on the catalog SPECIES array, not on state species.
    let naturalResearch = 0;
    for (const [speciesId, entry] of Object.entries(state.species)) {
      if (entry.count <= 0) {continue;}
      const catalog = SPECIES.find((s) => s.id === speciesId);
      if (catalog) {
        naturalResearch += catalog.baseResearch * entry.count;
      }
    }
    const bonus = naturalResearch * job.workers * chiefFactor;

    return (
      <div class="tooltip-job">
        <div class="tooltip-description">{job.description}</div>
        <div class="tooltip-divider" />
        <div class="tooltip-stat">{statLine('wisdom')}</div>
        <div class="tooltip-stat">{statLine('charisma')}</div>
        <div class="tooltip-divider" />
        <div class="tooltip-stat">Net research bonus:</div>
        <div class="tooltip-stat">
          {`${(naturalResearch * TICKS_PER_SECOND).toFixed(2)} natural/sec`}
        </div>
        <div class="tooltip-stat">
          {`× ${chiefFactor.toFixed(2)} (wisdom ${primaryFactor.toFixed(2)}, charisma ${secondaryFactor.toFixed(2)})`}
        </div>
        <div class="tooltip-stat">
          {`= +${(bonus * TICKS_PER_SECOND).toFixed(2)}/sec`}
        </div>
      </div>
    );
  }

  // The boosts beyond stats: smiths, Faith buys, the temple boost assigned to
  // this job, the shamans' district boost, challenges and equipment. Each line
  // shows only when it actually lifts output above the stat-only result.
  // The engine reads the building count from its own state, which the store
  // cannot track.
  void state.buildingCounts[BUILDING_FOR_JOB[jobId] ?? ''];
  const boosts = producedResource
    ? engine.getJobProductionBoosts(jobId, producedResource[0] as ResourceEnum)
    : { tool: 1, faith: 1, temple: 1, district: 1, challenge: 1, equipment: 1, optimization: 1 };
  const resourceBoost = engine.getJobResourceBoost(jobId);
  const granted = JOBS[jobId]?.boosts?.byTech ? engine.getGranterBreakdown(jobId) : null;
  const productivityFactors = [
    ...getJobStatFactors(jobId, species, state),
    ...[
      { label: 'smith/similar job boosts', factor: boosts.tool },
      { label: 'faith buys', factor: boosts.faith },
      { label: 'building optimization', factor: boosts.optimization },
      { label: 'temple boost', factor: boosts.temple },
      { label: 'shaman aether', factor: boosts.district },
      { label: 'challenges', factor: boosts.challenge },
      { label: 'equipment', factor: boosts.equipment },
    ].filter((entry) => entry.factor > 1),
  ];
  // Each side product gets one line with the same stat factors and the
  // engine's boosts for that resource.
  const sideLines = sideProduced.map(([key, rate]) => {
    const b = engine.getJobProductionBoosts(jobId, key as ResourceEnum);

    return {
      name: RESOURCES[key as ResourceEnum]?.name ?? key,
      perTick: rate * primaryFactor * secondaryFactor * b.tool * b.faith * b.temple * b.district * b.challenge * b.equipment * b.optimization,
    };
  });

  // Stats only count once somebody works the job. A job with no direct output
  // sums them up in its effectiveness line instead.
  const indirect = hasWorkers && engine.getJobEffectiveness(jobId) !== null;
  const showStats = hasWorkers && !indirect && Boolean(jobStats?.primary || jobStats?.secondary);

  return (
    <div class="tooltip-job">
      <div class="tooltip-description">{job.description}</div>
      {indirect && (
        <>
          <div class="tooltip-divider" />
          {effectivenessLine()}
        </>
      )}
      {showStats && (
        <>
          <div class="tooltip-divider" />
          {jobStats?.primary && (
            <div class="tooltip-stat">{statLine(jobStats.primary)}</div>
          )}
          {jobStats?.secondary && (
            <div class="tooltip-stat">{statLine(jobStats.secondary)}</div>
          )}
        </>
      )}
      {(resourceBoost || producedResource) && <div class="tooltip-divider" />}
      {resourceBoost && (
        <div class="tooltip-stat">
          {job.workers > 0 && resourceBoost.factor > 1
            ? `Boosts ${RESOURCES[resourceBoost.resource].name}: ×${resourceBoost.factor.toFixed(2)}`
            : `Boosts ${RESOURCES[resourceBoost.resource].name} when staffed.`}
        </div>
      )}
      {producedResource && (
        <>
          <NetProductivity
            resource={producedResource[0] as ResourceEnum}
            basePerTick={producedResource[1]}
            factors={productivityFactors}
          />
          <For each={sideLines}>
            {(line) => (
              <div class="tooltip-stat">
                {`Also: +${perSecond(line.perTick)} ${line.name}/sec`}
              </div>
            )}
          </For>
        </>
      )}
      {(consumedResources.length > 0 || pullsAether) && (
        <>
          <div class="tooltip-divider" />
          <div class="tooltip-stat">Consumes:</div>
          <For each={consumedResources}>
            {(entry) => (
              <div class="tooltip-stat">
                {`${perSecond(entry.rate)} ${entry.name}/sec`}
              </div>
            )}
          </For>
          <AetherDrawLines jobId={jobId} draw={getAetherDraw} />
        </>
      )}
      {granted && granted.entries.length > 0 && (
        <>
          <div class="tooltip-divider" />
          <div class="tooltip-stat">Boosts granted:</div>
          <For each={granted.entries}>
            {(entry) => (
              <div class="tooltip-stat">{`${entry.jobName}: ×${(1 + entry.boost).toFixed(2)}`}</div>
            )}
          </For>
        </>
      )}
      {isExplorer && hasWorkers && (
        <>
          <div class="tooltip-divider" />
          <div class="tooltip-stat">Resource cache finds:</div>
          <div class="tooltip-stat">
            {`${(cacheChancePerSecond * 100).toFixed(2)}% / worker / sec`}
          </div>
          <div class="tooltip-stat">
            {'Boosted by wisdom, constitution & smith tools'}
          </div>
        </>
      )}
    </div>
  );
};

/**
 * One job row: name, category pills, worker count and the worker buttons.
 *
 * The Jobs tab and the resource tab share it. The Jobs tab passes the drag
 * handle and order arrows as `leading` and the drag-and-drop wiring as
 * `rowRef`, `extraClass` and `rowStyle`; the resource tab passes none of them.
 */
const JobRow: Component<{
  job: () => Job;
  leading?: JSX.Element;
  rowRef?: (el: HTMLDivElement) => void;
  extraClass?: () => string;
  rowStyle?: () => JSX.CSSProperties | undefined;
}> = (props) => {
  const gameState = getGameState();
  const job = () => props.job();

  const [configOpen, setConfigOpen] = createSignal(false);

  // On a mobile viewport the row is compact: no category tags, no 5-worker or
  // default buttons, and holding a step button repeats it.
  const mobile = (): boolean => getCurrentBreakpoint() === 'mobile';

  // Holding a step button assigns repeatedly (see `holdRepeat.ts`); the
  // repeat stops where the single step would be refused.
  const holdProps = (delta: 1 | -1) => {
    const canStep = (): boolean => delta > 0
      ? !poolManaged() && !isDefaultJob(job().id) && !isAddDisabled(job().id, 1)
      : !poolManaged() && !isDefaultJob(job().id) && job().workers > 0;
    const hold = createHoldRepeater((size) => {
      if (!canStep()) {return false;}
      gameState.assignWorkers(job().id, delta * size);

      return canStep();
    });

    return {
      onPointerDown: (): void => { if (mobile()) {hold.start();} },
      onPointerUp: (): void => hold.stop(),
      onPointerLeave: (): void => hold.stop(),
      onPointerCancel: (): void => hold.stop(),
      onContextMenu: (event: Event): void => { if (mobile()) {event.preventDefault();} },
      onClick: (): void => {
        if (hold.consumeRepeated()) {return;}
        gameState.assignWorkers(job().id, delta);
      },
    };
  };
  const removeHold = holdProps(-1);
  const addHold = holdProps(1);

  const isDefaultJob = (jobId: string): boolean =>
    gameState.state.defaultJob === jobId;

  // A job its pool manages is staffed through the pool, so its own buttons are locked.
  const poolManaged = (): boolean => gameState.isJobPoolManaged(job().id);

  // With Building Queue, a job that has a building and no default button
  // queues another of that building from the same place.
  const queuesBuilding = (): boolean => gameState.hasBuildingQueue()
    && !job().canDefault && BUILDING_FOR_JOB[job().id] !== undefined;
  const queueBlock = () => gameState.getJobQueueBlock(job().id);
  const queueText = (): string => {
    const name = getBuildingType(BUILDING_FOR_JOB[job().id] ?? '')?.name ?? '';
    const block = queueBlock();

    return block === undefined ? `Queue one more ${name}` : `Cannot queue ${name}: ${QUEUE_BLOCK_TEXT[block]}`;
  };
  const queueButton = () => (
    <QueueButton text={queueText} disabled={() => queueBlock() !== undefined} onQueue={() => gameState.queueJobBuilding(job().id)} />
  );

  const capacityLabel = (w: number, cap: number): string => {
    if (cap === 0) { return `${w}`; }

    return `${w} / ${cap}`;
  };

  // Calculate how many workers can actually be added to a job
  const canAddToJob = (jobId: string, requested: number): number => {
    const job = gameState.getJobs()[jobId];
    if (!job) {return 0;}

    const jobs = gameState.getJobs();
    const defaultJobId = gameState.state.defaultJob;
    const totalAssigned = Object.values(jobs)
      .filter((j) => j.id !== defaultJobId)
      .reduce((sum, j) => sum + j.workers, 0);
    const available = Math.max(0, gameState.state.population - totalAssigned);

    // Room in job (0 capacity = unlimited)
    const roomInJob = job.capacity > 0
      ? Math.max(0, job.capacity - job.workers)
      : Infinity;

    // available already includes what's in the default job
    const canMove = Math.min(available, roomInJob);

    return Math.min(canMove, requested);
  };

  const addWorkersTooltip = (jobId: string, count: number): string => {
    const actual = canAddToJob(jobId, count);
    if (actual === 0) {return `No workers available to add ${count}`;}
    if (actual < count) {return `Add ${actual} worker${actual > 1 ? 's' : ''} (${count} requested)`;}

    return `Add ${count} worker${count > 1 ? 's' : ''}`;
  };

  const isAddDisabled = (jobId: string, count: number): boolean =>
    canAddToJob(jobId, count) <= 0;

  const rowClass = () => {
    const classes = ['job-row'];
    const extra = props.extraClass?.();

    if (extra) {classes.push(extra);}
    if (!gameState.hasAnyTempleBoostDevotion()) {classes.push('job-row-no-temple');}
    if (mobile()) {classes.push('job-row-mobile');}

    const focused = getFocusedResource();
    if (focused !== null && jobProducesResource(job().id, focused)) {
      classes.push('job-row-focused');
    }

    return classes.join(' ');
  };

  const jobWarnings = () => gameState.getJobWarnings().filter((w) => w.jobId === job().id);

  const warningMessage = (w: ReturnType<typeof jobWarnings>[number]): string => {
    if (w.kind === 'idle_booster') {
      return 'This booster job is doing nothing: no boost target is switched on, so it boosts nothing and consumes nothing. Use the wrench to pick what it boosts.';
    }

    if (w.kind === 'starved_diviner') {
      return 'The aether is too thin to read the unknown: your diviners need more to do their work. Wait for the next pulse, staff fewer aether drawing jobs, and/or set this job above them in the jobs tab.';
    }

    if (w.kind === 'starved_infuser') {
      return 'The aether is too thin to infuse: your infusers cannot capture enough of it, so they make nothing. Wait for the next pulse, staff fewer aether drawing jobs, and/or set this job above them in the jobs tab.';
    }

    if (w.kind === 'no_food') {
      return 'Your people have no food. Population growth is stalled and you cannot time travel until the food stock is above zero. Staff more farmers or buy food on the market.';
    }

    if (w.kind === 'idle_acolyte') {
      return 'Your acolytes are idle: Channelling Blessings in the City Center is switched off. Switch it on to start channelling influence into Blessings.';
    }

    if (w.kind === 'unstaffed_project') {
      return 'A project in the City Center is switched on, but nobody works this job, so it makes no progress. Assign workers here.';
    }

    if (w.kind === 'unpowered_driller') {
      return 'This driller is bringing up no oil. It needs a working steam engineer supporting oil operations. Configure steam engineers via their wrench.';
    }

    return `One or more workers have a low aether efficiency (${w.value} < ${LOW_MANA_SENSITIVITY_THRESHOLD}). Consider setting this job to the topmost position in the jobs tab to prioritize it for an aether sensitive species to work.`;
  };

  // One block per warning so entries sit on separate lines.
  const warningTooltip = () => (
    <div class="tooltip-job">
      <For each={jobWarnings()}>
        {(w) => <div class="tooltip-stat">{warningMessage(w)}</div>}
      </For>
    </div>
  );

  return (
    <div
      ref={props.rowRef}
      class={rowClass()}
      style={props.rowStyle?.()}
    >
      {props.leading}
      <div class="job-row-job">
        <div class="job-row-name">
          <Tooltip content={getJobTooltip(job().id, job().species, gameState.state, gameState.gameEngine, gameState.getAetherDraw, gameState.getJobEffectiveness)} placement="top">
            <span class="job-label">{job().name}</span>
          </Tooltip>
          <Show when={jobWarnings().length > 0}>
            <Tooltip content={warningTooltip()} placement="top">
              <span class="job-warning-icon" tabindex="0">
                <WarningIcon />
              </span>
            </Tooltip>
          </Show>
        </div>
        {renderCategoryPills(job().id, !mobile())}
      </div>
      <Show when={gameState.hasAnyTempleBoostDevotion() && !mobile()}>
        <div class="job-row-temple">
          <TempleBoostButton jobId={job().id} />
        </div>
      </Show>
      <div class="job-row-spacer" aria-hidden="true" />
      <div class="job-row-count">
        {capacityLabel(job().workers, job().capacity)}
      </div>
      <div class="job-row-controls">
        <Show when={JOBS[job().id]?.targetConfig}>
          <Tooltip content="Configure this job's output/configuration" placement="top">
            <button
              class="job-btn job-btn-config"
              aria-label="Configure this job's output/configuration"
              onClick={() => setConfigOpen(true)}
            >
              <WrenchIcon />
            </button>
          </Tooltip>
          <JobConfigDialog jobId={job().id} open={configOpen()} onClose={() => setConfigOpen(false)} />
        </Show>
        <Show when={JOBS[job().id]?.picksDistrict}>
          <Tooltip content="Configure this job's output/configuration" placement="top">
            <button
              class="job-btn job-btn-config"
              aria-label="Configure this job's output/configuration"
              onClick={() => setConfigOpen(true)}
            >
              <WrenchIcon />
            </button>
          </Tooltip>
          <ShamanConfigDialog jobId={job().id} open={configOpen()} onClose={() => setConfigOpen(false)} />
        </Show>
        <Show when={!mobile()}>
          <Tooltip content="Remove 5 workers" placement="top">
            <button
              class="job-btn"
              onClick={() => gameState.assignWorkers(job().id, -5)}
              disabled={poolManaged() || isDefaultJob(job().id) || job().workers <= 0}
            >
              {'\u00AB'}
            </button>
          </Tooltip>
        </Show>
        <Tooltip content={mobile() ? 'Remove a worker; hold to keep removing' : 'Remove 1 worker'} placement="top">
          <button
            class="job-btn job-btn-step"
            {...removeHold}
            disabled={poolManaged() || isDefaultJob(job().id) || job().workers <= 0}
          >
            {'\u2039'}
          </button>
        </Tooltip>
        <Show when={!mobile()}>
        {job().canDefault ? (
            <Tooltip content="Set as default job" placement="top">
              <button
                class="job-btn job-btn-default"
                onClick={() => gameState.setDefaultJob(job().id)}
                disabled={isDefaultJob(job().id)}
              >
                D
              </button>
            </Tooltip>
          ) : (
            <Show
              when={queuesBuilding()}
              fallback={<div class="job-btn job-btn-default" aria-hidden="true">{'\u00A0'}</div>}
            >
              {queueButton()}
            </Show>
          )}
        </Show>
        <Show when={mobile() && gameState.hasAnyTempleBoostDevotion()}>
          <TempleBoostButton jobId={job().id} />
        </Show>
        <Tooltip content={addWorkersTooltip(job().id, 1)} placement="top">
          <button
            class="job-btn job-btn-step"
            {...addHold}
            disabled={poolManaged() || isDefaultJob(job().id) || isAddDisabled(job().id, 1)}
          >
            {'\u203A'}
          </button>
        </Tooltip>
        <Show when={!mobile()}>
          <Tooltip content={addWorkersTooltip(job().id, 5)} placement="top">
            <button
              class="job-btn"
              onClick={() => gameState.assignWorkers(job().id, 5)}
              disabled={poolManaged() || isDefaultJob(job().id) || isAddDisabled(job().id, 5)}
            >
              {'\u00BB'}
            </button>
          </Tooltip>
        </Show>
      </div>
    </div>
  );
};

/**
 * The header row of the job table: Job | Temple Boost | spacer | Workers. It
 * shares the row grid, so its labels sit over the columns of the rows below.
 * `reorderable` is true when the rows carry the drag handle and order arrows
 * (the Jobs tab without a filter), which add two empty cells in front.
 */
export const JobTableHeader: Component<{ reorderable: boolean }> = (props) => {
  const gameState = getGameState();

  const headerClass = () => {
    const classes = ['job-row', 'job-table-header'];

    if (!props.reorderable) {classes.push('job-row-filtering');}
    if (!gameState.hasAnyTempleBoostDevotion()) {classes.push('job-row-no-temple');}
    if (getCurrentBreakpoint() === 'mobile') {classes.push('job-row-mobile');}

    return classes.join(' ');
  };

  return (
    <div class={headerClass()}>
      <Show when={props.reorderable}>
        <div aria-hidden="true" />
        <div aria-hidden="true" />
      </Show>
      <div class="job-header-cell">Job</div>
      <Show when={gameState.hasAnyTempleBoostDevotion() && getCurrentBreakpoint() !== 'mobile'}>
        <div class="job-header-cell">
          <Tooltip content="Give a job one of your temples' boost slots to raise its production." placement="top">
            <span>{`Temple Boost (${gameState.getUnassignedTempleBoostCount()} available)`}</span>
          </Tooltip>
        </div>
      </Show>
      <div class="job-row-spacer" aria-hidden="true" />
      <div class="job-header-cell job-header-workers">Workers</div>
    </div>
  );
};

export default JobRow;
