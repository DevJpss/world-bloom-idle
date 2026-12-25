import {
  sanitizePlayerId,
  validatePlayerName,
  type LeaderboardScoreSubmission,
  type LeaderboardView,
  type RankedLeaderboardEntry,
} from './game/leaderboard';
import { createPlayerId } from './game/telemetry';
import { GAME_RESET_EPOCH } from './game/epoch';

// Cliente do ranking (browser): identidade local, nome escolhido pelo jogador, nome preferido,
// estado recolhido do painel e chamadas para /api/leaderboard (coletor do vite.config.ts).

export const LEADERBOARD_PLAYER_KEY = 'world-bloom-idle:leaderboard:player:v1';
export const PLAYER_NAME_KEY = 'world-bloom-idle:player-name:v1';
export const PLAYER_NAME_SKIPPED_KEY = 'world-bloom-idle:player-name-skipped:v1';
export const LEADERBOARD_COLLAPSED_KEY = 'world-bloom-idle:leaderboard:collapsed:v1';
export const LEADERBOARD_POLL_MS = 3000;
export const LEADERBOARD_RETRY_MS = 8000;
const LEADERBOARD_REQUEST_TIMEOUT_MS = 6000;

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage indisponível/cheio: ranking não pode quebrar o jogo
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignora
  }
}

/** ID anônimo usado como identidade no ranking (separado da telemetria). */
export function getLeaderboardPlayerId(): string {
  const existing = sanitizePlayerId(safeGet(LEADERBOARD_PLAYER_KEY));
  if (existing) return existing;
  const created = sanitizePlayerId(createPlayerId());
  safeSet(LEADERBOARD_PLAYER_KEY, created);
  return created;
}

/** Nome salvo localmente ('' se não houver nome válido). */
export function loadPlayerName(): string {
  const result = validatePlayerName(safeGet(PLAYER_NAME_KEY));
  return result.ok ? result.name : '';
}

export function savePlayerName(name: string): string | null {
  const result = validatePlayerName(name);
  if (!result.ok) return null;
  safeSet(PLAYER_NAME_KEY, result.name);
  return result.name;
}

export function clearSavedPlayerName(): void {
  safeRemove(PLAYER_NAME_KEY);
}

export function hasSkippedNamePrompt(): boolean {
  return safeGet(PLAYER_NAME_SKIPPED_KEY) === '1';
}

export function skipNamePrompt(): void {
  safeSet(PLAYER_NAME_SKIPPED_KEY, '1');
}

export function clearSkippedNamePrompt(): void {
  safeRemove(PLAYER_NAME_SKIPPED_KEY);
}

export function loadLeaderboardCollapsed(): boolean {
  return safeGet(LEADERBOARD_COLLAPSED_KEY) === '1';
}

export function saveLeaderboardCollapsed(collapsed: boolean): void {
  safeSet(LEADERBOARD_COLLAPSED_KEY, collapsed ? '1' : '0');
}

/** Endpoint do ranking: `VITE_LEADERBOARD_URL` ou `/api/leaderboard`; `off`/vazio desliga. */
export function getLeaderboardEndpoint(): string {
  const configured = import.meta.env.VITE_LEADERBOARD_URL as string | undefined;
  const raw = configured === undefined ? '/api/leaderboard' : configured;
  const endpoint = raw.trim();
  return endpoint === '' || endpoint === 'off' ? '' : endpoint;
}

function isRankedEntry(value: unknown): value is RankedLeaderboardEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.playerId === 'string' &&
    typeof e.name === 'string' &&
    typeof e.rank === 'number' &&
    typeof e.lifetimeEssence === 'number' &&
    Number.isFinite(e.lifetimeEssence)
  );
}

/** Valida a resposta do servidor e devolve a visão do ranking (ou null se vier algo inválido). */
export function parseLeaderboardPayload(data: unknown): LeaderboardView | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.ok !== true || !Array.isArray(d.entries) || typeof d.totalPlayers !== 'number') return null;
  const entries = d.entries.filter(isRankedEntry);
  let you: LeaderboardView['you'] = null;
  if (d.you && typeof d.you === 'object') {
    const candidate = d.you as { rank?: unknown; entry?: unknown };
    if (typeof candidate.rank === 'number' && isRankedEntry(candidate.entry)) {
      you = { rank: candidate.rank, entry: candidate.entry };
    }
  }
  return {
    entries,
    you,
    totalPlayers: Math.max(0, Math.floor(d.totalPlayers)),
    updatedAt: typeof d.updatedAt === 'number' && Number.isFinite(d.updatedAt) ? d.updatedAt : Date.now(),
  };
}

export type LeaderboardSubmitError =
  | 'name_taken'
  | 'invalid_name'
  | 'name_too_short'
  | 'invalid_player'
  | 'invalid_payload'
  | 'network'
  | 'server';

export type LeaderboardSubmitResult =
  | { ok: true; view: LeaderboardView }
  | { ok: false; error: LeaderboardSubmitError };

const KNOWN_ERRORS: LeaderboardSubmitError[] = [
  'name_taken',
  'invalid_name',
  'name_too_short',
  'invalid_player',
  'invalid_payload',
  'network',
  'server',
];

/** Envia nome + pontuação e recebe o ranking atualizado (mesma resposta já inclui a visão). */
export async function submitLeaderboardScore(
  submission: LeaderboardScoreSubmission,
): Promise<LeaderboardSubmitResult> {
  const endpoint = getLeaderboardEndpoint();
  if (!endpoint) return { ok: false, error: 'network' };
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // a geração global vai junto: o servidor recusa POSTs de clientes/saves antigos (reset de todo mundo)
      body: JSON.stringify({ ...submission, epoch: GAME_RESET_EPOCH }),
      cache: 'no-store',
    });
    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      return { ok: false, error: 'server' };
    }
    const view = parseLeaderboardPayload(data);
    if (res.ok && view) return { ok: true, view };
    const error = (data as { error?: unknown } | null)?.error;
    if (typeof error === 'string' && (KNOWN_ERRORS as string[]).includes(error)) {
      return { ok: false, error: error as LeaderboardSubmitError };
    }
    return { ok: false, error: res.ok ? 'server' : 'network' };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Consulta o ranking sem enviar pontuação (para quem ainda não escolheu nome). */
export async function fetchLeaderboard(playerId: string): Promise<LeaderboardView | null> {
  const endpoint = getLeaderboardEndpoint();
  if (!endpoint) return null;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), LEADERBOARD_REQUEST_TIMEOUT_MS) : 0;
  try {
    const url = `${endpoint}?player=${encodeURIComponent(playerId)}`;
    const res = await fetch(url, { cache: 'no-store', signal: controller?.signal });
    if (!res.ok) return null;
    return parseLeaderboardPayload(await res.json());
  } catch {
    return null;
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}
