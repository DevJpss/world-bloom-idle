import { describe, expect, it } from 'vitest';
import { formatOfflineCap, getNextGoal } from './goals';
import { formatNumber, getPrestigeRequirement, INITIAL_STATE, recalcDerived } from './logic';
import type { GameState } from './types';

type StateSeed = Partial<Omit<GameState, 'generators' | 'upgrades' | 'achievements' | 'trails'>> & {
  generators?: Partial<GameState['generators']>;
  upgrades?: Partial<GameState['upgrades']>;
  achievements?: Record<string, boolean>;
  trails?: Partial<GameState['trails']>;
};

function state(partial: StateSeed = {}): GameState {
  const { generators, upgrades, achievements, trails, ...rest } = partial;
  return recalcDerived({
    ...INITIAL_STATE,
    ...rest,
    generators: { ...INITIAL_STATE.generators, ...generators },
    upgrades: { ...INITIAL_STATE.upgrades, ...upgrades },
    achievements: { ...INITIAL_STATE.achievements, ...achievements },
    trails: { ...INITIAL_STATE.trails, ...trails },
  });
}

const ALL_UPGRADES = Object.fromEntries(
  Object.keys(INITIAL_STATE.upgrades).map((k) => [k, true]),
) as unknown as GameState['upgrades'];

describe('próximo objetivo (faixa de orientação)', () => {
  it('jogo novo pede o primeiro toque e depois a primeira Gota de Chuva', () => {
    const fresh = state();
    expect(getNextGoal(fresh)).toMatchObject({ id: 'first_click', ready: false, progress: 0 });

    const clicked = state({ hasClicked: true, essence: 4 });
    const goal = getNextGoal(clicked);
    expect(goal.id).toBe('first_rain');
    expect(goal.title).toBe('Compre sua primeira Gota de Chuva');
    expect(goal.progress).toBeCloseTo(0.4, 6);
    expect(goal.detail).toContain('4 / 10');
  });

  it('segue os estágios e os primeiros geradores na ordem', () => {
    // chuva comprada, ainda em formação (10/30)
    const stage1 = getNextGoal(state({ hasClicked: true, totalEssence: 10, generators: { rain: 1 } }));
    expect(stage1).toMatchObject({ id: 'stage_1', title: 'Alcance o estágio Esfriando' });
    expect(stage1.progress).toBeCloseTo(10 / 30, 6);

    // Esfriando: primeira semente (50)
    const seedGoal = getNextGoal(
      state({ hasClicked: true, totalEssence: 30, essence: 20, generators: { rain: 1 } }),
    );
    expect(seedGoal.id).toBe('first_seed');
    expect(seedGoal.progress).toBeCloseTo(0.4, 6);

    // depois da semente, nenhum upgrade ainda → sugere o Toque de Vida (100)
    const upgradeGoal = getNextGoal(
      state({ hasClicked: true, totalEssence: 60, essence: 30, generators: { rain: 1, seed: 1 } }),
    );
    expect(upgradeGoal.id).toBe('upgrade_touch');
    expect(upgradeGoal.title).toBe('Compre o upgrade Toque de Vida');
    expect(upgradeGoal.progress).toBeCloseTo(0.3, 6);

    // com upgrade comprado, volta ao estágio Brotando (200)
    const stage2 = getNextGoal(
      state({
        hasClicked: true,
        totalEssence: 100,
        essence: 160,
        generators: { rain: 1, seed: 1 },
        upgrades: { touch: true },
      }),
    );
    expect(stage2).toMatchObject({ id: 'stage_2', title: 'Alcance o estágio Brotando' });
    expect(stage2.progress).toBeCloseTo(0.5, 6);

    // Brotando: primeira árvore (250)
    const treeGoal = getNextGoal(
      state({
        hasClicked: true,
        totalEssence: 200,
        essence: 100,
        generators: { rain: 1, seed: 1 },
        upgrades: { touch: true },
      }),
    );
    expect(treeGoal.id).toBe('first_tree');
    expect(treeGoal.progress).toBeCloseTo(100 / 250, 6);

    // Florescendo: primeiro ninho (1200)
    const birdGoal = getNextGoal(
      state({
        hasClicked: true,
        totalEssence: 1000,
        essence: 600,
        generators: { rain: 1, seed: 1, tree: 1 },
        upgrades: { touch: true },
      }),
    );
    expect(birdGoal.id).toBe('first_bird');
    expect(birdGoal.progress).toBeCloseTo(0.5, 6);

    // Mundo Vivo: primeira Cabana (6.000)
    const hutGoal = getNextGoal(
      state({
        hasClicked: true,
        totalEssence: 5000,
        essence: 3000,
        generators: { rain: 1, seed: 1, tree: 1, bird: 1 },
        upgrades: { touch: true },
      }),
    );
    expect(hutGoal.id).toBe('first_hut');
    expect(hutGoal.progress).toBeCloseTo(0.5, 6);
  });

  it('depois da primeira Cabana convida a Renascer (e mostra as sementes do próximo Renascer)', () => {
    const goal = getNextGoal(
      state({
        hasClicked: true,
        totalEssence: 6000,
        generators: { rain: 1, seed: 1, tree: 1, bird: 1, village: 1 },
        upgrades: { touch: true },
      }),
    );
    expect(goal).toMatchObject({ id: 'prestige', ready: true, progress: 1 });
    // 1º Renascer a 6.000: 10 × log10(6000/500) = 10 × 1,079 = 10 sementes
    expect(goal.title).toBe('Renasça o mundo: +10 Sementes de Luz');
  });

  it('em runs depois do primeiro Renascer guia Oficina → Templo → Mundo Radiante → novas construções → Renascer de novo', () => {
    const base = {
      hasClicked: true,
      prestigeCount: 1,
      totalEssence: 8000,
      essence: 6000,
      generators: { rain: 1, seed: 1, tree: 1, bird: 1, village: 1 },
      upgrades: { touch: true },
    };
    const workshopGoal = getNextGoal(state(base));
    expect(workshopGoal.id).toBe('first_workshop');
    expect(workshopGoal.title).toBe('Construa sua primeira Oficina');
    expect(workshopGoal.progress).toBeCloseTo(6000 / 30_000, 6);

    const templeGoal = getNextGoal(
      state({ ...base, generators: { ...base.generators, workshop: 1 }, essence: 90_000 }),
    );
    expect(templeGoal.id).toBe('first_temple');
    expect(templeGoal.title).toBe('Erga seu primeiro Templo');
    expect(templeGoal.progress).toBeCloseTo(0.5, 6);

    // depois do Templo, ainda em Mundo Vivo: precisa alcançar o Mundo Radiante (10M) para ver as novas construções
    const withTemple = { ...base, generators: { ...base.generators, workshop: 1, temple: 1 } };
    const stage5Goal = getNextGoal(state({ ...withTemple, totalEssence: 400_000 }));
    expect(stage5Goal).toMatchObject({ id: 'stage_5', title: 'Alcance o estágio Mundo Radiante' });
    expect(stage5Goal.progress).toBeCloseTo(0.04, 6);

    const obsGoal = getNextGoal(
      state({ ...withTemple, totalEssence: 10_000_000, essence: 1_000_000 }),
    );
    expect(obsGoal.id).toBe('first_observatory');
    expect(obsGoal.title).toBe('Construa seu primeiro Observatório');
    expect(obsGoal.progress).toBeCloseTo(1_000_000 / 1_600_000, 6);

    const fountainGoal = getNextGoal(
      state({
        ...withTemple,
        totalEssence: 12_000_000,
        essence: 6_000_000,
        generators: { ...withTemple.generators, observatory: 1 },
      }),
    );
    expect(fountainGoal.id).toBe('first_fountain');
    expect(fountainGoal.title).toBe('Inaugure a Fonte dos Desejos');
    expect(fountainGoal.progress).toBeCloseTo(6_000_000 / 30_000_000, 6);

    const portalGoal = getNextGoal(
      state({
        ...withTemple,
        totalEssence: 50_000_000,
        essence: 30_000_000,
        generators: { ...withTemple.generators, observatory: 1, fountain: 1 },
      }),
    );
    expect(portalGoal.id).toBe('first_portal');
    expect(portalGoal.title).toBe('Abra um Portal Estelar');
    expect(portalGoal.progress).toBeCloseTo(30_000_000 / 300_000_000, 6);

    // depois das três construções do Mundo Radiante, o objetivo vira o Mundo Estelar (100B)
    const toStellar = getNextGoal(
      state({
        ...withTemple,
        totalEssence: 400_000_000,
        essence: 0,
        generators: { ...withTemple.generators, observatory: 1, fountain: 1, portal: 1 },
        lightSeeds: 3,
      }),
    );
    expect(toStellar).toMatchObject({ id: 'stage_6', title: 'Alcance o estágio Mundo Estelar' });
    expect(toStellar.progress).toBeCloseTo(400_000_000 / 100_000_000_000, 6);

    const withRadiant = {
      ...withTemple,
      generators: { ...withTemple.generators, observatory: 1, fountain: 1, portal: 1 },
    };
    const rocketGoal = getNextGoal(state({ ...withRadiant, totalEssence: 1e11, essence: 4e9 }));
    expect(rocketGoal.id).toBe('first_rocket');
    expect(rocketGoal.title).toBe('Lance seu primeiro Foguete Semente');
    expect(rocketGoal.progress).toBeCloseTo(4e9 / 8e9, 6);

    const withRocket = { ...withRadiant, generators: { ...withRadiant.generators, rocket: 1 } };
    const stationGoal = getNextGoal(state({ ...withRocket, totalEssence: 1e11, essence: 75e9 }));
    expect(stationGoal.id).toBe('first_station');
    expect(stationGoal.title).toBe('Ponha uma Estação Orbital no céu');
    expect(stationGoal.progress).toBeCloseTo(75e9 / 150e9, 6);

    const withStation = { ...withRocket, generators: { ...withRocket.generators, station: 1 } };
    const beaconGoal = getNextGoal(state({ ...withStation, totalEssence: 1e11, essence: 1e12 }));
    expect(beaconGoal.id).toBe('first_beacon');
    expect(beaconGoal.title).toBe('Acenda um Farol Estelar');
    expect(beaconGoal.progress).toBeCloseTo(1e12 / 2e12, 6);

    // com a linha espacial completa, ainda em Mundo Estelar: precisa alcançar o Mundo Singular (10^24)
    const withBeacon = { ...withStation, generators: { ...withStation.generators, beacon: 1 } };
    const toSingular = getNextGoal(state({ ...withBeacon, totalEssence: 5e11, essence: 0 }));
    expect(toSingular).toMatchObject({ id: 'stage_7', title: 'Alcance o estágio Mundo Singular' });
    expect(toSingular.progress).toBeCloseTo(5e11 / 1e24, 6);

    const forgeGoal = getNextGoal(state({ ...withBeacon, totalEssence: 1e24, essence: 5e22 }));
    expect(forgeGoal.id).toBe('first_forge');
    expect(forgeGoal.title).toBe('Acenda uma Forja Estelar');
    expect(forgeGoal.progress).toBeCloseTo(5e22 / 1e23, 6);

    const withForge = { ...withBeacon, generators: { ...withBeacon.generators, forge: 1 } };
    const dysonGoal = getNextGoal(state({ ...withForge, totalEssence: 1e24, essence: 1e24 }));
    expect(dysonGoal.id).toBe('first_dyson');
    expect(dysonGoal.title).toBe('Monte um Manto Solar');
    expect(dysonGoal.progress).toBeCloseTo(1e24 / 2e24, 6);

    const withDyson = { ...withForge, generators: { ...withForge.generators, dyson: 1 } };
    const singularityGoal = getNextGoal(state({ ...withDyson, totalEssence: 1e24, essence: 2e25 }));
    expect(singularityGoal.id).toBe('first_singularity');
    expect(singularityGoal.title).toBe('Domestique uma Singularidade');
    expect(singularityGoal.progress).toBeCloseTo(2e25 / 4e25, 6);

    const allBuilt = { ...withDyson, generators: { ...withDyson.generators, singularity: 1 } };

    // Era 8: Mundo Infinito (10^36) e a linha infinita
    const toInfinity = getNextGoal(state({ ...allBuilt, totalEssence: 1e25, lightSeeds: 3 }));
    expect(toInfinity).toMatchObject({ id: 'stage_8', title: 'Alcance o estágio Mundo Infinito' });
    expect(toInfinity.progress).toBeCloseTo(1e25 / 1e36, 6);

    const quasarGoal = getNextGoal(state({ ...allBuilt, totalEssence: 1e36, essence: 1e35 }));
    expect(quasarGoal.id).toBe('first_quasar');
    expect(quasarGoal.title).toBe('Acenda um Núcleo de Quasar');
    expect(quasarGoal.progress).toBeCloseTo(1e35 / 2e35, 6);

    const withQuasar = { ...allBuilt, generators: { ...allBuilt.generators, quasar: 1 } };
    const nebulaGoal = getNextGoal(state({ ...withQuasar, totalEssence: 1e36, essence: 7.5e36 }));
    expect(nebulaGoal.id).toBe('first_nebula');
    expect(nebulaGoal.title).toBe('Monte um Berçário Estelar');
    expect(nebulaGoal.progress).toBeCloseTo(7.5e36 / 1.5e37, 6);

    const withNebula = { ...withQuasar, generators: { ...withQuasar.generators, nebula: 1 } };
    const infinityGoal = getNextGoal(state({ ...withNebula, totalEssence: 1e36, essence: 4e38 }));
    expect(infinityGoal.id).toBe('first_infinity');
    expect(infinityGoal.title).toBe('Plante uma Semente do Infinito');
    expect(infinityGoal.progress).toBeCloseTo(4e38 / 8e38, 6);

    const withInfinity = { ...withNebula, generators: { ...withNebula.generators, infinity: 1 } };

    // Era 9: Mundo dos Sonhos (10^50) e a linha onírica
    const toDream = getNextGoal(state({ ...withInfinity, totalEssence: 1e40, lightSeeds: 3 }));
    expect(toDream).toMatchObject({ id: 'stage_9', title: 'Alcance o estágio Mundo dos Sonhos' });
    expect(toDream.progress).toBeCloseTo(1e40 / 1e50, 6);

    const dreamGoal = getNextGoal(state({ ...withInfinity, totalEssence: 1e50, essence: 1e49 }));
    expect(dreamGoal.id).toBe('first_dream');
    expect(dreamGoal.title).toBe('Teça uma Nuvem de Sonhos');
    expect(dreamGoal.progress).toBeCloseTo(1e49 / 2e49, 6);

    const withDream = { ...withInfinity, generators: { ...withInfinity.generators, dream: 1 } };
    const starlightGoal = getNextGoal(state({ ...withDream, totalEssence: 1e50, essence: 7.5e50 }));
    expect(starlightGoal.id).toBe('first_starlight');
    expect(starlightGoal.title).toBe('Desperte uma Estrela Adormecida');
    expect(starlightGoal.progress).toBeCloseTo(7.5e50 / 1.5e51, 6);

    const withStarlight = { ...withDream, generators: { ...withDream.generators, starlight: 1 } };
    const heartGoal = getNextGoal(state({ ...withStarlight, totalEssence: 1e50, essence: 4e52 }));
    expect(heartGoal.id).toBe('first_heart');
    expect(heartGoal.title).toBe('Cultive o Coração do Cosmos');
    expect(heartGoal.progress).toBeCloseTo(4e52 / 8e52, 6);

    // com tudo construído (até o Coração do Cosmos), o próximo passo é Renascer de novo
    const allDream = { ...withStarlight, generators: { ...withStarlight.generators, heart: 1 } };
    const prestigeAgain = getNextGoal(state({ ...allDream, totalEssence: 1e52, lightSeeds: 3 }));
    // prestigeCount 1 → custo 1.000; 10 × log10(10^52 / 1.000) = 10 × 49 = 490
    expect(prestigeAgain).toMatchObject({ id: 'prestige', ready: true, progress: 1 });
    expect(prestigeAgain.title).toBe('Renasça o mundo: +490 Sementes de Luz');
  });

  it('sem sementes suficientes no ciclo, mostra o total exigido (cresce com o custo dobrado)', () => {
    // 161º ciclo (prestigeCount 160): custo 500 × 2^160 × 10^0,1 ≈ 9,2 × 10^50 > 10^50 (limiar do Mundo dos Sonhos)
    const base: StateSeed = {
      hasClicked: true,
      prestigeCount: 160,
      totalEssence: 1e50,
      essence: 0,
      generators: {
        rain: 1,
        seed: 1,
        tree: 1,
        bird: 1,
        village: 1,
        workshop: 1,
        temple: 1,
        observatory: 1,
        fountain: 1,
        portal: 1,
        rocket: 1,
        station: 1,
        beacon: 1,
        forge: 1,
        dyson: 1,
        singularity: 1,
        quasar: 1,
        nebula: 1,
        infinity: 1,
        dream: 1,
        starlight: 1,
        heart: 1,
      },
      upgrades: { touch: true },
    };
    const goal = getNextGoal(state(base));
    expect(goal.id).toBe('prestige_locked');
    expect(goal.ready).toBe(false);
    const requirement = getPrestigeRequirement(160);
    expect(requirement).toBeGreaterThan(1e50);
    expect(goal.progress).toBeCloseTo(1e50 / requirement, 6);
    expect(goal.detail).toBe(`${formatNumber(1e50)} / ${formatNumber(requirement)} de essência gerada nesta run`);

    const ready = getNextGoal(state({ ...base, totalEssence: requirement }));
    expect(ready.id).toBe('prestige');
    expect(ready.title).toBe('Renasça o mundo: +1 Semente de Luz');
  });

  it('depois de renascer, o ciclo recomeça pela primeira chuva', () => {
    const goal = getNextGoal(state({ hasClicked: true, prestigeCount: 1, lightSeeds: 3 }));
    expect(goal.id).toBe('first_rain');
  });

  it('pula a sugestão de upgrade quando todos os upgrades já foram comprados', () => {
    const goal = getNextGoal(
      state({
        hasClicked: true,
        totalEssence: 50,
        essence: 10,
        generators: { rain: 1, seed: 1 },
        upgrades: ALL_UPGRADES,
      }),
    );
    expect(goal.id).toBe('stage_2');
  });

  it('progresso fica limitado a 0..1 e nunca é NaN; objetivo de compra fica "pronto" quando dá para pagar', () => {
    const rich = getNextGoal(
      state({ hasClicked: true, totalEssence: 5000, essence: 10_000_000, generators: { rain: 1, seed: 1, tree: 1, bird: 1 } }),
    );
    expect(rich.id).toBe('first_hut');
    expect(rich.progress).toBe(1);
    expect(rich.ready).toBe(true);

    const almost = getNextGoal(
      state({ hasClicked: true, totalEssence: 5000, essence: 5000, generators: { rain: 1, seed: 1, tree: 1, bird: 1 } }),
    );
    expect(almost.id).toBe('first_hut');
    expect(almost.ready).toBe(false);
    expect(almost.progress).toBeLessThan(1);

    const weird = getNextGoal(state({ hasClicked: true, essence: -50 }));
    expect(weird.progress).toBe(0);
    expect(weird.ready).toBe(false);
    expect(Number.isFinite(weird.progress)).toBe(true);
  });
});

describe('texto do limite offline', () => {
  it('mostra horas (8h base, 24h com o Cálice da Lua)', () => {
    expect(formatOfflineCap(8 * 3600)).toBe('8h');
    expect(formatOfflineCap(24 * 3600)).toBe('24h');
  });
});
