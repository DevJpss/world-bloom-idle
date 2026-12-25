import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EPOCH_STORAGE_KEY,
  GAME_RESET_EPOCH,
  GLOBAL_RESET_KEEP_KEYS,
  needsGlobalReset,
} from './game/epoch';
import { enforceGlobalReset } from './epoch';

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

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage());
});

describe('geração global (reset de todo mundo)', () => {
  it('needsGlobalReset é true para epoch ausente ou antiga e false para a geração atual', () => {
    expect(needsGlobalReset(null)).toBe(true);
    expect(needsGlobalReset(undefined)).toBe(true);
    expect(needsGlobalReset('geracao-antiga')).toBe(true);
    expect(needsGlobalReset(GAME_RESET_EPOCH)).toBe(false);
  });

  it('enforceGlobalReset apaga progresso/identidade locais, preserva preferências e grava a geração', () => {
    localStorage.setItem('world-bloom-idle:save:v1', '{"version":1}');
    localStorage.setItem('world-bloom-idle:save:v1:bak', '{"version":1}');
    localStorage.setItem('world-bloom-idle:player-name:v1', 'Jogador Antigo');
    localStorage.setItem('world-bloom-idle:leaderboard:player:v1', 'p-antigo');
    localStorage.setItem('world-bloom-idle:novelties:v1', '{}');
    localStorage.setItem('world-bloom-idle:telemetry:outbox:v1', '[]');
    for (const keep of GLOBAL_RESET_KEEP_KEYS) localStorage.setItem(keep, '1');
    localStorage.setItem('outro-app:coisa', 'fica');

    expect(enforceGlobalReset()).toBe(true);
    expect(localStorage.getItem('world-bloom-idle:save:v1')).toBeNull();
    expect(localStorage.getItem('world-bloom-idle:save:v1:bak')).toBeNull();
    expect(localStorage.getItem('world-bloom-idle:player-name:v1')).toBeNull();
    expect(localStorage.getItem('world-bloom-idle:leaderboard:player:v1')).toBeNull();
    expect(localStorage.getItem('world-bloom-idle:novelties:v1')).toBeNull();
    expect(localStorage.getItem('world-bloom-idle:telemetry:outbox:v1')).toBeNull();
    for (const keep of GLOBAL_RESET_KEEP_KEYS) expect(localStorage.getItem(keep)).toBe('1');
    expect(localStorage.getItem('outro-app:coisa')).toBe('fica');
    expect(localStorage.getItem(EPOCH_STORAGE_KEY)).toBe(GAME_RESET_EPOCH);

    // já na geração atual: não apaga mais nada (idempotente)
    localStorage.setItem('world-bloom-idle:save:v1', '{"version":1,"novo":true}');
    expect(enforceGlobalReset()).toBe(false);
    expect(localStorage.getItem('world-bloom-idle:save:v1')).toBe('{"version":1,"novo":true}');

    // geração antiga gravada no navegador: apaga de novo
    localStorage.setItem(EPOCH_STORAGE_KEY, 'geracao-antiga');
    expect(enforceGlobalReset()).toBe(true);
    expect(localStorage.getItem('world-bloom-idle:save:v1')).toBeNull();
    expect(localStorage.getItem(EPOCH_STORAGE_KEY)).toBe(GAME_RESET_EPOCH);
  });
});
