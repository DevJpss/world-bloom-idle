import {
  EPOCH_STORAGE_KEY,
  GAME_RESET_EPOCH,
  GLOBAL_RESET_KEEP_KEYS,
  needsGlobalReset,
} from './game/epoch';

/**
 * Reset global do lado do cliente (roda uma vez no boot, antes do App carregar o save).
 * Se o navegador ainda está numa geração anterior (ou nunca viu a chave), apaga todo o
 * progresso/identidade local (`world-bloom-idle:*`), preservando só preferências
 * (mudo/abreviar) e grava a geração atual. Devolve true quando apagou algo.
 */
export function enforceGlobalReset(): boolean {
  try {
    const stored = localStorage.getItem(EPOCH_STORAGE_KEY);
    if (!needsGlobalReset(stored)) return false;
    const keep = new Set<string>(GLOBAL_RESET_KEEP_KEYS);
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('world-bloom-idle:') && !keep.has(key)) toRemove.push(key);
    }
    for (const key of toRemove) localStorage.removeItem(key);
    localStorage.setItem(EPOCH_STORAGE_KEY, GAME_RESET_EPOCH);
    return true;
  } catch {
    // storage indisponível/bloqueado: segue com o jogo normal
    return false;
  }
}
