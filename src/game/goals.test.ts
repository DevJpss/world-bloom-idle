import { describe, expect, it } from 'vitest';
import { formatOfflineCap, getNextGoal } from './goals';
import { INITIAL_STATE, recalcDerived } from './logic';
import type { GameState } from './types';

type StateSeed = Partial<Omit<GameState, 'generators' | 'upgrades' | 'achievements'>> & {
  generators?: Partial<GameState['generators']>;
  upgrades?: Partial<GameState['upgrades']>;
  achievements?: Partial<GameState['achievements']>;
};

function state(partial: StateSeed = {}): GameState {
  const { generators, upgrades, achievements, ...rest } = partial;
  return recalcDerived({
    ...INITIAL_STATE,
    ...rest,
    generators: { ...INITIAL_STATE.generators, ...generators },
    upgrades: { ...INITIAL_STATE.upgrades, ...upgrades },
    achievements: { ...INITIAL_STATE.achievements, ...achievements },
  });
}

const ALL_UPGRADES = Object.fromEntries(
  Object.keys(INITIAL_STATE.upgrades).map((k) => [k, true]),
) as GameState['upgrades'];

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
    expect(goal.title).toBe('Renasça o mundo: +3 Sementes de Luz');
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

    const prestigeAgain = getNextGoal(
      state({
        ...withTemple,
        totalEssence: 400_000_000,
        generators: { ...withTemple.generators, observatory: 1, fountain: 1, portal: 1 },
        lightSeeds: 3,
      }),
    );
    // com prestigeCount 1 o custo dobrou: floor(sqrt(400000000 / (500 * 2))) = floor(sqrt(400000)) = 632
    expect(prestigeAgain).toMatchObject({ id: 'prestige', ready: true, progress: 1 });
    expect(prestigeAgain.title).toBe('Renasça o mundo: +632 Sementes de Luz');
  });

  it('sem sementes suficientes no ciclo, mostra o total exigido (dobra a cada Renascer)', () => {
    // 16º Renascer (prestigeCount 15): custo = 500 × 2^15 = 16.384.000 > 12M
    const base: StateSeed = {
      hasClicked: true,
      prestigeCount: 15,
      totalEssence: 12_000_000,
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
      },
      upgrades: { touch: true },
    };
    const goal = getNextGoal(state(base));
    expect(goal.id).toBe('prestige_locked');
    expect(goal.ready).toBe(false);
    expect(goal.progress).toBeCloseTo(12_000_000 / 16_384_000, 6);
    expect(goal.detail).toBe('12.0M / 16.4M de essência gerada nesta run');

    const ready = getNextGoal(state({ ...base, totalEssence: 16_384_000 }));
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
