import {
  appendCapped,
  buildTelemetryExport,
  createPlayerId,
  createSessionId,
  parseTelemetryEvents,
  takeBatch,
  TELEMETRY_BATCH_MAX,
  TELEMETRY_ENDPOINT_DEFAULT,
  TELEMETRY_LOG_CAP,
  TELEMETRY_OUTBOX_CAP,
  type TelemetryBatch,
  type TelemetryData,
  type TelemetryEvent,
} from './game/telemetry';

// Cliente de telemetria do browser: log local (ring buffer), fila de envio (outbox) e
// envio em lotes para `VITE_TELEMETRY_URL` (padrão: `/api/telemetry`, coletado pelo
// middleware do vite.config.ts em dev/preview). Tudo é anônimo e desligável nas Configurações.

export const TELEMETRY_LOG_KEY = 'world-bloom-idle:telemetry:log:v1';
export const TELEMETRY_OUTBOX_KEY = 'world-bloom-idle:telemetry:outbox:v1';
export const TELEMETRY_PLAYER_KEY = 'world-bloom-idle:telemetry:player:v1';
export const TELEMETRY_ENABLED_KEY = 'world-bloom-idle:telemetry:enabled:v1';

export const TELEMETRY_HEARTBEAT_MS = 60_000;
const FLUSH_INTERVAL_MS = 20_000;
const FLUSH_DEBOUNCE_MS = 3_500;

type SnapshotProvider = () => TelemetryData;

export type TelemetryInitOptions = {
  getSnapshot: SnapshotProvider;
  newPlayer: boolean;
  offline?: { seconds: number; gained: number; capped: boolean; capSeconds: number } | null;
  recovered?: boolean;
  blockedByNewerVersion?: boolean;
};

let initialized = false;
let enabled = false;
let playerId = '';
let sessionId = '';
let sessionStartPerf = 0;
let snapshotProvider: SnapshotProvider | null = null;
let bootOptions: TelemetryInitOptions | null = null;
let logEvents: TelemetryEvent[] = [];
let outbox: TelemetryEvent[] = [];
let devMode = false;
let sessionStarted = false;
let ended = false;
let flushing = false;
let flushTimer: number | null = null;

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
    // storage indisponível ou cheio: telemetria nunca pode quebrar o jogo
  }
}

function nowPerf(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function isDevLike(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    return new URLSearchParams(window.location.search).has('dev');
  } catch {
    return false;
  }
}

/** Preferência do jogador (padrão: ligado). Desligado = nada é registrado nem enviado. */
export function isTelemetryEnabled(): boolean {
  return safeGet(TELEMETRY_ENABLED_KEY) !== '0';
}

/** Endpoint de envio: `VITE_TELEMETRY_URL` (ou `/api/telemetry`); `''`/`off` desliga a rede. */
export function getTelemetryEndpoint(): string {
  const configured = import.meta.env.VITE_TELEMETRY_URL as string | undefined;
  const raw = configured === undefined ? TELEMETRY_ENDPOINT_DEFAULT : configured;
  const endpoint = raw.trim();
  return endpoint === '' || endpoint === 'off' ? '' : endpoint;
}

function currentSnapshot(): TelemetryData {
  try {
    return snapshotProvider?.() ?? {};
  } catch {
    return {};
  }
}

function persistBuffers(): void {
  safeSet(TELEMETRY_LOG_KEY, JSON.stringify(logEvents));
  safeSet(TELEMETRY_OUTBOX_KEY, JSON.stringify(outbox));
}

function pushEvent(name: string, data: TelemetryData = {}): TelemetryEvent | null {
  if (!enabled) return null;
  const event: TelemetryEvent = {
    ...data,
    name,
    ms: Math.max(0, Math.round(nowPerf() - sessionStartPerf)),
    at: Date.now(),
  };
  logEvents = appendCapped(logEvents, [event], TELEMETRY_LOG_CAP);
  outbox = appendCapped(outbox, [event], TELEMETRY_OUTBOX_CAP);
  persistBuffers();
  scheduleFlush();
  return event;
}

function buildEnvelope(events: TelemetryEvent[]): TelemetryBatch {
  return {
    v: 1,
    app: 'world-bloom-idle',
    playerId,
    sessionId,
    dev: devMode,
    sentAt: Date.now(),
    events,
  };
}

function sendWithBeacon(events: TelemetryEvent[]): boolean {
  const endpoint = getTelemetryEndpoint();
  if (!endpoint || events.length === 0) return false;
  try {
    if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return false;
    const body = JSON.stringify(buildEnvelope(events));
    return navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' }));
  } catch {
    return false;
  }
}

/** Tenta esvaziar a fila em lotes (fetch normal; `beacon` usa sendBeacon, p/ fechar a aba). */
export async function flushTelemetry(options: { beacon?: boolean } = {}): Promise<void> {
  if (!enabled || outbox.length === 0) return;
  const endpoint = getTelemetryEndpoint();
  if (!endpoint) return;

  if (options.beacon) {
    // sendBeacon é síncrono e costuma sobreviver ao fechamento da aba; manda a fila inteira.
    const pending = [...outbox];
    let allSent = true;
    for (let i = 0; i < pending.length; i += TELEMETRY_BATCH_MAX) {
      const chunk = pending.slice(i, i + TELEMETRY_BATCH_MAX);
      if (!sendWithBeacon(chunk)) {
        allSent = false;
        break;
      }
    }
    if (allSent) {
      outbox = [];
      safeSet(TELEMETRY_OUTBOX_KEY, '[]');
    }
    return;
  }

  if (flushing) return;

  flushing = true;
  try {
    const { batch } = takeBatch(outbox, TELEMETRY_BATCH_MAX);
    if (batch.length === 0) return;
    let ok = false;
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildEnvelope(batch)),
        keepalive: true,
      });
      ok = res.ok;
    } catch {
      ok = false;
    }
    if (!ok) return;
    const sent = new Set(batch);
    outbox = outbox.filter((event) => !sent.has(event));
    safeSet(TELEMETRY_OUTBOX_KEY, JSON.stringify(outbox));
    if (outbox.length > 0) scheduleFlush(800);
  } finally {
    flushing = false;
  }
}

function scheduleFlush(delay: number = FLUSH_DEBOUNCE_MS): void {
  if (typeof window === 'undefined' || !enabled) return;
  if (flushTimer != null) window.clearTimeout(flushTimer);
  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    void flushTelemetry();
  }, delay);
}

function ensureIdentity(): void {
  if (!playerId) {
    playerId = safeGet(TELEMETRY_PLAYER_KEY) || createPlayerId();
    safeSet(TELEMETRY_PLAYER_KEY, playerId);
  }
}

function startSessionIfNeeded(): void {
  if (!enabled || sessionStarted) return;
  sessionStarted = true;
  ended = false;
  ensureIdentity();
  sessionStartPerf = nowPerf();
  if (!sessionId) sessionId = createSessionId();

  const viewport = [window.innerWidth, window.innerHeight];
  let reducedMotion = false;
  try {
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    reducedMotion = false;
  }
  pushEvent('session_start', {
    ...currentSnapshot(),
    newPlayer: bootOptions?.newPlayer ?? false,
    viewport,
    reducedMotion,
  });
  if (bootOptions?.offline) pushEvent('offline_return', { ...bootOptions.offline });
  if (bootOptions?.recovered) pushEvent('save_recovered', {});
  if (bootOptions?.blockedByNewerVersion) pushEvent('save_blocked_newer', {});
}

function handleVisibilityChange(): void {
  if (!enabled || !sessionStarted || ended) return;
  if (document.visibilityState !== 'hidden') return;
  pushEvent('heartbeat', { reason: 'hidden', ...currentSnapshot() });
  void flushTelemetry({ beacon: true });
}

function handlePageHide(): void {
  if (!enabled || !sessionStarted || ended) return;
  pushEvent('session_end', { reason: 'pagehide', ...currentSnapshot() });
  ended = true;
  void flushTelemetry({ beacon: true });
}

function bindLifecycle(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', handlePageHide);
}

/** Registra um evento de jogo (anônimo). Sem efeito se a telemetria estiver desligada. */
export function track(name: string, data: TelemetryData = {}): void {
  if (!initialized || !enabled || !sessionStarted || ended) return;
  pushEvent(name, data);
}

/**
 * Inicia a coleta uma única vez (chame em um useEffect com deps []).
 * O provedor de snapshot é atualizado em chamadas seguintes (StrictMode/HMR).
 */
export function initTelemetry(options: TelemetryInitOptions): void {
  snapshotProvider = options.getSnapshot;
  if (initialized) return;
  initialized = true;
  enabled = isTelemetryEnabled();
  devMode = isDevLike();
  bootOptions = options;
  playerId = safeGet(TELEMETRY_PLAYER_KEY) ?? '';
  sessionId = '';
  logEvents = parseTelemetryEvents(safeGet(TELEMETRY_LOG_KEY), TELEMETRY_LOG_CAP);
  outbox = parseTelemetryEvents(safeGet(TELEMETRY_OUTBOX_KEY), TELEMETRY_OUTBOX_CAP);
  bindLifecycle();
  if (enabled) startSessionIfNeeded();
  if (typeof window !== 'undefined') {
    window.setInterval(() => {
      if (!enabled || !sessionStarted || ended) return;
      if (document.visibilityState === 'hidden') return;
      pushEvent('heartbeat', { reason: 'interval', ...currentSnapshot() });
    }, TELEMETRY_HEARTBEAT_MS);
    window.setInterval(() => {
      if (enabled && sessionStarted && !ended) void flushTelemetry();
    }, FLUSH_INTERVAL_MS);
  }
}

/**
 * Liga/desliga a coleta anônima. Ao desligar, a fila de envio é apagada e nada mais é
 * registrado nem enviado; ao religar, começa uma nova sessão de coleta.
 */
export function setTelemetryEnabled(next: boolean): void {
  enabled = next;
  safeSet(TELEMETRY_ENABLED_KEY, next ? '1' : '0');
  if (!next) {
    outbox = [];
    safeSet(TELEMETRY_OUTBOX_KEY, '[]');
    sessionStarted = false;
    return;
  }
  if (!initialized) return;
  sessionId = '';
  sessionStarted = false;
  ended = false;
  startSessionIfNeeded();
}

/** Estado interno (para QA/painel dev). */
export function getTelemetryState() {
  return {
    initialized,
    enabled,
    endpoint: getTelemetryEndpoint(),
    playerId,
    sessionId,
    dev: devMode,
    sessionStarted,
    ended,
    logCount: logEvents.length,
    outboxCount: outbox.length,
    recent: logEvents.slice(-12),
  };
}

/** Baixa um JSON com o log local desta sessão + fila pendente (para enviar ao dev). */
export function exportTelemetryLog(): string | null {
  try {
    const payload = buildTelemetryExport({
      playerId: playerId || 'local',
      sessionId: sessionId || '',
      log: logEvents,
      outbox,
      exportedAt: Date.now(),
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `world-bloom-registro-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return link.download;
  } catch {
    return null;
  }
}
