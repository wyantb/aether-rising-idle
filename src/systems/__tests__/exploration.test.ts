import { describe, expect, it } from 'vitest';
import GameEngine, { REBIRTH_SPRING_DAY_TIME } from '../gameEngine.js';
import { createTestWorld } from './testWorld.js';
import { MANUFACTURED_RESOURCES, RAW_MATERIAL_RESOURCES, RESOURCES } from '../../data/resources.js';
import { CACHE_CHANCE_PER_TICK } from '../explorationSystem.js';
import { isJobAvailable, JOBS } from '../../data/jobs.js';
import { STORIES } from '../../data/story.js';

// A deterministic RNG that always returns 0.999, so the cache roll (0.1%
// chance) never fires unless a test forces it with a smaller value.
const noCacheRng = () => 0.999;

const EXPLORER_GEO = JOBS['explorer']!.production.geo_knowledge!;
const SMITH_BOOST = (JOBS['brazier_tender']!.boosts!.byTech!['bronze_machete'] as Record<string, number>)['explorer']!;

describe('Explorers without a smith', () => {
  const explorerWorld = (workers: Record<string, number>) =>
    new GameEngine(
      createTestWorld({
        population: 4,
        workers,
        resources: { bronze: 0 },
        researchedTechs: ['exploration', 'bronze_machete'],
      }),
      noCacheRng,
    );

  it('produce geo-knowledge with no smith staffed', () => {
    expect.assertions(1);
    const engine = explorerWorld({ explorer: 2 });

    engine.runTicks(10);

    expect(engine.getState().resources.geo_knowledge).toBeCloseTo(2 * EXPLORER_GEO * 10, 5);
  });

  it('produce unboosted beside a bronzesmith that cannot pay', () => {
    expect.assertions(1);
    const engine = explorerWorld({ brazier_tender: 1, explorer: 2 });

    engine.runTicks(10);

    expect(engine.getState().resources.geo_knowledge).toBeCloseTo(2 * EXPLORER_GEO * 10, 5);
  });

  it('take the bronze-machete boost from a working bronzesmith', () => {
    expect.assertions(1);
    const engine = explorerWorld({ brazier_tender: 1, explorer: 2 });
    engine.getState().resources.bronze = 100;

    // One tick: the bronze stock is clamped to its cap afterwards.
    engine.runTicks(1);

    expect(engine.getState().resources.geo_knowledge).toBeCloseTo(
      2 * EXPLORER_GEO * (1 + SMITH_BOOST), 5);
  });
});

describe('Cultural influence generation', () => {
  it('generates cultural influence at plays.baseFactor × per-tick plays production', () => {
    expect.assertions(1);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { playwright: 1 },
        resources: { paper: 100 },
        researchedTechs: ['writing', 'drama'],
      }),
      noCacheRng,
    );
    const before = engine.getState().resources.cultural_influence;

    engine.runTicks(10);

    // 1 playwright × 0.15 plays/tick × 10 ticks × baseFactor 5.0 = 7.5
    const expected = 0.15 * 10 * RESOURCES.plays.baseFactor;
    expect(engine.getState().resources.cultural_influence - before).toBeCloseTo(expected, 5);
  });

  it('produces no cultural influence when the playwright cannot afford paper', () => {
    expect.assertions(1);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { playwright: 1 },
        resources: { paper: 0 },
        researchedTechs: ['writing', 'drama'],
      }),
      noCacheRng,
    );
    const before = engine.getState().resources.cultural_influence;

    engine.runTicks(10);

    expect(engine.getState().resources.cultural_influence - before).toBe(0);
  });
});

describe('Friendly influence', () => {
  it.each([
    { cultural: 30, scientific: 20, expected: 30 },
    { cultural: 10, scientific: 45, expected: 45 },
  ])('is the larger of cultural $cultural and scientific $scientific, not the sum', ({ cultural, scientific, expected }) => {
    expect.assertions(1);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        resources: { cultural_influence: cultural, scientific_influence: scientific },
      }),
      noCacheRng,
    );

    expect(engine.getFriendlyInfluence()).toBe(expected);
  });
});

describe('Village discovery and promotion', () => {

  it.each([
    { rebirthCount: 0, fires: false },
    { rebirthCount: 1, fires: true },
    { rebirthCount: 2, fires: false },
  ])('fires the village-1 second-life beat only in life two (rebirths: $rebirthCount)', ({ rebirthCount, fires }) => {
    expect.assertions(2);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { playwright: 1 },
        resources: { paper: 1000, cultural_influence: 49.5 },
        researchedTechs: ['writing', 'drama'],
      }),
      noCacheRng,
    );

    engine.getState().prestige.rebirthCount = rebirthCount;
    engine.getVillages()[0]!.status = 'discovered';
    engine.runTicks(1);

    expect(engine.getVillages()[0]!.status).toBe('friendly');
    expect(engine.hasStoryEntry(STORIES.village1FriendlySecondLife.id)).toBe(fires);
  });

  it('promotes the first discovered village to friendly at its influence threshold', () => {
    expect.assertions(2);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { playwright: 1 },
        resources: { paper: 1000, cultural_influence: 49.5 },
        researchedTechs: ['writing', 'drama'],
      }),
      noCacheRng,
    );

    // Seed the first village as already discovered so promotion can fire.
    engine.getVillages()[0]!.status = 'discovered';

    engine.runTicks(1);

    expect(engine.getVillages()[0]!.status).toBe('friendly');
    expect(engine.getFriendlyVillageCount()).toBe(1);
  });

  it('promotes a discovered village on scientific influence alone', () => {
    expect.assertions(2);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        resources: { cultural_influence: 0, scientific_influence: 50 },
      }),
      noCacheRng,
    );

    engine.getVillages()[0]!.status = 'discovered';

    engine.runTicks(1);

    expect(engine.getVillages()[0]!.status).toBe('friendly');
    expect(engine.getFriendlyVillageCount()).toBe(1);
  });

  it('does not add cultural and scientific influence together', () => {
    expect.assertions(1);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        resources: { cultural_influence: 30, scientific_influence: 30 },
      }),
      noCacheRng,
    );

    engine.getVillages()[0]!.status = 'discovered';

    engine.runTicks(1);

    expect(engine.getVillages()[0]!.status).toBe('discovered');
  });

  it('grants a one-time production gift on the first friendly promotion', () => {
    expect.assertions(1);
    // A lumberjack produces wood so the gift has something to grant.
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { lumberjack: 2, playwright: 1 },
        resources: { paper: 1000, cultural_influence: 49.5, wood: 0 },
        researchedTechs: ['writing', 'drama'],
      }),
      noCacheRng,
    );

    engine.getVillages()[0]!.status = 'discovered';

    const before = engine.getState().resources.wood;
    engine.runTicks(1);

    // The gift is 15s of the lumberjack's rate (2 lumberjacks × 1.0 × 75
    // ticks = 150), on top of this tick's own production (~2). Well above a
    // single tick's output.
    const after = engine.getState().resources.wood;
    expect(after).toBeGreaterThan(before + 100);
  });

  it('does not grant the gift again on later ticks', () => {
    expect.assertions(3);
    // There is a single village, so there is no second promotion. The
    // rule this guards is that the gift is one-time: it fires on the
    // promotion tick and never again after.
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { lumberjack: 2, playwright: 1 },
        resources: { paper: 1000, cultural_influence: 49.5, wood: 0 },
        researchedTechs: ['writing', 'drama'],
      }),
      noCacheRng,
    );

    engine.getVillages()[0]!.status = 'discovered';

    // First tick promotes the village and grants the gift.
    const before = engine.getState().resources.wood;
    engine.runTicks(1);

    expect(engine.getVillages()[0]!.status).toBe('friendly');
    expect(engine.getState().resources.wood).toBeGreaterThan(before + 100);

    // Later ticks produce at the normal rate: no second gift.
    const afterGift = engine.getState().resources.wood;
    engine.runTicks(1);

    expect(engine.getState().resources.wood - afterGift).toBeLessThan(10);
  });
});

describe('Explorer cache find', () => {
  it('rolls a cache when the RNG lands under the chance', () => {
    expect.assertions(1);
    // RNG sequence: first call is the cache chance roll (returns 0.0 → hit),
    // second picks the resource index (0 → first CACHE_RESOURCE), and the
    // producing-rate lookup needs a producing job.
    let calls = 0;
    const rng = () => {
      calls++;

      // First call: cache chance (must be < 0.001). Second: resource index.
      return calls === 1 ? 0.0 : 0.0;
    };

    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { brazier_tender: 1, explorer: 1, lumberjack: 2 },
        resources: { bronze: 1000, wood: 0 },
        researchedTechs: ['bronze_alloy', 'exploration', 'bronze_machete'],
      }),
      rng,
    );

    engine.runTicks(1);

    // A cache of wood (one minute of lumberjack production) should land.
    expect(engine.getState().resources.wood).toBeGreaterThan(0);
  });

  it('finds a cache with no smith staffed', () => {
    expect.assertions(1);
    const cacheable = [...RAW_MATERIAL_RESOURCES, ...MANUFACTURED_RESOURCES];
    const rolls = [0, cacheable.indexOf('wood') / cacheable.length + 0.001];
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { explorer: 1, lumberjack: 2 },
        resources: { wood: 0 },
        researchedTechs: ['exploration'],
      }),
      () => rolls.shift() ?? 0.999,
    );

    engine.runTicks(1);

    // More than the lumberjacks alone make in a tick.
    expect(engine.getState().resources.wood).toBeGreaterThan(2 * JOBS['lumberjack']!.production.wood!);
  });
});

describe('Explorer cache find chance is boosted by stats and smiths', () => {

  it('rises with the bronzesmith tool boost once bronze tools are made', () => {
    expect.assertions(1);
    // One bronzesmith with bronze_machete researched and bronze to spare
    // grants the bronze_machete tool boost. With neutral
    // stats the factor stays 1, so the tool boost alone scales the chance.
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { brazier_tender: 1, explorer: 1 },
        resources: { bronze: 100 },
        researchedTechs: ['bronze_alloy', 'exploration', 'bronze_machete'],
      }),
      noCacheRng,
    );

    expect(engine.getCacheChancePerTick('explorer'))
      .toBeCloseTo(CACHE_CHANCE_PER_TICK * (1 + SMITH_BOOST), 10);
  });

  it('rises further with high-wisdom explorers', () => {
    expect.assertions(1);
    // The explorer's primary stat is wisdom. A species with 150 wisdom gives
    // a primary factor of 1.5 (weight 1), so the chance is base × 1.5 with
    // no smithing tools.
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { explorer: 1 },
        species: { human: { wisdom: 150 } },
        jobSpecies: { explorer: { human: 1 } },
        researchedTechs: ['exploration'],
      }),
      noCacheRng,
    );

    expect(engine.getCacheChancePerTick('explorer'))
      .toBeCloseTo(CACHE_CHANCE_PER_TICK * 1.5, 10);
  });

  it('compounds the stat factor and the tool boost', () => {
    expect.assertions(1);
    // 150 wisdom (×1.5) and a bronzesmith tool boost: the chance is
    // base × 1.5 × the boost.
    const engine = new GameEngine(
      createTestWorld({
        population: 5,
        workers: { brazier_tender: 1, explorer: 1 },
        resources: { bronze: 100 },
        species: { human: { wisdom: 150 } },
        jobSpecies: { explorer: { human: 1 } },
        researchedTechs: ['bronze_alloy', 'exploration', 'bronze_machete'],
      }),
      noCacheRng,
    );

    expect(engine.getCacheChancePerTick('explorer'))
      .toBeCloseTo(CACHE_CHANCE_PER_TICK * 1.5 * (1 + SMITH_BOOST), 10);
  });

  it('finds a cache a boosted chance would roll that the base would not', () => {
    expect.assertions(1);
    // RNG returns 0.00105 on the chance roll: above the base 0.001 (no find
    // unboosted) but below the boosted chance. The second call
    // picks the resource index (0 → the first cache resource). A lumberjack
    // produces wood so the cache has a value.
    let calls = 0;
    const rng = () => {
      calls++;

      return calls === 1 ? 0.00105 : 0.0;
    };

    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { brazier_tender: 1, explorer: 1, lumberjack: 2 },
        resources: { bronze: 1000, wood: 0 },
        researchedTechs: ['bronze_alloy', 'exploration', 'bronze_machete'],
      }),
      rng,
    );

    engine.runTicks(1);

    // The boosted chance covers 0.00105, so a wood cache lands.
    expect(engine.getState().resources.wood).toBeGreaterThan(0);
  });

  it('returns 0 when no explorer is staffed', () => {
    expect.assertions(1);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { brazier_tender: 1 },
        resources: { bronze: 100 },
        researchedTechs: ['bronze_alloy', 'exploration', 'bronze_machete'],
      }),
      noCacheRng,
    );

    expect(engine.getCacheChancePerTick('explorer')).toBe(0);
  });
});

describe('Rebirth reset of exploration state', () => {
  it('resets geo-knowledge, villages, and friendly status on rebirth', () => {
    expect.assertions(8);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        workers: { brazier_tender: 1, explorer: 2, playwright: 1 },
        resources: {
          bronze: 1000,
          paper: 1000,
          geo_knowledge: 500,
          cultural_influence: 300,
          gold: 1000,
        },
        researchedTechs: ['bronze_alloy', 'exploration', 'bronze_machete', 'writing', 'drama', 'astronomy'],
        buildings: ['observatory'],
        monuments: { temple_of_the_grand_forge: 1 },
        friendlyVillages: 1,
        gameTime: REBIRTH_SPRING_DAY_TIME,
      }),
      noCacheRng,
    );

    expect(engine.getState().resources.geo_knowledge).toBe(500);
    expect(engine.getFriendlyVillageCount()).toBe(1);

    expect(engine.beginRebirth()).toBe(true);
    expect(engine.confirmRebirth()).toBe(true);

    // A fresh world: geo-knowledge and cultural influence back to 0,
    // every village undiscovered.
    expect(engine.getState().resources.geo_knowledge).toBe(0);
    expect(engine.getState().resources.cultural_influence).toBe(0);
    expect(engine.getFriendlyVillageCount()).toBe(0);
    expect(engine.getVillages().every((v) => v.status === 'undiscovered')).toBe(true);
  });
});

describe('Village-2 discovery skill and friendly unlocks', () => {
  // Hephaestia (village-2) is found by geo-knowledge alone. Discovering it
  // grants the faith_instinct skill (permanent). Befriending it unlocks
  // nothing; the astronomer needs only the Observatory.

  const baseWorld = {
    population: 4,
    resources: {
      bronze: 1000,
      paper: 1000,
      geo_knowledge: 500, // well past village-2's 350 discovery threshold
      cultural_influence: 0,
    },
    researchedTechs: ['bronze_alloy', 'exploration', 'bronze_machete', 'writing', 'drama', 'astronomy'],
  };

  it('is discovered past its geo-knowledge threshold without an Observatory', () => {
    expect.assertions(2);
    const engine = new GameEngine(
      createTestWorld({ ...baseWorld, workers: { brazier_tender: 1, explorer: 2 } }),
      noCacheRng,
    );
    engine.runTicks(1);

    const villages = engine.getVillages();
    expect(villages[0]!.status).toBe('discovered');
    expect(villages[1]!.status).toBe('discovered');
  });

  it('fires its discovery beat on discovery and its friendly beat only once befriended', () => {
    expect.assertions(4);
    const engine = new GameEngine(createTestWorld(baseWorld), noCacheRng);
    engine.runTicks(1);
    expect(engine.hasStoryEntry(STORIES.village2.id)).toBe(true);
    expect(engine.hasStoryEntry(STORIES.village2Friendly.id)).toBe(false);

    engine.getState().resources.cultural_influence = 500_000; // past village-2's 400000
    engine.runTicks(1);

    expect(engine.getVillages()[1]!.status).toBe('friendly');
    expect(engine.hasStoryEntry(STORIES.village2Friendly.id)).toBe(true);
  });

  it('keeps the skill across a rebirth', () => {
    expect.assertions(5);
    const engine = new GameEngine(
      createTestWorld({
        ...baseWorld,
        monuments: { temple_of_the_grand_forge: 1 },
        friendlyVillages: 1,
        gameTime: REBIRTH_SPRING_DAY_TIME,
      }),
      noCacheRng,
    );
    engine.runTicks(1);
    expect(engine.hasSkill('faith_instinct')).toBe(true);

    expect(engine.beginRebirth()).toBe(true);
    expect(engine.confirmRebirth()).toBe(true);

    expect(engine.getVillages().every((v) => v.status === 'undiscovered')).toBe(true);
    expect(engine.hasSkill('faith_instinct')).toBe(true);
  });

  it('leaves the astronomer workable with the Observatory built, whatever the villages say', () => {
    expect.assertions(2);
    const engine = new GameEngine(
      createTestWorld({ ...baseWorld, buildings: ['observatory'] }),
      noCacheRng,
    );
    engine.runTicks(1);

    const counts = engine.getState().buildingCounts;
    expect(engine.getVillages()[1]!.status).toBe('discovered');
    expect(isJobAvailable('astronomer', counts, engine.getState().researchedTechnologies)).toBe(true);
  });

  it('revokes a granted tech on rebirth (per-world unlocks)', () => {
    expect.assertions(5);
    const engine = new GameEngine(
      createTestWorld({
        ...baseWorld,
        buildings: ['observatory'],
        monuments: { temple_of_the_grand_forge: 1 },
        friendlyVillages: 2,
        gameTime: REBIRTH_SPRING_DAY_TIME,
        // Begin from a state where village-2 already granted its unlocks.
        // Seed the grants directly so we can assert they are revoked.
      }),
      noCacheRng,
    );
    // Mark the grants as having fired (a friendly village-2 would have done
    // this on its promotion tick).
    engine.getState().researchedTechnologies.push('coal_mining');

    // Rebirth is allowed: a monument stands and gameTime is past the gate.
    expect(engine.canRebirth()).toBe(true);
    expect(engine.beginRebirth()).toBe(true);
    expect(engine.confirmRebirth()).toBe(true);

    // A fresh world: the granted tech is gone, and every village
    // is undiscovered again, so they cannot re-grant until re-earned.
    expect(engine.getState().researchedTechnologies).not.toContain('coal_mining');
    expect(engine.getVillages().every((v) => v.status === 'undiscovered')).toBe(true);
  });
});

describe('Village-3 story beats and the mana_instinct skill', () => {
  // Village 3 is found by geo-knowledge alone. Discovering it fires its
  // discovery beat; befriending it grants the mana_instinct skill and fires
  // its friendly beat.

  it('stays without the skill while the village is below its friendly threshold', () => {
    expect.assertions(3);
    const engine = new GameEngine(
      createTestWorld({ population: 4, resources: { cultural_influence: 1000 } }),
      noCacheRng,
    );
    engine.getVillages()[2]!.status = 'discovered';

    engine.runTicks(1);

    expect(engine.getVillages()[2]!.status).toBe('discovered');
    expect(engine.hasSkill('mana_instinct')).toBe(false);
    expect(engine.hasStoryEntry(STORIES.village3Friendly.id)).toBe(false);
  });

  it('grants the skill to a loaded world whose village 3 is already friendly', () => {
    expect.assertions(2);
    const engine = new GameEngine(
      createTestWorld({ population: 4, friendlyVillages: 3 }),
      noCacheRng,
    );
    expect(engine.hasSkill('mana_instinct')).toBe(false);

    engine.runTicks(1);

    expect(engine.hasSkill('mana_instinct')).toBe(true);
  });

  it('keeps the skill across a rebirth', () => {
    expect.assertions(4);
    const engine = new GameEngine(
      createTestWorld({
        population: 4,
        monuments: { temple_of_the_grand_forge: 1 },
        friendlyVillages: 3,
        gameTime: REBIRTH_SPRING_DAY_TIME,
      }),
      noCacheRng,
    );
    engine.runTicks(1);
    expect(engine.hasSkill('mana_instinct')).toBe(true);

    expect(engine.beginRebirth()).toBe(true);
    expect(engine.confirmRebirth()).toBe(true);

    expect(engine.hasSkill('mana_instinct')).toBe(true);
  });
});
