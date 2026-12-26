import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clampMaxEraReached,
  countUnlockedPostcards,
  ERA_POSTCARD_COUNT,
  ERA_POSTCARDS,
  getNextLockedPostcard,
  getPostcard,
  isPostcardUnlocked,
} from './postcards';
import {
  INITIAL_STATE,
  MAX_STAGE_LEVEL,
  prestige,
  recalcDerived,
  STAGE_NAMES,
  STAGE_THEME_NAMES,
  STAGE_THRESHOLDS,
} from './logic';
import { loadGame, saveGame } from './save';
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
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    get length() {
      return map.size;
    },
  };
}

function makeState(partial: Partial<GameState> = {}): GameState {
  return recalcDerived({
    ...INITIAL_STATE,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    trails: { ...INITIAL_STATE.trails },
    seedUpgrades: { ...INITIAL_STATE.seedUpgrades },
    ...partial,
  });
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage());
});

describe('Álbum de Eras — postais (postcards.ts)', () => {
  it('tem um postal por era, com nome e tema iguais aos do jogo', () => {
    expect(ERA_POSTCARD_COUNT).toBe(10);
    expect(ERA_POSTCARDS).toHaveLength(STAGE_NAMES.length);
    const titles = new Set(ERA_POSTCARDS.map((p) => p.title));
    expect(titles.size).toBe(ERA_POSTCARDS.length);
    for (let stage = 0; stage <= MAX_STAGE_LEVEL; stage++) {
      const p = ERA_POSTCARDS[stage];
      expect(p.stage).toBe(stage);
      expect(p.name).toBe(STAGE_NAMES[stage]);
      expect(p.theme).toBe(STAGE_THEME_NAMES[stage]);
      expect(p.title.length).toBeGreaterThan(3);
      expect(p.blurb.length).toBeGreaterThan(20);
    }
  });

  it('destrava pelo maior número de era alcançado (a Era 0 conta desde o início)', () => {
    expect(isPostcardUnlocked(0, 0)).toBe(true);
    expect(isPostcardUnlocked(1, 0)).toBe(false);
    expect(isPostcardUnlocked(3, 5)).toBe(true);
    expect(isPostcardUnlocked(6, 5)).toBe(false);
    expect(countUnlockedPostcards(0)).toBe(1);
    expect(countUnlockedPostcards(5)).toBe(6);
    expect(countUnlockedPostcards(9)).toBe(10);
    expect(countUnlockedPostcards(99)).toBe(10);
    expect(getNextLockedPostcard(0)).toEqual(ERA_POSTCARDS[1]);
    expect(getNextLockedPostcard(8)).toEqual(ERA_POSTCARDS[9]);
    expect(getNextLockedPostcard(9)).toBeNull();
    expect(getPostcard(9)?.title).toBe('O Sonho do Cosmos');
    expect(getPostcard(42)?.stage).toBe(MAX_STAGE_LEVEL);
  });

  it('clampMaxEraReached sanitiza lixo, negativos e números altos', () => {
    expect(clampMaxEraReached(undefined)).toBe(0);
    expect(clampMaxEraReached(null)).toBe(0);
    expect(clampMaxEraReached('x')).toBe(0);
    expect(clampMaxEraReached(Number.NaN)).toBe(0);
    expect(clampMaxEraReached(-3)).toBe(0);
    expect(clampMaxEraReached(4.9)).toBe(4);
    expect(clampMaxEraReached('7')).toBe(7);
    expect(clampMaxEraReached(999)).toBe(MAX_STAGE_LEVEL);
  });

  it('recalcDerived sobe maxEraReached com a era atual e nunca deixa diminuir', () => {
    const era4 = recalcDerived(makeState({ totalEssence: STAGE_THRESHOLDS[4] }));
    expect(era4.maxEraReached).toBe(4);
    // volta a essência da run para zero (como num Renascer): a era alcançada continua registrada
    const afterReset = recalcDerived({ ...era4, totalEssence: 0, maxEraReached: 4 });
    expect(afterReset.maxEraReached).toBe(4);
    // estado antigo sem o campo (undefined) se comporta como 0 + era atual
    const legacy = recalcDerived({ ...makeState({ totalEssence: 0 }), maxEraReached: undefined } as unknown as GameState);
    expect(legacy.maxEraReached).toBe(0);
  });

  it('prestige preserva o maxEraReached', () => {
    const ready = makeState({ totalEssence: STAGE_THRESHOLDS[4], maxEraReached: 4, prestigeCount: 0 });
    expect(ready.maxEraReached).toBe(4);
    const after = prestige(ready);
    expect(after.prestigeCount).toBe(1);
    expect(after.maxEraReached).toBe(4);
  });

  it('persiste maxEraReached no save e sanitiza valores inválidos no load', () => {
    const st = makeState({ totalEssence: STAGE_THRESHOLDS[6], maxEraReached: 6 });
    expect(st.maxEraReached).toBe(6);
    saveGame(st, 1000);
    const loaded = loadGame(2000);
    expect(loaded.state.maxEraReached).toBe(6);

    // save com lixo no campo: clampa em 0..MAX e o recalc mantém ao menos a era atual
    localStorage.setItem('world-bloom-idle:save:v1', JSON.stringify({ version: 1, savedAt: 2000, state: { totalEssence: STAGE_THRESHOLDS[3], maxEraReached: 999 } }));
    expect(loadGame(2001).state.maxEraReached).toBe(MAX_STAGE_LEVEL);
    localStorage.setItem('world-bloom-idle:save:v1', JSON.stringify({ version: 1, savedAt: 2000, state: { totalEssence: STAGE_THRESHOLDS[3], maxEraReached: -5 } }));
    expect(loadGame(2001).state.maxEraReached).toBe(3);
    // save antigo sem o campo: recalcDerived preenche com a era atual
    localStorage.setItem('world-bloom-idle:save:v1', JSON.stringify({ version: 1, savedAt: 2000, state: { totalEssence: STAGE_THRESHOLDS[2] } }));
    expect(loadGame(2001).state.maxEraReached).toBe(2);
  });
});
