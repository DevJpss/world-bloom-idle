import { getWorldStage, MAX_STAGE_LEVEL } from './logic.ts';
import type { GameState } from './types.ts';

// Ranking de essência entre jogadores (puro — usado no cliente e no servidor de dev/preview).
// O rank é pela essência vitalícia (nunca zera no Renascer); o desempate usa produção/s, Renasceres e nome.
// NÃO é à prova de trapaça: é um ranking para testar com amigos (o cliente envia a própria pontuação).

export const LEADERBOARD_TOP = 6;
export const PLAYER_NAME_MIN = 2;
export const PLAYER_NAME_MAX = 16;
/** jogador aparece no ranking se atualizou a pontuação nos últimos 7 dias */
export const LEADERBOARD_ACTIVE_MS = 7 * 24 * 60 * 60 * 1000;
/** jogador é removido do arquivo depois de 30 dias sem atualizar */
export const LEADERBOARD_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
export const LEADERBOARD_MAX_PLAYERS = 500;
// tetos generosos (1e300): números gigantes do fim de jogo contam de verdade no ranking, sem achatamento
// em 1e30/1e15 (que fazia jogadores diferentes empatarem no topo). Valores não finitos/absurdos viram 0.
export const LEADERBOARD_MAX_LIFETIME = 1e300;
export const LEADERBOARD_MAX_EPS = 1e300;
export const LEADERBOARD_PLAYER_ID_MAX = 64;

export type LeaderboardEntry = {
  playerId: string;
  name: string;
  /** essência total gerada desde sempre (métrica do ranking; não zera no Renascer) */
  lifetimeEssence: number;
  /** essência gerada nesta run (informativo) */
  totalEssence: number;
  essencePerSecond: number;
  /** era do mundo 0..MAX_STAGE_LEVEL (7) */
  stage: number;
  prestigeCount: number;
  updatedAt: number;
};

export type RankedLeaderboardEntry = LeaderboardEntry & { rank: number };

export type LeaderboardView = {
  /** top `LEADERBOARD_TOP` jogadores ativos, em ordem */
  entries: RankedLeaderboardEntry[];
  /** posição do jogador consultado (mesmo que esteja fora do top) */
  you: { rank: number; entry: RankedLeaderboardEntry } | null;
  totalPlayers: number;
  updatedAt: number;
};

export type LeaderboardScoreSubmission = Omit<LeaderboardEntry, 'updatedAt'>;

export type LeaderboardNameError = 'empty' | 'too_short';

export const LEADERBOARD_NAME_ERRORS: Record<LeaderboardNameError, string> = {
  empty: 'Digite um nome.',
  too_short: `Use pelo menos ${PLAYER_NAME_MIN} caracteres.`,
};

/** Remove caracteres de controle e `<`/`>`, colapsa espaços e corta em 16 caracteres. */
export function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw
    .normalize('NFC')
    .replace(/[\t\n\r\f\v]/g, ' ')
    // eslint-disable-next-line no-control-regex -- limpar caracteres de controle do nome é intencional
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(cleaned).slice(0, PLAYER_NAME_MAX).join('').trim();
}

export function validatePlayerName(
  raw: unknown,
): { ok: true; name: string } | { ok: false; error: LeaderboardNameError } {
  const name = sanitizePlayerName(raw);
  if (!name) return { ok: false, error: 'empty' };
  if (Array.from(name).length < PLAYER_NAME_MIN) return { ok: false, error: 'too_short' };
  return { ok: true, name };
}

/** Chave de comparação de nome (sem diferenciar maiúsculas/minúsculas). */
export function playerNameKey(name: string): string {
  return sanitizePlayerName(name).toLocaleLowerCase('pt-BR');
}

export function sanitizePlayerId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, LEADERBOARD_PLAYER_ID_MAX);
}

const clampNumber = (value: unknown, max: number): number => {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(max, n);
};

export type NormalizeEntryResult =
  | { ok: true; entry: LeaderboardEntry }
  | { ok: false; error: 'invalid_player' | 'invalid_name' | 'name_too_short' };

/** Valida e normaliza uma pontuação vinda do cliente/servidor (números limitados, nome sanitizado). */
export function normalizeLeaderboardEntry(
  input: {
    playerId?: unknown;
    name?: unknown;
    lifetimeEssence?: unknown;
    totalEssence?: unknown;
    essencePerSecond?: unknown;
    stage?: unknown;
    prestigeCount?: unknown;
    updatedAt?: unknown;
  },
  now: number,
): NormalizeEntryResult {
  const playerId = sanitizePlayerId(input.playerId);
  if (!playerId) return { ok: false, error: 'invalid_player' };

  const nameResult = validatePlayerName(input.name);
  if (!nameResult.ok) {
    return { ok: false, error: nameResult.error === 'too_short' ? 'name_too_short' : 'invalid_name' };
  }

  const lifetimeEssence = Math.floor(clampNumber(input.lifetimeEssence, LEADERBOARD_MAX_LIFETIME));
  const totalEssence = Math.min(
    lifetimeEssence,
    Math.floor(clampNumber(input.totalEssence, LEADERBOARD_MAX_LIFETIME)),
  );
  const essencePerSecond =
    Math.round(clampNumber(input.essencePerSecond, LEADERBOARD_MAX_EPS) * 100) / 100;
  const stage = Math.floor(clampNumber(input.stage, MAX_STAGE_LEVEL));
  const prestigeCount = Math.floor(clampNumber(input.prestigeCount, 1_000_000));
  const updatedAt =
    typeof input.updatedAt === 'number' && Number.isFinite(input.updatedAt) && input.updatedAt >= 0
      ? input.updatedAt
      : now;

  return {
    ok: true,
    entry: {
      playerId,
      name: nameResult.name,
      lifetimeEssence,
      totalEssence,
      essencePerSecond,
      stage,
      prestigeCount,
      updatedAt,
    },
  };
}

export function isLeaderboardNameTaken(
  entries: Iterable<LeaderboardEntry>,
  name: string,
  exceptPlayerId?: string,
): boolean {
  const key = playerNameKey(name);
  if (!key) return false;
  for (const entry of entries) {
    if (exceptPlayerId && entry.playerId === exceptPlayerId) continue;
    if (playerNameKey(entry.name) === key) return true;
  }
  return false;
}

export function compareLeaderboardEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  if (b.lifetimeEssence !== a.lifetimeEssence) return b.lifetimeEssence - a.lifetimeEssence;
  if (b.essencePerSecond !== a.essencePerSecond) return b.essencePerSecond - a.essencePerSecond;
  if (b.prestigeCount !== a.prestigeCount) return b.prestigeCount - a.prestigeCount;
  return (
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }) ||
    a.playerId.localeCompare(b.playerId)
  );
}

/** Lê o arquivo do ranking (tolera lixo) e devolve um mapa playerId → entrada válida. */
export function parseLeaderboardStore(raw: string | null): Record<string, LeaderboardEntry> {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const result: Record<string, LeaderboardEntry> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
      const source = value as Record<string, unknown>;
      const parsed = normalizeLeaderboardEntry(
        { ...source, playerId: source.playerId ?? key },
        0,
      );
      if (parsed.ok && parsed.entry.updatedAt > 0) result[parsed.entry.playerId] = parsed.entry;
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * Lê o diário append-only do ranking (uma entrada JSON por linha, várias versões do mesmo jogador):
 * mantém a versão mais recente de cada playerId, ignora lixo e linhas inválidas.
 */
export function parseLeaderboardJournal(raw: string | null): Record<string, LeaderboardEntry> {
  if (!raw) return {};
  const latest: Record<string, LeaderboardEntry> = {};
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      continue;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const parsed = normalizeLeaderboardEntry(value as Record<string, unknown>, 0);
    if (!parsed.ok || parsed.entry.updatedAt <= 0) continue;
    const previous = latest[parsed.entry.playerId];
    if (!previous || parsed.entry.updatedAt >= previous.updatedAt) {
      latest[parsed.entry.playerId] = parsed.entry;
    }
  }
  return latest;
}

/** Serializa o estado atual do ranking no formato do diário (uma linha JSON por jogador). */
export function serializeLeaderboardJournal(entries: Iterable<LeaderboardEntry>): string {
  const rows = [...entries]
    .sort((a, b) => a.updatedAt - b.updatedAt)
    .map((entry) => JSON.stringify(entry));
  return rows.length ? `${rows.join('\n')}\n` : '';
}

/** Remove entradas antigas (30 dias) e limita a 500 jogadores mais recentes. Não muta a entrada. */
export function pruneLeaderboardStore(
  store: Record<string, LeaderboardEntry>,
  now: number,
): Record<string, LeaderboardEntry> {
  const fresh = Object.values(store)
    .filter((entry) => now - entry.updatedAt <= LEADERBOARD_RETENTION_MS)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, LEADERBOARD_MAX_PLAYERS);
  const result: Record<string, LeaderboardEntry> = {};
  for (const entry of fresh) result[entry.playerId] = entry;
  return result;
}

/** Monta a visão do ranking: top ativos + posição do jogador consultado (mesmo fora do top). */
export function buildLeaderboardView(
  allEntries: Iterable<LeaderboardEntry>,
  viewerPlayerId: string,
  now: number,
  top: number = LEADERBOARD_TOP,
): LeaderboardView {
  const active = [...allEntries]
    .filter((entry) => now - entry.updatedAt <= LEADERBOARD_ACTIVE_MS)
    .sort(compareLeaderboardEntries)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  const viewerId = sanitizePlayerId(viewerPlayerId);
  const you = active.find((entry) => entry.playerId === viewerId) ?? null;
  const limit = Math.max(0, Math.floor(top));
  return {
    entries: active.slice(0, limit),
    you: you ? { rank: you.rank, entry: you } : null,
    totalPlayers: active.length,
    updatedAt: now,
  };
}

/** Snapshot da pontuação do jogador para enviar ao ranking (métrica = essência vitalícia). */
export function buildLeaderboardScore(
  state: GameState,
): Omit<LeaderboardScoreSubmission, 'playerId' | 'name'> {
  const lifetimeEssence = Math.floor(Math.max(0, Number.isFinite(state.lifetimeEssence) ? state.lifetimeEssence : 0));
  const totalEssence = Math.min(
    lifetimeEssence,
    Math.floor(Math.max(0, Number.isFinite(state.totalEssence) ? state.totalEssence : 0)),
  );
  const eps = Number.isFinite(state.essencePerSecond) ? Math.max(0, state.essencePerSecond) : 0;
  return {
    lifetimeEssence,
    totalEssence,
    essencePerSecond: Math.round(eps * 100) / 100,
    stage: getWorldStage(state.totalEssence).level,
    prestigeCount: Math.max(0, Math.floor(state.prestigeCount)),
  };
}
