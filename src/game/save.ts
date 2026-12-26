import {
  ACHIEVEMENT_IDS,
  applyAchievements,
  clampGameNumber,
  emptySeedUpgrades,
  getOfflineCapSeconds,
  INITIAL_STATE,
  MAX_GAME_NUMBER,
  MAX_STAGE_LEVEL,
  OFFLINE_CAP_BASE_SECONDS,
  recalcDerived,
  SEED_UPGRADES,
  TRAILS,
} from './logic';
import { sanitizeActiveChallenge, sanitizeChallengesDone } from './challenges';
import type { AchievementId, GameState, GeneratorId, SeedUpgradeId, TrailId, UpgradeId } from './types';

export const SAVE_KEY = 'world-bloom-idle:save:v1';
// Cópia do último save principal válido: se o principal corromper, o jogo recupera daqui.
export const SAVE_BACKUP_KEY = `${SAVE_KEY}:bak`;
export const SAVE_VERSION = 1;
export const AUTOSAVE_INTERVAL_MS = 5000;
export const OFFLINE_EFFICIENCY = 1; // 100% da produção enquanto o jogo está fechado
/** Limite base de ganho offline (8h); upgrades como o Cálice da Lua ampliam via `getOfflineCapSeconds`. */
export const OFFLINE_CAP_SECONDS = OFFLINE_CAP_BASE_SECONDS;
export const MIN_OFFLINE_SECONDS = 5; // evita aviso em refreshes rápidos

type PersistentState = Pick<
  GameState,
  | 'essence'
  | 'totalEssence'
  | 'lifetimeEssence'
  | 'hasClicked'
  | 'totalClicks'
  | 'playTimeSeconds'
  | 'runTimeSeconds'
  | 'eventsSeen'
  | 'eventFlags'
  | 'wishesCaught'
  | 'maxEraReached'
  | 'challengesDone'
  | 'activeChallenge'
  | 'lightSeeds'
  | 'totalLightSeeds'
  | 'seedUpgrades'
  | 'prestigeCount'
  | 'generators'
  | 'upgrades'
  | 'trails'
  | 'achievements'
  | 'contractsDone'
  | 'missionsDay'
  | 'missions'
  | 'missionStreak'
  | 'missionLastCompleteDay'
  | 'missionsClaimedTotal'
>;

export type SaveData = {
  version: number;
  savedAt: number;
  state: PersistentState;
};

export type OfflineReport = {
  seconds: number;
  gained: number;
  capped: boolean;
  /** limite offline aplicado (8h, ou 24h com o Cálice da Lua) */
  capSeconds: number;
};

export type LoadResult = {
  state: GameState;
  offline: OfflineReport | null;
  /** true quando o save principal estava corrompido e o backup automático foi usado. */
  recovered: boolean;
  /** true quando existe um save de versão mais nova; o jogo não carrega nem sobrescreve. */
  blockedByNewerVersion: boolean;
};

/**
 * Migrações de save entram aqui ao subir `SAVE_VERSION`:
 * a chave é a versão de origem e a função devolve o save no formato da versão seguinte.
 * Ex.: `SAVE_MIGRATIONS[1] = (data) => ({ ...data, state: { ...data.state, novoCampo: 0 } })`.
 */
export type SaveMigration = (data: SaveData) => SaveData;
export const SAVE_MIGRATIONS: Record<number, SaveMigration> = {};

type ParsedSave =
  | { kind: 'empty' }
  | { kind: 'invalid' }
  | { kind: 'newer' }
  | { kind: 'ok'; data: SaveData; state: GameState };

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

function sanitizeMissionDay(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!m) return '';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return '';
  return raw;
}

/** Missões diárias persistidas: até 3 ids conhecidos, alvos/baselines não negativos, claimed booleano. */
function sanitizeMissions(raw: unknown): GameState['missions'] {
  if (!Array.isArray(raw)) return [];
  const known = new Set(['clicks', 'essence', 'events', 'playTime', 'contracts', 'prestige']);
  const result: GameState['missions'] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const id = typeof m.id === 'string' ? m.id : '';
    if (!known.has(id) || seen.has(id)) continue;
    seen.add(id);
    result.push({
      id: id as GameState['missions'][number]['id'],
      target: Math.max(1, toNonNegativeNumber(m.target, 1)),
      baseline: toNonNegativeNumber(m.baseline, 0),
      claimed: m.claimed === true,
    });
    if (result.length >= 3) break;
  }
  return result;
}

/** Contagem por tipo de evento cósmico (saves antigos ganham zeros). */
function sanitizeEventFlags(raw: unknown): GameState['eventFlags'] {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const result = { ...INITIAL_STATE.eventFlags };
  for (const kind of Object.keys(result) as (keyof GameState['eventFlags'])[]) {
    result[kind] = Math.floor(toNonNegativeNumber(source[kind], 0));
  }
  return result;
}

/** Relíquias permanentes (Sementes de Luz): saves antigos ganham zeros; níveis presos ao máximo. */
function sanitizeSeedUpgrades(raw: unknown): GameState['seedUpgrades'] {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const result = { ...emptySeedUpgrades() };
  for (const def of SEED_UPGRADES) {
    const id = def.id as SeedUpgradeId;
    result[id] = Math.min(def.maxLevel, Math.floor(toNonNegativeNumber(source[id], 0)));
  }
  return result;
}

function sanitizeTrails(raw: unknown): GameState['trails'] {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const result = { ...INITIAL_STATE.trails };
  for (const def of TRAILS) {
    result[def.id as TrailId] = Math.min(def.maxLevel, Math.floor(toNonNegativeNumber(source[def.id], 0)));
  }
  return result;
}

function sanitizeAchievements(raw: unknown): GameState['achievements'] {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const result = { ...INITIAL_STATE.achievements };
  for (const id of ACHIEVEMENT_IDS as AchievementId[]) {
    result[id] = source[id] === true;
  }
  return result;
}

function parseState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const saved = raw as Partial<PersistentState>;
  // tudo preso ao teto do jogo (1e300): um save antigo/estranho com 1e305 não vira Infinity nas contas
  const totalEssence = Math.min(MAX_GAME_NUMBER, toNonNegativeNumber(saved.totalEssence));
  const lifetimeEssence = Math.min(
    MAX_GAME_NUMBER,
    Math.max(toNonNegativeNumber(saved.lifetimeEssence), totalEssence),
  );
  return recalcDerived({
    ...INITIAL_STATE,
    essence: Math.min(MAX_GAME_NUMBER, toNonNegativeNumber(saved.essence)),
    totalEssence,
    lifetimeEssence,
    // saves antigos (sem o campo) já têm progresso, então não repetem o tutorial
    hasClicked: saved.hasClicked === true || totalEssence > 0,
    totalClicks: Math.floor(toNonNegativeNumber(saved.totalClicks)),
    playTimeSeconds: toNonNegativeNumber(saved.playTimeSeconds),
    runTimeSeconds: toNonNegativeNumber(saved.runTimeSeconds),
    eventsSeen: Math.floor(toNonNegativeNumber(saved.eventsSeen)),
    eventFlags: sanitizeEventFlags(saved.eventFlags),
    wishesCaught: Math.floor(toNonNegativeNumber(saved.wishesCaught)),
    // maior era alcançada: clampada em 0..MAX_STAGE_LEVEL; recalcDerived garante que nunca fica abaixo da era atual
    maxEraReached: Math.min(MAX_STAGE_LEVEL, Math.floor(toNonNegativeNumber(saved.maxEraReached))),
    // Desafios do Jardim: só ids conhecidos e booleanos; desafio ativo inválido vira null
    challengesDone: sanitizeChallengesDone(saved.challengesDone),
    activeChallenge: sanitizeActiveChallenge(saved.activeChallenge),
    lightSeeds: Math.floor(toNonNegativeNumber(saved.lightSeeds)),
    // bônus passivo: total histórico de sementes nunca fica abaixo do saldo; save antigo = saldo
    totalLightSeeds: Math.max(
      Math.floor(toNonNegativeNumber(saved.lightSeeds)),
      Math.floor(toNonNegativeNumber(saved.totalLightSeeds, Math.floor(toNonNegativeNumber(saved.lightSeeds)))),
    ),
    seedUpgrades: sanitizeSeedUpgrades(saved.seedUpgrades),
    prestigeCount: Math.floor(toNonNegativeNumber(saved.prestigeCount)),
    generators: sanitizeGenerators(saved.generators),
    upgrades: sanitizeUpgrades(saved.upgrades),
    trails: sanitizeTrails(saved.trails),
    achievements: sanitizeAchievements(saved.achievements),
    contractsDone: Math.floor(toNonNegativeNumber(saved.contractsDone)),
    missionsDay: sanitizeMissionDay(saved.missionsDay),
    missions: sanitizeMissions(saved.missions),
    missionStreak: Math.floor(toNonNegativeNumber(saved.missionStreak)),
    missionLastCompleteDay: sanitizeMissionDay(saved.missionLastCompleteDay),
    missionsClaimedTotal: Math.floor(toNonNegativeNumber(saved.missionsClaimedTotal)),
  });
}

function parseSave(raw: string | null): ParsedSave {
  if (raw == null) return { kind: 'empty' };

  let data: Partial<SaveData>;
  try {
    data = JSON.parse(raw) as Partial<SaveData>;
  } catch {
    return { kind: 'invalid' };
  }
  if (!data || typeof data !== 'object') return { kind: 'invalid' };

  // saves sem o campo `version` são da primeira versão do formato
  const rawVersion = data.version === undefined ? 1 : Number(data.version);
  if (!Number.isInteger(rawVersion) || rawVersion < 1) return { kind: 'invalid' };
  if (rawVersion > SAVE_VERSION) return { kind: 'newer' };

  const migrated = migrateSaveData({
    version: rawVersion,
    savedAt: toNonNegativeNumber(data.savedAt, 0),
    state: data.state as PersistentState,
  });
  if (!migrated) return { kind: 'invalid' };

  const state = parseState(migrated.state);
  if (!state) return { kind: 'invalid' };
  return { kind: 'ok', data: migrated, state };
}

/**
 * Encadeia as migrações de `version` até `targetVersion` (padrão: `SAVE_VERSION`).
 * Devolve `null` se faltar alguma migração no caminho. Nunca rebaixa um save mais novo.
 */
export function migrateSaveData(
  data: SaveData,
  targetVersion: number = SAVE_VERSION,
  migrations: Record<number, SaveMigration> = SAVE_MIGRATIONS,
): SaveData | null {
  const start = Number(data.version);
  if (!Number.isInteger(start) || start < 1 || start > targetVersion) return null;

  let current = data;
  let version = start;
  while (version < targetVersion) {
    const migrate = migrations[version];
    if (!migrate) return null;
    current = { ...migrate(current), version: version + 1 };
    version += 1;
  }
  return { ...current, version: targetVersion };
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function loadGame(now: number = Date.now()): LoadResult {
  const initial = (blockedByNewerVersion: boolean): LoadResult => ({
    state: INITIAL_STATE,
    offline: null,
    recovered: false,
    blockedByNewerVersion,
  });

  try {
    const primary = parseSave(readStorage(SAVE_KEY));
    let loaded: ParsedSave | null = null;
    let recovered = false;
    let blockedByNewerVersion = false;

    if (primary.kind === 'ok') {
      loaded = primary;
    } else if (primary.kind === 'newer') {
      // não carrega nem deixa o autosave sobrescrever um save de versão mais nova
      return initial(true);
    } else {
      const backup = parseSave(readStorage(SAVE_BACKUP_KEY));
      if (backup.kind === 'ok') {
        loaded = backup;
        recovered = true;
      } else if (backup.kind === 'newer') {
        blockedByNewerVersion = true;
      }
    }

    if (!loaded) return initial(blockedByNewerVersion);

    const state: GameState = { ...loaded.state };
    let offline: OfflineReport | null = null;
    const savedAt = loaded.data.savedAt;
    if (savedAt > 0 && state.essencePerSecond > 0) {
      const elapsedSeconds = Math.max(0, (now - savedAt) / 1000);
      const capSeconds = getOfflineCapSeconds(state.upgrades, state.trails, state.seedUpgrades);
      const effectiveSeconds = Math.min(elapsedSeconds, capSeconds);
      const gained = clampGameNumber(state.essencePerSecond * effectiveSeconds * OFFLINE_EFFICIENCY);
      if (elapsedSeconds >= MIN_OFFLINE_SECONDS && gained > 0) {
        offline = {
          seconds: elapsedSeconds,
          gained,
          capped: elapsedSeconds > capSeconds,
          capSeconds,
        };
        state.essence = clampGameNumber(state.essence + gained);
        state.totalEssence = clampGameNumber(state.totalEssence + gained);
        state.lifetimeEssence = clampGameNumber(state.lifetimeEssence + gained);
      }
    }

    return {
      state: applyAchievements(state),
      offline,
      recovered,
      blockedByNewerVersion: false,
    };
  } catch {
    // storage indisponível: começa do zero sem quebrar o jogo
    return initial(false);
  }
}

/** Campos persistidos do estado (o mesmo formato vai para o localStorage e para o backup em texto). */
function toPersistedState(state: GameState): PersistentState {
  return {
    essence: state.essence,
    totalEssence: state.totalEssence,
    lifetimeEssence: state.lifetimeEssence,
    hasClicked: state.hasClicked,
    totalClicks: state.totalClicks,
    playTimeSeconds: state.playTimeSeconds,
    runTimeSeconds: state.runTimeSeconds,
    eventsSeen: state.eventsSeen,
    eventFlags: state.eventFlags,
    wishesCaught: state.wishesCaught,
    maxEraReached: state.maxEraReached,
    challengesDone: state.challengesDone,
    activeChallenge: state.activeChallenge,
    lightSeeds: state.lightSeeds,
    totalLightSeeds: state.totalLightSeeds,
    seedUpgrades: state.seedUpgrades,
    prestigeCount: state.prestigeCount,
    generators: state.generators,
    upgrades: state.upgrades,
    trails: state.trails,
    achievements: state.achievements,
    contractsDone: state.contractsDone,
    missionsDay: state.missionsDay,
    missions: state.missions,
    missionStreak: state.missionStreak,
    missionLastCompleteDay: state.missionLastCompleteDay,
    missionsClaimedTotal: state.missionsClaimedTotal,
  };
}

export function saveGame(state: GameState, now: number = Date.now()): void {
  try {
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      savedAt: now,
      state: toPersistedState(state),
    } satisfies SaveData);

    // Antes de sobrescrever, guarda o save principal atual como backup - mas só se ele
    // ainda for válido (um principal corrompido nunca deve apagar o último backup bom).
    const previous = readStorage(SAVE_KEY);
    if (previous != null && parseSave(previous).kind === 'ok') {
      localStorage.setItem(SAVE_BACKUP_KEY, previous);
    }
    localStorage.setItem(SAVE_KEY, raw);
  } catch {
    // storage cheio/bloqueado: não interrompe o jogo
  }
}

// ---- Backup do save em texto (exportar/importar entre navegadores/dispositivos) ----

/** Prefixo do código de backup (o resto é base64 de um JSON UTF-8). */
export const SAVE_BACKUP_PREFIX = 'WORLDBLOOM1:';
export const SAVE_BACKUP_FORMAT = 'world-bloom-idle-save';
export const SAVE_BACKUP_MAX_LENGTH = 400_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(text: string): Uint8Array | null {
  try {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export type ImportSaveResult =
  | { ok: true; state: GameState; savedAt: number }
  | { ok: false; error: string };

/**
 * Gera o código de backup do progresso atual: "WORLDBLOOM1:" + base64(JSON UTF-8) com o
 * mesmo formato persistido do save (inclui relíquias, missões, eventFlags, conquistas etc.).
 */
export function exportSaveCode(state: GameState, now: number = Date.now()): string {
  const payload = {
    format: SAVE_BACKUP_FORMAT,
    formatVersion: 1,
    savedAt: now,
    state: toPersistedState(state),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return SAVE_BACKUP_PREFIX + bytesToBase64(bytes);
}

/**
 * Lê um backup exportado (código "WORLDBLOOM1:..." ou JSON equivalente), valida e devolve o
 * estado sanitizado (clamps/sanitize do save normal + conquistas resolvidas). NUNCA lança:
 * qualquer problema vira { ok: false, error } com mensagem em português para a UI.
 */
export function importSaveCode(raw: string, now: number = Date.now()): ImportSaveResult {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return { ok: false, error: 'Cole o código de um backup para importar.' };
  if (text.length > SAVE_BACKUP_MAX_LENGTH) {
    return { ok: false, error: 'Código grande demais para ser um backup do World Bloom.' };
  }
  let jsonText = text;
  if (text.startsWith(SAVE_BACKUP_PREFIX)) {
    const b64 = text.slice(SAVE_BACKUP_PREFIX.length).replace(/\s+/g, '');
    const bytes = base64ToBytes(b64);
    if (!bytes) return { ok: false, error: 'Código de backup inválido (base64 corrompido).' };
    try {
      jsonText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return { ok: false, error: 'Código de backup inválido (texto corrompido).' };
    }
  }
  let payload: unknown;
  try {
    payload = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Não foi possível ler o backup: não parece um código ou JSON válido.' };
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'Backup inválido.' };
  }
  const p = payload as Record<string, unknown>;
  let rawState: unknown;
  let savedAt = now;
  if (p.format === SAVE_BACKUP_FORMAT) {
    if (typeof p.formatVersion === 'number' && p.formatVersion > 1) {
      return { ok: false, error: 'Este backup foi criado por uma versão mais nova do jogo.' };
    }
    rawState = p.state;
    savedAt = toNonNegativeNumber(p.savedAt, now);
  } else if ('state' in p && ('version' in p || 'savedAt' in p)) {
    rawState = p.state; // JSON no mesmo formato do save
    savedAt = toNonNegativeNumber(p.savedAt, now);
  } else if (p.generators || p.essence !== undefined) {
    rawState = p; // estado cru (sem envelope)
  } else {
    return { ok: false, error: 'Backup inválido: não encontrei os dados do save.' };
  }
  if (!rawState || typeof rawState !== 'object' || Array.isArray(rawState)) {
    return { ok: false, error: 'Backup inválido: os dados do save estão faltando.' };
  }
  const state = parseState(rawState);
  if (!state) return { ok: false, error: 'Backup inválido: não foi possível carregar o progresso.' };
  // restaura o estado exatamente como foi exportado (sanitizado + derivados recalculados);
  // conquistas/contratos que ficaram prontos são resolvidos pelo applyAchievements do jogo no próximo tick
  return { ok: true, state, savedAt };
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_BACKUP_KEY);
  } catch {
    // ignora
  }
}
