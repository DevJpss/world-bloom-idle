import { INITIAL_STATE, recalcDerived } from './logic';
import type { GameState, GeneratorId, UpgradeId } from './types';

export const SAVE_KEY = 'world-bloom-idle:save:v1';
export const SAVE_VERSION = 1;
export const AUTOSAVE_INTERVAL_MS = 5000;
export const OFFLINE_EFFICIENCY = 1; // 100% da produção enquanto o jogo está fechado
export const OFFLINE_CAP_SECONDS = 8 * 60 * 60; // limite de 8 horas de ganho offline
export const MIN_OFFLINE_SECONDS = 5; // evita aviso em refreshes rápidos

type PersistentState = Pick<GameState, 'essence' | 'totalEssence' | 'hasClicked' | 'generators' | 'upgrades'>;

type SaveData = {
  version: number;
  savedAt: number;
  state: PersistentState;
};

export type OfflineReport = {
  seconds: number;
  gained: number;
  capped: boolean;
};

export type LoadResult = {
  state: GameState;
  offline: OfflineReport | null;
};

function toNonNegativeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function sanitizeGenerators(raw: unknown): GameState['generators'] {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const result = { ...INITIAL_STATE.generators };
  for (const id of Object.keys(result) as GeneratorId[]) {
    result[id] = Math.floor(toNonNegativeNumber(source[id], 0));
  }
  return result;
}

function sanitizeUpgrades(raw: unknown): GameState['upgrades'] {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const result = { ...INITIAL_STATE.upgrades };
  for (const id of Object.keys(result) as UpgradeId[]) {
    result[id] = source[id] === true;
  }
  return result;
}

export function loadGame(now: number = Date.now()): LoadResult {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: INITIAL_STATE, offline: null };

    const data = JSON.parse(raw) as Partial<SaveData>;
    const saved = data?.state;
    if (!saved || typeof saved !== 'object') return { state: INITIAL_STATE, offline: null };

    const totalEssence = toNonNegativeNumber(saved.totalEssence);
    const state: GameState = recalcDerived({
      ...INITIAL_STATE,
      essence: toNonNegativeNumber(saved.essence),
      totalEssence,
      // saves antigos (sem o campo) já têm progresso, então não repetem o tutorial
      hasClicked: saved.hasClicked === true || totalEssence > 0,
      generators: sanitizeGenerators(saved.generators),
      upgrades: sanitizeUpgrades(saved.upgrades),
    });

    let offline: OfflineReport | null = null;
    const savedAt = toNonNegativeNumber(data.savedAt, 0);
    if (savedAt > 0 && state.essencePerSecond > 0) {
      const elapsedSeconds = Math.max(0, (now - savedAt) / 1000);
      const effectiveSeconds = Math.min(elapsedSeconds, OFFLINE_CAP_SECONDS);
      const gained = state.essencePerSecond * effectiveSeconds * OFFLINE_EFFICIENCY;
      if (elapsedSeconds >= MIN_OFFLINE_SECONDS && gained > 0) {
        offline = {
          seconds: elapsedSeconds,
          gained,
          capped: elapsedSeconds > OFFLINE_CAP_SECONDS,
        };
        state.essence += gained;
        state.totalEssence += gained;
      }
    }

    return { state, offline };
  } catch {
    // save corrompido ou storage indisponível: começa do zero sem quebrar o jogo
    return { state: INITIAL_STATE, offline: null };
  }
}

export function saveGame(state: GameState, now: number = Date.now()): void {
  try {
    const data: SaveData = {
      version: SAVE_VERSION,
      savedAt: now,
      state: {
        essence: state.essence,
        totalEssence: state.totalEssence,
        hasClicked: state.hasClicked,
        generators: state.generators,
        upgrades: state.upgrades,
      },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // storage cheio/bloqueado: não interrompe o jogo
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignora
  }
}
