import {
  ACHIEVEMENT_IDS,
  GENERATORS,
  TRAILS,
  UPGRADES,
  isGeneratorUnlocked,
  isTrailUnlocked,
  isUpgradeUnlocked,
} from './logic';
import type { GameState } from './types';

/**
 * "Novidades" das abas da loja (Geradores, Upgrades, Trilhas e Conquistas): o selo numérico
 * de uma aba conta o que há de novo ali desde a última vez que o jogador clicou nela.
 *
 * - Geradores: geradores já liberados pela era atual (não a quantidade comprável).
 * - Upgrades: upgrades únicos já liberados pela era (comprados ou não).
 * - Trilhas: trilhas já liberadas pela era.
 * - Conquistas: conquistas desbloqueadas.
 *
 * Ao clicar na aba, os ids novos daquela categoria viram "vistos" (o selo some e os itens
 * recém-vistos ganham um chip "Novo"/"Nova" naquela visita). O que já foi visto não volta a
 * contar como novidade depois de um Renascer. Estado salvo em `world-bloom-idle:novelties:v1`
 * (preferência de UI fora do save principal; `reset` limpa junto com o progresso).
 */

export type NoveltyCategory = 'generators' | 'upgrades' | 'trails' | 'achievements';

export type NoveltySeen = Record<NoveltyCategory, string[]>;

export const NOVELTY_STORAGE_KEY = 'world-bloom-idle:novelties:v1';

export const NOVELTY_CATEGORIES: readonly NoveltyCategory[] = [
  'generators',
  'upgrades',
  'trails',
  'achievements',
];

/** Ids válidos por categoria (qualquer outra coisa vinda do localStorage é descartada). */
const KNOWN_IDS: Record<NoveltyCategory, ReadonlySet<string>> = {
  generators: new Set<string>(GENERATORS.map((g) => g.id)),
  upgrades: new Set<string>(UPGRADES.map((u) => u.id)),
  trails: new Set<string>(TRAILS.map((t) => t.id)),
  achievements: new Set<string>(ACHIEVEMENT_IDS),
};

export function emptyNoveltySeen(): NoveltySeen {
  return { generators: [], upgrades: [], trails: [], achievements: [] };
}

/** Ids "disponíveis" agora em cada categoria (o universo de onde saem as novidades). */
export function getAvailableNoveltyIds(
  state: Pick<GameState, 'totalEssence' | 'achievements'>,
): Record<NoveltyCategory, string[]> {
  return {
    generators: GENERATORS.filter((g) => isGeneratorUnlocked(state.totalEssence, g)).map((g) => g.id),
    upgrades: UPGRADES.filter((u) => isUpgradeUnlocked(state, u)).map((u) => u.id),
    trails: TRAILS.filter((t) => isTrailUnlocked(state, t)).map((t) => t.id),
    achievements: ACHIEVEMENT_IDS.filter((id) => state.achievements[id] === true),
  };
}

/** O que é novidade: disponível agora e ainda não marcado como visto naquela aba. */
export function getNewNoveltyIds(
  state: Pick<GameState, 'totalEssence' | 'achievements'>,
  seen: Partial<Record<NoveltyCategory, readonly string[]>> | null | undefined,
): Record<NoveltyCategory, string[]> {
  const available = getAvailableNoveltyIds(state);
  const result = emptyNoveltySeen();
  for (const category of NOVELTY_CATEGORIES) {
    const raw = seen ? seen[category] : undefined;
    const known = new Set(Array.isArray(raw) ? raw : []);
    result[category] = available[category].filter((id) => !known.has(id));
  }
  return result;
}

/** Contagem por aba (para os selos numéricos). */
export function countNovelties(
  ids: Record<NoveltyCategory, readonly string[]>,
): Record<NoveltyCategory, number> {
  return {
    generators: ids.generators.length,
    upgrades: ids.upgrades.length,
    trails: ids.trails.length,
    achievements: ids.achievements.length,
  };
}

/**
 * Marca ids como vistos numa categoria. Ignora ids desconhecidos, repetidos ou já vistos.
 * Devolve a MESMA referência quando nada mudou (o App usa isso para não regravar à toa).
 */
export function markNoveltySeen(
  seen: NoveltySeen,
  category: NoveltyCategory,
  ids: readonly string[],
): NoveltySeen {
  const current = Array.isArray(seen[category]) ? seen[category] : [];
  const known = new Set(current);
  const added: string[] = [];
  for (const id of ids) {
    if (typeof id !== 'string' || !id) continue;
    if (!KNOWN_IDS[category].has(id) || known.has(id)) continue;
    known.add(id);
    added.push(id);
  }
  if (added.length === 0) return seen;
  return { ...seen, [category]: [...current, ...added] };
}

/** Normaliza o que veio do localStorage: só ids conhecidos, strings, sem repetição. */
export function sanitizeNoveltySeen(raw: unknown): NoveltySeen {
  const result = emptyNoveltySeen();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  const source = raw as Record<string, unknown>;
  for (const category of NOVELTY_CATEGORIES) {
    const value = source[category];
    if (!Array.isArray(value)) continue;
    const known = new Set<string>();
    const list: string[] = [];
    for (const item of value) {
      if (typeof item !== 'string' || !item) continue;
      if (!KNOWN_IDS[category].has(item) || known.has(item)) continue;
      known.add(item);
      list.push(item);
    }
    result[category] = list;
  }
  return result;
}
