/**
 * Preferência de movimento/animações do jogador.
 *
 * O CSS usa `html[data-motion="reduced"]` (em vez de `@media (prefers-reduced-motion)`) para os
 * blocos estáticos, então o atributo manda em tudo: `'auto'` segue o sistema, `'on'` força as
 * animações/vídeos mesmo com "movimento reduzido" ativo no Windows/Brave, e `'off'` força o
 * modo estático. Fica em `world-bloom-idle:settings` junto com `abbreviateNumbers` (chave
 * preservada pelo reset global).
 */
export type MotionPref = 'auto' | 'on' | 'off';

export const SETTINGS_KEY = 'world-bloom-idle:settings';

export function sanitizeMotionPref(raw: unknown): MotionPref {
  return raw === 'on' || raw === 'off' ? raw : 'auto';
}

/** Lê `motion` de `world-bloom-idle:settings`; qualquer valor inválido/ausente vira `'auto'`. */
export function loadMotionPref(): MotionPref {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return 'auto';
    const data = JSON.parse(raw) as { motion?: unknown } | null;
    return sanitizeMotionPref(data?.motion);
  } catch {
    return 'auto';
  }
}

/** Consulta a preferência do sistema (`prefers-reduced-motion: reduce`). */
export function systemPrefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Movimento reduzido efetivo: `'on'` vence o sistema; `'off'` força estático; `'auto'` segue o sistema. */
export function resolveReducedMotion(pref: MotionPref, systemReduced: boolean): boolean {
  if (pref === 'on') return false;
  if (pref === 'off') return true;
  return systemReduced;
}

/** Próxima preferência ao alternar o interruptor "Animações e vídeos 3D". */
export function nextMotionPref(pref: MotionPref, systemReduced: boolean): MotionPref {
  return resolveReducedMotion(pref, systemReduced) ? 'on' : 'off';
}

export function motionAttribute(reduced: boolean): 'reduced' | 'full' {
  return reduced ? 'reduced' : 'full';
}

/** Aplica `data-motion` no `<html>` (lido pelo CSS estático). */
export function applyMotionAttribute(reduced: boolean): void {
  try {
    document.documentElement.dataset.motion = motionAttribute(reduced);
  } catch {
    // DOM indisponível (testes): ignora
  }
}
