import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSave,
  loadGame,
  migrateSaveData,
  OFFLINE_CAP_SECONDS,
  saveGame,
  SAVE_BACKUP_KEY,
  SAVE_KEY,
  SAVE_VERSION,
  type SaveData,
} from './save';
import { applyAchievements, countUnlockedAchievements, INITIAL_STATE, recalcDerived } from './logic';
import type { GameState } from './types';

function createStorage(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => map.clear(),
    key: () => null,
    get length() {
      return map.size;
    },
  };
}

function makeState(partial: Partial<GameState> = {}): GameState {
  return {
    ...INITIAL_STATE,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    ...partial,
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage());
});

describe('save/load', () => {
  it('sem save: começa do estado inicial', () => {
    const result = loadGame();
    expect(result.state.essence).toBe(0);
    expect(result.offline).toBeNull();
  });

  it('salva e recupera o progresso com produção offline', () => {
    const base = recalcDerived(
      makeState({
        essence: 123.4,
        totalEssence: 500,
        hasClicked: true,
        generators: { ...INITIAL_STATE.generators, rain: 3, seed: 1 },
        upgrades: { ...INITIAL_STATE.upgrades, touch: true },
      }),
    );
    // eco da época (total 500 = Brotando, era 2): chuva (era 0) ×1,5 e semente (era 1) ×1,25
    // produção: 3×0,1×1,5 + 1×0,5×1,25 = 0,45 + 0,625 = 1,075/s
    const savedAt = 1_000_000;
    saveGame(base, savedAt);
    const loaded = loadGame(savedAt + 2_000_000); // 2000s depois
    expect(loaded.state.generators.rain).toBe(3);
    expect(loaded.state.generators.seed).toBe(1);
    expect(loaded.state.upgrades.touch).toBe(true);
    expect(loaded.offline).not.toBeNull();
    expect(loaded.offline!.seconds).toBeCloseTo(2000, 3);
    expect(loaded.offline!.gained).toBeCloseTo(2150, 3);
    expect(loaded.offline!.capped).toBe(false);
    expect(loaded.state.essence).toBeCloseTo(123.4 + 2150, 3);
    expect(loaded.state.totalEssence).toBeCloseTo(500 + 2150, 3);
    // clique acompanha a produção (2 × [1 + 8% da produção/s]) e as conquistas aplicadas no load
    expect(loaded.state.essencePerClick).toBeCloseTo(
      2 * (1 + 0.08 * loaded.state.essencePerSecond),
      6,
    );
  });

  it('persiste sementes de luz, prestígio, conquistas e cabanas', () => {
    const base = recalcDerived(
      makeState({
        essence: 10,
        totalEssence: 100,
        lightSeeds: 7,
        prestigeCount: 2,
        playTimeSeconds: 123.5,
        runTimeSeconds: 45.25,
        eventsSeen: 9,
        generators: { ...INITIAL_STATE.generators, village: 2, workshop: 1, temple: 1 },
        achievements: { ...INITIAL_STATE.achievements, village: true, first_hut: true },
      }),
    );
    saveGame(base, 1000);
    const loaded = loadGame(1000 + 2000);
    expect(loaded.state.lightSeeds).toBe(7);
    expect(loaded.state.prestigeCount).toBe(2);
    expect(loaded.state.playTimeSeconds).toBeCloseTo(123.5, 6);
    expect(loaded.state.runTimeSeconds).toBeCloseTo(45.25, 6);
    expect(loaded.state.eventsSeen).toBe(9);
    expect(loaded.state.generators.village).toBe(2);
    expect(loaded.state.generators.workshop).toBe(1);
    expect(loaded.state.generators.temple).toBe(1);
    expect(loaded.state.buffKind).toBeNull();
    expect(loaded.state.buffTime).toBe(0);
    expect(loaded.state.achievements.village).toBe(true);
    expect(loaded.state.achievements.first_hut).toBe(true);
    expect(loaded.state.achievements.garden).toBe(false);
  });

  it('sanitiza campos novos ausentes ou inválidos em saves antigos', () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 100,
        state: {
          essence: 5,
          totalEssence: 10,
          generators: { rain: 1 },
          lightSeeds: -4,
          prestigeCount: 'muitos',
          achievements: { village: 'sim' },
        },
      }),
    );
    const loaded = loadGame(1000);
    expect(loaded.state.lightSeeds).toBe(0);
    expect(loaded.state.prestigeCount).toBe(0);
    expect(loaded.state.generators.village).toBe(0);
    expect(loaded.state.achievements.village).toBe(false);
    expect(Object.keys(loaded.state.achievements).length).toBeGreaterThan(10);
  });

  it('respeita o limite de 8h de ganho offline', () => {
    const state = recalcDerived(
      makeState({ generators: { ...INITIAL_STATE.generators, tree: 1 } }), // 2/s
    );
    const savedAt = 10_000;
    saveGame(state, savedAt);

    const heavilyLate = savedAt + (OFFLINE_CAP_SECONDS + 3600) * 1000;
    const loaded = loadGame(heavilyLate);
    expect(loaded.offline).not.toBeNull();
    expect(loaded.offline!.capped).toBe(true);
    expect(loaded.offline!.capSeconds).toBe(OFFLINE_CAP_SECONDS);
    expect(loaded.offline!.gained).toBeCloseTo(2 * OFFLINE_CAP_SECONDS, 3);
  });

  it('Cálice da Lua amplia o limite offline para 24h e informa o teto usado', () => {
    const state = recalcDerived(
      makeState({
        generators: { ...INITIAL_STATE.generators, tree: 1 }, // 2/s
        upgrades: { ...INITIAL_STATE.upgrades, cup: true },
      }),
    );
    saveGame(state, 10_000);

    // 12h fora: ainda dentro do limite de 24h → recebe tudo, sem teto
    const twelveHours = loadGame(10_000 + 12 * 3600 * 1000);
    expect(twelveHours.offline).not.toBeNull();
    expect(twelveHours.offline!.capped).toBe(false);
    expect(twelveHours.offline!.capSeconds).toBe(24 * 3600);
    expect(twelveHours.offline!.gained).toBeCloseTo(2 * 12 * 3600, 3);

    // 30h fora: corta em 24h
    const thirtyHours = loadGame(10_000 + 30 * 3600 * 1000);
    expect(thirtyHours.offline!.capped).toBe(true);
    expect(thirtyHours.offline!.capSeconds).toBe(24 * 3600);
    expect(thirtyHours.offline!.gained).toBeCloseTo(2 * 24 * 3600, 3);
  });

  it('não dá bônus offline em recargas rápidas', () => {
    const state = recalcDerived(makeState({ generators: { ...INITIAL_STATE.generators, bird: 1 } }));
    const savedAt = 50_000;
    saveGame(state, savedAt);
    const loaded = loadGame(savedAt + 2000); // 2s < mínimo de 5s
    expect(loaded.offline).toBeNull();
    expect(loaded.state.essence).toBe(0);
  });

  it('save corrompido sem backup não quebra o jogo e avisa que não recuperou', () => {
    localStorage.setItem(SAVE_KEY, '{oops');
    const result = loadGame();
    expect(result.state.essence).toBe(0);
    expect(result.offline).toBeNull();
    expect(result.recovered).toBe(false);
    expect(result.blockedByNewerVersion).toBe(false);
  });

  it('guarda o save principal anterior como backup e recupera se o principal corromper', () => {
    const first = recalcDerived(
      makeState({
        essence: 100,
        totalEssence: 100,
        hasClicked: true,
        generators: { ...INITIAL_STATE.generators, rain: 2 }, // 0.2/s
      }),
    );
    saveGame(first, 10_000);
    expect(localStorage.getItem(SAVE_BACKUP_KEY)).toBeNull();

    const second = recalcDerived(
      makeState({ essence: 500, totalEssence: 500, hasClicked: true, totalClicks: 9 }),
    );
    saveGame(second, 20_000);
    // o backup agora é o primeiro save, ainda válido
    expect(localStorage.getItem(SAVE_BACKUP_KEY)).toContain('"essence":100');

    localStorage.setItem(SAVE_KEY, '{"version":1,"savedAt":20000,"state":{"ess'); // truncado
    const loaded = loadGame(21_000);
    expect(loaded.recovered).toBe(true);
    expect(loaded.blockedByNewerVersion).toBe(false);
    expect(loaded.state.totalClicks).toBe(0);
    expect(loaded.state.generators.rain).toBe(2);
    // offline calculado a partir do savedAt do backup; total 100 = Esfriando (era 1):
    // chuva (era 0) ganha eco ×1,25 → 2×0,1×1,25 = 0,25/s × 11s = 2,75
    expect(loaded.offline).not.toBeNull();
    expect(loaded.offline!.seconds).toBeCloseTo(11, 3);
    expect(loaded.offline!.gained).toBeCloseTo(2.75, 6);
    expect(loaded.state.essence).toBeCloseTo(102.75, 6);
  });

  it('um save principal corrompido nunca sobrescreve o backup bom', () => {
    const first = recalcDerived(makeState({ essence: 100, totalEssence: 100, hasClicked: true }));
    saveGame(first, 10_000);
    const second = recalcDerived(makeState({ essence: 200, totalEssence: 200, hasClicked: true }));
    saveGame(second, 20_000);
    const goodBackup = localStorage.getItem(SAVE_BACKUP_KEY);
    expect(goodBackup).toContain('"essence":100');

    localStorage.setItem(SAVE_KEY, '{corrompido');
    // autosave depois de recuperar: grava o principal de novo, mas mantém o backup bom
    saveGame(first, 30_000);
    expect(localStorage.getItem(SAVE_BACKUP_KEY)).toBe(goodBackup);
    expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).state.essence).toBe(100);

    // e o principal reparado volta a ser rotacionado normalmente no próximo save
    saveGame(second, 40_000);
    expect(localStorage.getItem(SAVE_BACKUP_KEY)).toContain('"essence":100');
    localStorage.setItem(SAVE_KEY, '"não é um save"');
    const loaded = loadGame(40_000);
    expect(loaded.recovered).toBe(true);
    expect(loaded.state.essence).toBe(100);
  });

  it('save de uma versão mais nova é recusado (não carrega pela metade nem deixa sobrescrever)', () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: SAVE_VERSION + 1,
        savedAt: 100,
        state: { essence: 999, totalEssence: 999, hasClicked: true },
      }),
    );
    const result = loadGame(200_000);
    expect(result.state.essence).toBe(0);
    expect(result.blockedByNewerVersion).toBe(true);
    expect(result.recovered).toBe(false);
    expect(result.offline).toBeNull();
  });

  it('save principal de versão mais nova bloqueia mesmo se houver backup antigo', () => {
    saveGame(recalcDerived(makeState({ essence: 77, totalEssence: 77, hasClicked: true })), 1000);
    saveGame(recalcDerived(makeState({ essence: 88, totalEssence: 88, hasClicked: true })), 2000);
    expect(localStorage.getItem(SAVE_BACKUP_KEY)).toContain('"essence":77');
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION + 1, savedAt: 3000, state: {} }));
    const result = loadGame(10_000);
    expect(result.state.essence).toBe(0);
    expect(result.blockedByNewerVersion).toBe(true);
    expect(result.recovered).toBe(false);
  });

  it('backup de versão mais nova também bloqueia o jogo', () => {
    localStorage.setItem(SAVE_KEY, '{quebrado');
    localStorage.setItem(
      SAVE_BACKUP_KEY,
      JSON.stringify({ version: SAVE_VERSION + 1, savedAt: 100, state: { essence: 999 } }),
    );
    const result = loadGame(10_000);
    expect(result.state.essence).toBe(0);
    expect(result.blockedByNewerVersion).toBe(true);
    expect(result.recovered).toBe(false);
  });

  it('save antigo sem campo version carrega como v1', () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ savedAt: 100, state: { essence: 42, totalEssence: 50, hasClicked: true } }),
    );
    const result = loadGame(2000);
    expect(result.recovered).toBe(false);
    expect(result.blockedByNewerVersion).toBe(false);
    expect(result.state.essence).toBe(42);
  });

  it('migrateSaveData encadeia migrações e recusa caminho faltando ou versão mais nova', () => {
    const raw: SaveData = {
      version: 1,
      savedAt: 100,
      state: {
        // (o teste acima já usa o formato completo)
        essence: 10,
        totalEssence: 10,
        lifetimeEssence: 10,
        hasClicked: true,
        totalClicks: 0,
        playTimeSeconds: 0,
        runTimeSeconds: 0,
        eventsSeen: 0,
        eventFlags: { ...INITIAL_STATE.eventFlags },
        lightSeeds: 0,
        totalLightSeeds: 0,
        seedUpgrades: { ...INITIAL_STATE.seedUpgrades },
        prestigeCount: 0,
        generators: { ...INITIAL_STATE.generators },
        upgrades: { ...INITIAL_STATE.upgrades },
        trails: { ...INITIAL_STATE.trails },
        achievements: { ...INITIAL_STATE.achievements },
        contractsDone: 0,
        missionsDay: '',
        missions: [],
        missionStreak: 0,
        missionLastCompleteDay: '',
        missionsClaimedTotal: 0,
      },
    };
    const migrations = {
      1: (d: SaveData) => ({
        ...d,
        state: { ...d.state, lightSeeds: d.state.lightSeeds + 1 },
      }),
      2: (d: SaveData) => ({
        ...d,
        state: { ...d.state, eventsSeen: 5 },
      }),
    };
    const migrated = migrateSaveData(raw, 3, migrations);
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(3);
    expect(migrated!.state.lightSeeds).toBe(1);
    expect(migrated!.state.eventsSeen).toBe(5);

    // não muda o objeto original
    expect(raw.version).toBe(1);
    expect(raw.state.lightSeeds).toBe(0);

    // falta a migração 2 → 3
    expect(migrateSaveData(raw, 3, { 1: migrations[1] })).toBeNull();
    // nunca rebaixa um save mais novo
    expect(migrateSaveData({ ...raw, version: 3 }, 2, migrations)).toBeNull();
    // sem migrações e já na versão alvo: devolve igual
    expect(migrateSaveData(raw, 1, {} )).toEqual(raw);
  });

  it('clearSave apaga o save principal e o backup', () => {
    saveGame(makeState({ essence: 5 }), 123);
    saveGame(makeState({ essence: 6 }), 124);
    expect(localStorage.getItem(SAVE_BACKUP_KEY)).not.toBeNull();
    clearSave();
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    expect(localStorage.getItem(SAVE_BACKUP_KEY)).toBeNull();
  });

  it('save antigo com só os 4 upgrades antigos carrega com os novos desligados', () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 100,
        state: {
          essence: 500,
          totalEssence: 500,
          hasClicked: true,
          generators: { rain: 3 },
          upgrades: { touch: true, cloud: true, fertilizer: false, song: true },
        },
      }),
    );
    const loaded = loadGame(100 + 2000); // 2s < mínimo offline, não credita nada
    expect(loaded.state.upgrades.touch).toBe(true);
    expect(loaded.state.upgrades.song).toBe(true);
    expect(loaded.state.upgrades.roots).toBe(false);
    expect(loaded.state.upgrades.pulse).toBe(false);
    expect(loaded.state.upgrades.melody).toBe(false);
    expect(loaded.state.upgrades.symphony).toBe(false);
    expect(loaded.state.upgrades.hearth).toBe(false);
    expect(loaded.state.upgrades.cup).toBe(false);
    expect(loaded.state.upgrades.tools).toBe(false);
    expect(loaded.state.upgrades.faith).toBe(false);
    expect(loaded.state.upgrades.heart).toBe(false);
  });

  it('persiste os upgrades novos (Pulso Firme, Cálice da Lua, Raízes...)', () => {
    const state = recalcDerived(
      makeState({
        essence: 10,
        upgrades: { ...INITIAL_STATE.upgrades, pulse: true, cup: true, roots: true },
      }),
    );
    saveGame(state, 1000);
    const loaded = loadGame(1000 + 2000);
    expect(loaded.state.upgrades.pulse).toBe(true);
    expect(loaded.state.upgrades.cup).toBe(true);
    expect(loaded.state.upgrades.roots).toBe(true);
    expect(loaded.state.upgrades.melody).toBe(false);
  });

  it('save antigo (sem hasClicked) com progresso não repete o tutorial', () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 100,
        state: {
          essence: 50,
          totalEssence: 120,
          generators: { rain: 2, seed: 0, tree: 0, bird: 0 },
          upgrades: { touch: false, cloud: false, fertilizer: false, song: false },
        },
      }),
    );
    const result = loadGame(100 + 5000);
    expect(result.state.hasClicked).toBe(true);
  });

  it('persiste trilhas e contratos; save antigo sem esses campos ganha trilhas zeradas e níveis limitados ao teto', () => {
    const state = recalcDerived(
      makeState({
        essence: 10,
        totalEssence: 1e24,
        trails: { ...INITIAL_STATE.trails, gen_rain: 3, global: 2, click: 999 },
        contractsDone: 7,
      }),
    );
    saveGame(state, 1000);
    const loaded = loadGame(1000 + 1000);
    expect(loaded.state.trails.gen_rain).toBe(3);
    expect(loaded.state.trails.global).toBe(2);
    // acima do máximo da trilha é limitado ao teto (click tem 7 níveis)
    expect(loaded.state.trails.click).toBe(7);
    expect(loaded.state.contractsDone).toBe(7);

    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 100,
        state: {
          essence: 5,
          totalEssence: 10,
          generators: { rain: 1 },
          trails: { gen_rain: 'muitos', global: -2 },
          contractsDone: -4,
        },
      }),
    );
    const old = loadGame(200);
    expect(old.state.trails.gen_rain).toBe(0);
    expect(old.state.trails.global).toBe(0);
    expect(old.state.contractsDone).toBe(0);
    expect(Object.keys(old.state.trails).length).toBeGreaterThan(20);
  });

  it('persiste o total de Sementes de Luz e as relíquias permanentes (gastar não reduz o total)', () => {
    const seedUpgrades = {
      ...INITIAL_STATE.seedUpgrades,
      steward_extra: 2,
      titan_touch: 1,
      eternal_root: 3,
      light_harvest: 2,
      deep_dream: 1,
    };
    const state = applyAchievements(
      recalcDerived(
        makeState({
          essence: 10,
          totalEssence: 20, // era 0 (sem Eco da Época): produção base 1/s × sementes × Raiz Eterna
          lightSeeds: 30,
          totalLightSeeds: 500,
          seedUpgrades,
          // bônus passivo usa o total (500): 1 + 0,02 × 500 = x11, e Raiz Eterna 3 = x1,3
          generators: { ...INITIAL_STATE.generators, rain: 10 }, // 1/s base
        }),
      ),
    );
    // conquistas de sementes liberadas (+%) já entram no estado salvo, não mudam no load
    expect(state.lifetimeEssence).toBeDefined();
    // produção: 1/s base × sementes (total 500 → ×11) × Raiz Eterna 3 (×1,3) × conquistas liberadas
    const achMult = 1 + 0.01 * countUnlockedAchievements(state.achievements);
    const expectedEps = 11 * 1.3 * achMult;
    expect(state.essencePerSecond).toBeCloseTo(expectedEps, 8);
    saveGame(state, 1000);
    const loaded = loadGame(1000 + 1000);
    expect(loaded.state.lightSeeds).toBe(30);
    expect(loaded.state.totalLightSeeds).toBe(500);
    expect(loaded.state.seedUpgrades).toEqual(seedUpgrades);
    // a produção recalculada no load mantém o bônus do total e a Raiz Eterna
    expect(loaded.state.essencePerSecond).toBeCloseTo(expectedEps, 8);
  });

  it('save antigo sem totalLightSeeds/seedUpgrades: total = saldo, relíquias zeradas; níveis limitados ao teto', () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 100,
        state: { essence: 5, totalEssence: 10, generators: { rain: 1 }, lightSeeds: 120 },
      }),
    );
    const old = loadGame(200);
    expect(old.state.lightSeeds).toBe(120);
    expect(old.state.totalLightSeeds).toBe(120);
    expect(old.state.seedUpgrades).toEqual(INITIAL_STATE.seedUpgrades);

    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 100,
        state: {
          essence: 5,
          totalEssence: 10,
          generators: { rain: 1 },
          lightSeeds: 40,
          totalLightSeeds: 10, // menor que o saldo: nunca reduz o bônus
          seedUpgrades: { steward_extra: 99, titan_touch: -3, eternal_root: 'muitos', deep_dream: 2.9, desconhecido: 5 },
        },
      }),
    );
    const loaded = loadGame(200);
    expect(loaded.state.lightSeeds).toBe(40);
    expect(loaded.state.totalLightSeeds).toBe(40);
    expect(loaded.state.seedUpgrades.steward_extra).toBe(5); // máximo
    expect(loaded.state.seedUpgrades.titan_touch).toBe(0);
    expect(loaded.state.seedUpgrades.eternal_root).toBe(0);
    expect(loaded.state.seedUpgrades.deep_dream).toBe(2);
    expect(Object.keys(loaded.state.seedUpgrades).sort()).toEqual(Object.keys(INITIAL_STATE.seedUpgrades).sort());
  });

  it('Sonho Profundo aumenta o limite offline no loadGame (até 20h com o Cálice da Lua)', () => {
    const state = recalcDerived(
      makeState({
        generators: { ...INITIAL_STATE.generators, tree: 1 }, // 2/s
        upgrades: { ...INITIAL_STATE.upgrades, cup: true }, // 24h
        seedUpgrades: { ...INITIAL_STATE.seedUpgrades, deep_dream: 3 }, // +12h → 36h
      }),
    );
    saveGame(state, 10_000);
    const capSeconds = 24 * 3600 + 12 * 3600;
    const late = loadGame(10_000 + 30 * 3600 * 1000); // 30h < 36h: recebe tudo
    expect(late.offline).not.toBeNull();
    expect(late.offline!.capped).toBe(false);
    expect(late.offline!.capSeconds).toBe(capSeconds);
    expect(late.offline!.gained).toBeCloseTo(2 * 30 * 3600, 3);
    const tooLate = loadGame(10_000 + 50 * 3600 * 1000); // corta em 36h
    expect(tooLate.offline!.capped).toBe(true);
    expect(tooLate.offline!.capSeconds).toBe(capSeconds);
    expect(tooLate.offline!.gained).toBeCloseTo(2 * 36 * 3600, 3);
  });

  it('persiste eventFlags por tipo de evento e sanitiza lixo em saves antigos', () => {
    const flags = { meteor: 3, shooting: 1, eclipse: 2, aurora: 4, comet: 5, supernova: 6 };
    saveGame(makeState({ eventFlags: flags }), 1000);
    const loaded = loadGame(1000 + 1000);
    expect(loaded.state.eventFlags).toEqual(flags);

    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 100,
        state: {
          essence: 5,
          totalEssence: 10,
          generators: { rain: 1 },
          eventFlags: { meteor: 2, comet: -3, aurora: 'x' },
        },
      }),
    );
    const old = loadGame(200);
    expect(old.state.eventFlags).toEqual({ meteor: 2, shooting: 0, eclipse: 0, aurora: 0, comet: 0, supernova: 0 });
  });

  it('persiste missões diárias, sequência e total resgatado; save antigo ganha campos vazios', () => {
    const state = makeState({
      missionsDay: '2026-12-25',
      missions: [
        { id: 'clicks', target: 120, baseline: 40, claimed: false },
        { id: 'essence', target: 150, baseline: 0, claimed: true },
        { id: 'events', target: 2, baseline: 3, claimed: false },
      ],
      missionStreak: 4,
      missionLastCompleteDay: '2026-12-24',
      missionsClaimedTotal: 17,
    });
    saveGame(state, 1000);
    const loaded = loadGame(1000 + 1000);
    expect(loaded.state.missionsDay).toBe('2026-12-25');
    expect(loaded.state.missions).toEqual(state.missions);
    expect(loaded.state.missionStreak).toBe(4);
    expect(loaded.state.missionLastCompleteDay).toBe('2026-12-24');
    expect(loaded.state.missionsClaimedTotal).toBe(17);

    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 100,
        state: {
          essence: 5,
          totalEssence: 10,
          generators: { rain: 1 },
          missionsDay: 'ontem',
          missions: [
            { id: 'clicks', target: 'muitos', baseline: -5, claimed: 'sim' },
            { id: 'voar', target: 10, baseline: 0, claimed: false },
            { id: 'events', target: 3, baseline: 2, claimed: true },
            { id: 'events', target: 9, baseline: 0, claimed: false },
          ],
          missionStreak: -3,
          missionLastCompleteDay: '2026-13-99',
          missionsClaimedTotal: 'x',
        },
      }),
    );
    const old = loadGame(200);
    expect(old.state.missionsDay).toBe('');
    expect(old.state.missions).toEqual([
      { id: 'clicks', target: 1, baseline: 0, claimed: false },
      { id: 'events', target: 3, baseline: 2, claimed: true },
    ]);
    expect(old.state.missionStreak).toBe(0);
    expect(old.state.missionLastCompleteDay).toBe('');
    expect(old.state.missionsClaimedTotal).toBe(0);
  });
});
