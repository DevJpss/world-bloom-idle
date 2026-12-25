import { countOwnedUpgrades, countTrailLevels, countUnlockedAchievements, getWorldStage, UPGRADES } from './logic';
import type { GameState, GeneratorId, UpgradeId } from './types';

// Coleta de eventos de jogo (anônima) para entender o comportamento dos jogadores e balancear.
// Este módulo é puro (sem DOM/rede): o cliente de browser fica em `src/telemetry.ts`.

export type TelemetryData = Record<string, unknown>;

export type TelemetryEvent = TelemetryData & {
  name: string;
  /** milissegundos desde o início da sessão (performance.now relativo) */
  ms: number;
  /** instante absoluto (epoch ms) */
  at: number;
};

export type TelemetryBatch = {
  v: 1;
  app: 'world-bloom-idle';
  playerId: string;
  sessionId: string;
  /** true em `npm run dev` ou com `?dev=1`; o relatório ignora sessões de teste por padrão */
  dev: boolean;
  sentAt: number;
  events: TelemetryEvent[];
};

export const TELEMETRY_LOG_CAP = 400;
export const TELEMETRY_OUTBOX_CAP = 240;
export const TELEMETRY_BATCH_MAX = 40;
export const TELEMETRY_ENDPOINT_DEFAULT = '/api/telemetry';

export type TelemetrySnapshot = {
  playTimeSeconds: number;
  runTimeSeconds: number;
  essence: number;
  totalEssence: number;
  lifetimeEssence: number;
  essencePerSecond: number;
  stage: number;
  stageName: string;
  prestigeCount: number;
  lightSeeds: number;
  clicks: number;
  eventsSeen: number;
  upgradesOwned: UpgradeId[];
  upgradesCount: number;
  /** níveis de trilha comprados (soma de todas as trilhas) */
  trailLevels: number;
  /** upgrades comprados no total: únicos + níveis de trilha (catálogo de 300+) */
  upgradesTotal: number;
  achievementsCount: number;
  /** contratos cósmicos concluídos (progresso vitalício) */
  contractsDone: number;
  generators: Record<GeneratorId, number>;
};

const round = (value: number, digits = 1): number => {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/** Resumo compacto do estado atual, anexado aos eventos de sessão/heartbeat. */
export function buildTelemetrySnapshot(state: GameState): TelemetrySnapshot {
  const stage = getWorldStage(state.totalEssence);
  const upgradesOwned = UPGRADES.filter((u) => state.upgrades[u.id]).map((u) => u.id);
  return {
    playTimeSeconds: Math.round(state.playTimeSeconds),
    runTimeSeconds: Math.round(state.runTimeSeconds),
    essence: Math.round(state.essence),
    totalEssence: Math.round(state.totalEssence),
    lifetimeEssence: Math.round(state.lifetimeEssence),
    essencePerSecond: round(state.essencePerSecond, 2),
    stage: stage.level,
    stageName: stage.name,
    prestigeCount: state.prestigeCount,
    lightSeeds: state.lightSeeds,
    clicks: Math.floor(state.totalClicks),
    eventsSeen: state.eventsSeen,
    upgradesOwned,
    upgradesCount: upgradesOwned.length,
    trailLevels: countTrailLevels(state.trails),
    upgradesTotal: countOwnedUpgrades(state),
    achievementsCount: countUnlockedAchievements(state.achievements),
    contractsDone: state.contractsDone,
    generators: { ...state.generators },
  };
}

/** Acrescenta itens mantendo só os `cap` mais recentes (não muta a lista original). */
export function appendCapped<T>(list: readonly T[], items: readonly T[], cap: number): T[] {
  if (items.length === 0) return [...list];
  const merged = [...list, ...items];
  const limit = Math.max(0, cap);
  return merged.length > limit ? merged.slice(merged.length - limit) : merged;
}

export function isTelemetryEvent(value: unknown): value is TelemetryEvent {
  if (!value || typeof value !== 'object') return false;
  const event = value as Record<string, unknown>;
  return (
    typeof event.name === 'string' &&
    event.name.length > 0 &&
    typeof event.at === 'number' &&
    Number.isFinite(event.at) &&
    typeof event.ms === 'number' &&
    Number.isFinite(event.ms)
  );
}

/** Lê um log salvo em JSON (tolera lixo) e devolve só eventos válidos, limitado a `cap`. */
export function parseTelemetryEvents(raw: string | null, cap = TELEMETRY_LOG_CAP): TelemetryEvent[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const events = parsed.filter(isTelemetryEvent);
    return events.length > cap ? events.slice(events.length - cap) : events;
  } catch {
    return [];
  }
}

export function takeBatch<T>(
  list: readonly T[],
  max = TELEMETRY_BATCH_MAX,
): { batch: T[]; rest: T[] } {
  const count = Math.max(0, Math.min(Math.floor(max), list.length));
  return { batch: list.slice(0, count), rest: list.slice(count) };
}

/** ID anônimo aleatório (fica só no localStorage do jogador; não identifica pessoa). */
export function createPlayerId(
  random: () => number = Math.random,
  now: () => number = Date.now,
): string {
  const chunk = () =>
    Math.floor(Math.abs(random()) * 0xffffffff)
      .toString(36)
      .padStart(7, '0')
      .slice(0, 7);
  return `p-${now().toString(36)}-${chunk()}${chunk()}`;
}

export function createSessionId(
  random: () => number = Math.random,
  now: () => number = Date.now,
): string {
  const chunk = Math.floor(Math.abs(random()) * 0xffffffff)
    .toString(36)
    .padStart(7, '0')
    .slice(0, 7);
  return `s-${now().toString(36)}-${chunk}`;
}

export type TelemetryExport = {
  app: 'world-bloom-idle';
  exportVersion: 1;
  playerId: string;
  sessionId: string;
  exportedAt: number;
  log: TelemetryEvent[];
  outbox: TelemetryEvent[];
};

/** Conteúdo do arquivo "Exportar registro de jogo" (JSON). */
export function buildTelemetryExport(input: {
  playerId: string;
  sessionId: string;
  log: TelemetryEvent[];
  outbox: TelemetryEvent[];
  exportedAt: number;
}): TelemetryExport {
  return { app: 'world-bloom-idle', exportVersion: 1, ...input };
}
