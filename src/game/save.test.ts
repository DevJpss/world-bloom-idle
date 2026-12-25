import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSave, loadGame, OFFLINE_CAP_SECONDS, saveGame, SAVE_KEY } from './save';
import { INITIAL_STATE, recalcDerived } from './logic';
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
    // produção: rain 3*0.1 + seed 1*0.5 = 0.8/s
    const savedAt = 1_000_000;
    saveGame(base, savedAt);

    const loaded = loadGame(savedAt + 2_000_000); // 2000s depois
    expect(loaded.state.generators.rain).toBe(3);
    expect(loaded.state.generators.seed).toBe(1);
    expect(loaded.state.upgrades.touch).toBe(true);
    expect(loaded.offline).not.toBeNull();
    expect(loaded.offline!.seconds).toBeCloseTo(2000, 3);
    expect(loaded.offline!.gained).toBeCloseTo(1600, 3);
    expect(loaded.offline!.capped).toBe(false);
    expect(loaded.state.essence).toBeCloseTo(123.4 + 1600, 3);
    expect(loaded.state.totalEssence).toBeCloseTo(500 + 1600, 3);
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
    expect(loaded.offline!.gained).toBeCloseTo(2 * OFFLINE_CAP_SECONDS, 3);
  });

  it('não dá bônus offline em recargas rápidas', () => {
    const state = recalcDerived(makeState({ generators: { ...INITIAL_STATE.generators, bird: 1 } }));
    const savedAt = 50_000;
    saveGame(state, savedAt);
    const loaded = loadGame(savedAt + 2000); // 2s < mínimo de 5s
    expect(loaded.offline).toBeNull();
    expect(loaded.state.essence).toBe(0);
  });

  it('save corrompido não quebra o jogo', () => {
    localStorage.setItem(SAVE_KEY, '{oops');
    const result = loadGame();
    expect(result.state.essence).toBe(0);
    expect(result.offline).toBeNull();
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

  it('clearSave apaga o save', () => {
    saveGame(makeState({ essence: 5 }), 123);
    clearSave();
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });
});
