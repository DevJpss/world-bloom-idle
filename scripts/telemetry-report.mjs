#!/usr/bin/env node
// Relatório de telemetria do World Bloom Idle.
// Lê `telemetry/events.ndjson` (gravado pelo coletor do vite.config.ts em dev/preview
// ou por um coletor próprio) e resume o comportamento dos jogadores para balanceamento.
//
// Uso:
//   npm run telemetry:report
//   npm run telemetry:report -- --include-dev
//   npm run telemetry:report -- --file caminho/events.ndjson --json

import { readFile } from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const fileArgIndex = args.indexOf('--file');
const customFile = fileArgIndex >= 0 ? args[fileArgIndex + 1] : null;
const includeDev = flags.has('--include-dev');
const jsonMode = flags.has('--json');

const root = process.cwd();
const files = customFile
  ? [path.resolve(root, customFile)]
  : includeDev
    ? [path.join(root, 'telemetry/events.ndjson'), path.join(root, 'telemetry/dev.ndjson')]
    : [path.join(root, 'telemetry/events.ndjson')];

// Nomes legíveis vindos da lógica do jogo (fallback: ids) — Node 24 lê .ts direto.
let GENERATORS = [];
let UPGRADES = [];
let STAGE_NAMES = [];
let ACHIEVEMENTS = [];
try {
  const logic = await import(new URL('../src/game/logic.ts', import.meta.url).href);
  GENERATORS = logic.GENERATORS ?? [];
  UPGRADES = logic.UPGRADES ?? [];
  STAGE_NAMES = logic.STAGE_NAMES ?? [];
  ACHIEVEMENTS = logic.ACHIEVEMENTS ?? [];
} catch {
  // sem runtime de TS: cai nos ids
}
const totalAchievements = ACHIEVEMENTS.length || 20;
const generatorName = (id) => GENERATORS.find((g) => g.id === id)?.name ?? id;
const upgradeName = (id) => UPGRADES.find((u) => u.id === id)?.name ?? id;
const upgradeCost = (id) => UPGRADES.find((u) => u.id === id)?.cost ?? null;

function fmtNum(n) {
  if (n == null || !Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (abs >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (abs >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(Math.round(n));
}

function fmtDur(ms) {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m < 60) return `${m}m${String(sec).padStart(2, '0')}s`;
  const h = Math.floor(m / 60);
  return `${h}h${String(m % 60).padStart(2, '0')}`;
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function fmtDate(epoch) {
  if (!epoch) return '—';
  try {
    return new Date(epoch).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '—';
  }
}

const lines = [];
for (const file of files) {
  try {
    const text = await readFile(file, 'utf8');
    lines.push(...text.split('\n').filter((l) => l.trim().length > 0));
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err;
  }
}

if (lines.length === 0) {
  console.log('Nenhum evento de telemetria encontrado em:');
  for (const f of files) console.log('  ' + path.relative(root, f));
  console.log(
    '\nAbra o jogo (preview/túnel, sem ?dev=1 para contar como jogador), jogue alguns minutos e rode de novo.\n' +
      'Eventos de `npm run dev` ou `?dev=1` ficam em telemetry/dev.ndjson (use --include-dev para incluir).',
  );
  process.exit(0);
}

// ---- agrupa por sessão, deduplicando reenvios ----
const sessions = new Map();
let malformed = 0;
for (const line of lines) {
  let record;
  try {
    record = JSON.parse(line);
  } catch {
    malformed++;
    continue;
  }
  if (!record || typeof record !== 'object' || !Array.isArray(record.events)) {
    malformed++;
    continue;
  }
  if (record.dev === true && !includeDev && !customFile) continue;
  const sessionId = typeof record.sessionId === 'string' ? record.sessionId : 'sessao-desconhecida';
  const playerId = typeof record.playerId === 'string' ? record.playerId : 'jogador-desconhecido';
  let session = sessions.get(sessionId);
  if (!session) {
    session = { sessionId, playerId, dev: record.dev === true, events: new Map() };
    sessions.set(sessionId, session);
  }
  for (const event of record.events) {
    if (!event || typeof event !== 'object') continue;
    if (typeof event.name !== 'string' || !Number.isFinite(event.ms) || !Number.isFinite(event.at)) continue;
    const key = JSON.stringify(event);
    if (!session.events.has(key)) session.events.set(key, event);
  }
}

const SNAPSHOT_EVENTS = new Set(['session_start', 'heartbeat', 'session_end']);
for (const session of sessions.values()) {
  const events = [...session.events.values()].sort((a, b) => a.at - b.at || a.ms - b.ms);
  session.eventsList = events;
  session.snapshots = events.filter((e) => SNAPSHOT_EVENTS.has(e.name) && Number.isFinite(e.totalEssence));
  session.final = session.snapshots.at(-1) ?? null;
  session.firstAt = events[0]?.at ?? null;
  session.lastAt = events.at(-1)?.at ?? null;
  session.durationMs = events.length ? Math.max(...events.map((e) => e.ms)) : 0;
  session.ended = events.some((e) => e.name === 'session_end');
  session.eventsByName = new Map();
  for (const event of events) {
    const list = session.eventsByName.get(event.name) ?? [];
    list.push(event);
    session.eventsByName.set(event.name, list);
  }
  session.first = (predicate) => events.find(predicate) ?? null;
}
const sessionList = [...sessions.values()];
if (sessionList.length === 0) {
  console.log('Os arquivos existem, mas nenhuma sessão válida foi encontrada (eventos de dev são ignorados sem --include-dev).');
  process.exit(0);
}

// ---- jogadores ----
const players = new Map();
for (const session of sessionList) {
  let player = players.get(session.playerId);
  if (!player) {
    player = { playerId: session.playerId, sessions: [], firstAt: session.firstAt, lastAt: session.lastAt };
    players.set(session.playerId, player);
  }
  player.sessions.push(session);
  if (session.firstAt != null) player.firstAt = Math.min(player.firstAt ?? session.firstAt, session.firstAt);
  if (session.lastAt != null) player.lastAt = Math.max(player.lastAt ?? session.lastAt, session.lastAt);
}
const playerList = [...players.values()].sort((a, b) => (b.lastAt ?? 0) - (a.lastAt ?? 0));
for (const player of playerList) {
  player.sessions.sort((a, b) => (a.firstAt ?? 0) - (b.firstAt ?? 0));
  player.observedMs = player.sessions.reduce((sum, s) => sum + s.durationMs, 0);
  player.latest = player.sessions.at(-1) ?? null;
  player.final = player.latest?.final ?? null;
}

// ---- marcos (funil de progressão; tempos medidos desde o início da sessão) ----
const milestoneDefs = [
  { key: 'primeiro gerador', test: (e) => e.name === 'buy_generator' && e.count > 0 },
  { key: '1º upgrade', test: (e) => e.name === 'buy_upgrade' },
  { key: 'estágio 1 · Esfriando', test: (e) => e.name === 'stage_up' && e.level === 1 },
  { key: '1ª Semente Mágica', test: (e) => e.name === 'buy_generator' && e.id === 'seed' },
  { key: 'estágio 2 · Brotando', test: (e) => e.name === 'stage_up' && e.level === 2 },
  { key: 'estágio 3 · Florescendo', test: (e) => e.name === 'stage_up' && e.level === 3 },
  { key: 'estágio 4 · Mundo Vivo', test: (e) => e.name === 'stage_up' && e.level === 4 },
  { key: '1ª Cabana', test: (e) => e.name === 'buy_generator' && e.id === 'village' },
  { key: '1ª Oficina', test: (e) => e.name === 'buy_generator' && e.id === 'workshop' },
  { key: '1º Templo', test: (e) => e.name === 'buy_generator' && e.id === 'temple' },
  { key: 'estágio 5 · Mundo Radiante', test: (e) => e.name === 'stage_up' && e.level === 5 },
  { key: '1º Observatório', test: (e) => e.name === 'buy_generator' && e.id === 'observatory' },
  { key: '1ª Fonte dos Desejos', test: (e) => e.name === 'buy_generator' && e.id === 'fountain' },
  { key: '1º Portal Estelar', test: (e) => e.name === 'buy_generator' && e.id === 'portal' },
  { key: 'estágio 6 · Mundo Estelar', test: (e) => e.name === 'stage_up' && e.level === 6 },
  { key: '1º Foguete Semente', test: (e) => e.name === 'buy_generator' && e.id === 'rocket' },
  { key: '1ª Estação Orbital', test: (e) => e.name === 'buy_generator' && e.id === 'station' },
  { key: '1º Farol Estelar', test: (e) => e.name === 'buy_generator' && e.id === 'beacon' },
  { key: 'estágio 7 · Mundo Singular', test: (e) => e.name === 'stage_up' && e.level === 7 },
  { key: '1ª Forja Estelar', test: (e) => e.name === 'buy_generator' && e.id === 'forge' },
  { key: '1º Manto Solar', test: (e) => e.name === 'buy_generator' && e.id === 'dyson' },
  { key: '1ª Singularidade', test: (e) => e.name === 'buy_generator' && e.id === 'singularity' },
  { key: 'estágio 8 · Mundo Infinito', test: (e) => e.name === 'stage_up' && e.level === 8 },
  { key: '1º Núcleo de Quasar', test: (e) => e.name === 'buy_generator' && e.id === 'quasar' },
  { key: '1º Berçário Estelar', test: (e) => e.name === 'buy_generator' && e.id === 'nebula' },
  { key: '1ª Semente do Infinito', test: (e) => e.name === 'buy_generator' && e.id === 'infinity' },
  { key: 'estágio 9 · Mundo dos Sonhos', test: (e) => e.name === 'stage_up' && e.level === 9 },
  { key: '1ª Nuvem de Sonhos', test: (e) => e.name === 'buy_generator' && e.id === 'dream' },
  { key: '1ª Estrela Adormecida', test: (e) => e.name === 'buy_generator' && e.id === 'starlight' },
  { key: '1º Coração do Cosmos', test: (e) => e.name === 'buy_generator' && e.id === 'heart' },
  { key: '1ª Aurora cósmica', test: (e) => e.name === 'space_event' && e.kind === 'aurora' },
  { key: '1º Cometa de sementes', test: (e) => e.name === 'space_event' && e.kind === 'comet' },
  { key: '1ª Supernova', test: (e) => e.name === 'space_event' && e.kind === 'supernova' },
  { key: '1º nível de trilha', test: (e) => e.name === 'buy_trail' },
  { key: '1º contrato cósmico', test: (e) => e.name === 'contract_done' },
  { key: '1ª relíquia de luz', test: (e) => e.name === 'buy_seed_upgrade' },
  { key: '1ª missão diária resgatada', test: (e) => e.name === 'mission_claim' },
  { key: '1º Orbe de Desejo', test: (e) => e.name === 'wish_collect' },
  { key: '1º Renascer', test: (e) => e.name === 'prestige' },
  // "platina": evento `achievement` leva o total de conquistas desbloqueadas no momento
  { key: `todas as conquistas (${totalAchievements})`, test: (e) => e.name === 'achievement' && e.total >= totalAchievements },
];
const milestones = milestoneDefs.map((def) => {
  const times = [];
  for (const session of sessionList) {
    const hit = session.first(def.test);
    if (hit) times.push(hit.ms);
  }
  return { key: def.key, sessions: times.length, medianMs: median(times) };
});

// ---- compras ----
const generatorStats = new Map();
for (const def of GENERATORS) generatorStats.set(def.id, { id: def.id, units: 0, buys: 0, sessions: new Set(), cost: 0, times: [] });
for (const session of sessionList) {
  for (const e of session.eventsByName.get('buy_generator') ?? []) {
    if (typeof e.id !== 'string') continue;
    if (!generatorStats.has(e.id)) generatorStats.set(e.id, { id: e.id, units: 0, buys: 0, sessions: new Set(), cost: 0, times: [] });
    const stat = generatorStats.get(e.id);
    stat.units += Number.isFinite(e.count) ? e.count : 0;
    stat.buys += 1;
    stat.sessions.add(session.sessionId);
    stat.cost += Number.isFinite(e.cost) ? e.cost : 0;
    if (stat.times.length === 0 || e.ms < stat.times[0]) stat.times.push(e.ms);
  }
}
// tempo até a PRIMEIRA compra de cada gerador por sessão
const generatorFirstBuy = new Map();
for (const session of sessionList) {
  for (const e of session.eventsByName.get('buy_generator') ?? []) {
    if (typeof e.id !== 'string') continue;
    const map = generatorFirstBuy.get(e.id) ?? new Map();
    const current = map.get(session.sessionId);
    if (current == null || e.ms < current) map.set(session.sessionId, e.ms);
    generatorFirstBuy.set(e.id, map);
  }
}

const upgradeIds = UPGRADES.length ? UPGRADES.map((u) => u.id) : [];
for (const session of sessionList) {
  for (const e of session.eventsByName.get('buy_upgrade') ?? []) {
    if (typeof e.id === 'string' && !upgradeIds.includes(e.id)) upgradeIds.push(e.id);
  }
}
const upgradeStats = upgradeIds.map((id) => {
  const sessionsSet = new Set();
  const times = [];
  for (const session of sessionList) {
    const hits = (session.eventsByName.get('buy_upgrade') ?? []).filter((e) => e.id === id);
    if (hits.length) {
      sessionsSet.add(session.sessionId);
      times.push(Math.min(...hits.map((e) => e.ms)));
    }
  }
  return { id, cost: upgradeCost(id), sessions: sessionsSet.size, times, medianMs: median(times) };
});
// ordena como na loja (custo) quando conhecido
upgradeStats.sort((a, b) => (a.cost ?? Infinity) - (b.cost ?? Infinity));

// ---- eventos espaciais, offline, reset ----
const spaceCounts = {};
for (const session of sessionList) {
  for (const e of session.eventsByName.get('space_event') ?? []) {
    const kind = String(e.kind ?? '?');
    spaceCounts[kind] = (spaceCounts[kind] ?? 0) + 1;
  }
}
const wishCounts = {};
for (const session of sessionList) {
  for (const e of session.eventsByName.get('wish_collect') ?? []) {
    const kind = String(e.kind ?? '?');
    wishCounts[kind] = (wishCounts[kind] ?? 0) + 1;
  }
}
const offlineReturns = sessionList.flatMap((s) => (s.eventsByName.get('offline_return') ?? []).map((e) => ({ ...e, sessionId: s.sessionId })));
const resets = sessionList.reduce((n, s) => n + (s.eventsByName.get('save_reset')?.length ?? 0), 0);
const heartbeats = sessionList.reduce((n, s) => n + (s.eventsByName.get('heartbeat')?.length ?? 0), 0);

// ---- onde os jogadores param ----
const stageCounts = {};
const lastGoalCounts = {};
let stuckPrestigeReady = 0;
let finishedTempleFinally = 0;
for (const session of sessionList) {
  const snap = session.final;
  if (!snap) continue;
  const stageLabel = snap.stageName ?? STAGE_NAMES[snap.stage] ?? `estágio ${snap.stage}`;
  const found = typeof snap.foundText === 'string' ? snap.foundText : null;
  void found;
  const label = stageLabel ?? '—';
  stageCounts[label] = (stageCounts[label] ?? 0) + 1;
  if (typeof snap.goal === 'string') {
    const goalKey = `${snap.goal}${snap.goalReady ? ' · pronto' : ''}`;
    lastGoalCounts[goalKey] = (lastGoalCounts[goalKey] ?? 0) + 1;
  }
  if (snap.goal === 'prestige' && snap.goalReady === true) stuckPrestigeReady++;
  if (Number.isFinite(snap.generators?.temple) && snap.generators.temple >= 1) finishedTempleFinally++;
}

const durations = sessionList.map((s) => s.durationMs);
const playersWhoPrestiged = playerList.filter((p) => p.sessions.some((s) => (s.final?.prestigeCount ?? 0) >= 1 || s.eventsByName.has('prestige'))).length;
const summary = {
  generatedAt: new Date().toISOString(),
  files: files.map((f) => path.relative(root, f)),
  includeDev,
  malformedLines: malformed,
  totals: {
    players: playerList.length,
    sessions: sessionList.length,
    endedSessions: sessionList.filter((s) => s.ended).length,
    medianSessionMs: median(durations),
    heartbeats,
    resets,
    playersWhoPrestiged,
    stuckPrestigeReady,
    sessionsEndingWithTemple: finishedTempleFinally,
  },
  milestones,
  generators: [...generatorStats.values()].map((g) => ({
    id: g.id,
    name: generatorName(g.id),
    unitsBought: g.units,
    buyEvents: g.buys,
    sessions: g.sessions.size,
    spent: Math.round(g.cost),
    medianFirstBuyMs: median([...(generatorFirstBuy.get(g.id)?.values() ?? [])]),
  })),
  upgrades: upgradeStats.map((u) => ({
    id: u.id,
    name: upgradeName(u.id),
    cost: u.cost,
    sessions: u.sessions,
    medianMs: u.medianMs,
  })),
  spaceEvents: spaceCounts,
  wishOrbs: wishCounts,
  offlineReturns: {
    count: offlineReturns.length,
    medianSeconds: median(offlineReturns.map((e) => e.seconds ?? 0)),
    capped: offlineReturns.filter((e) => e.capped === true).length,
  },
  finalStageCounts: stageCounts,
  lastGoalCounts,
  players: playerList.map((p) => ({
    playerId: p.playerId,
    sessions: p.sessions.length,
    observedMs: p.observedMs,
    firstAt: p.firstAt,
    lastAt: p.lastAt,
    final: p.final,
  })),
};

if (jsonMode) {
  console.log(JSON.stringify(summary, null, 2));
  process.exit(0);
}

// ---- saída legível ----
const W = 66;
const line = (ch = '─') => console.log(ch.repeat(W));
const pct = (n, total) => (total > 0 ? `${Math.round((n / total) * 100)}%` : '0%');

console.log('\nWORLD BLOOM IDLE — RELATÓRIO DE TELEMETRIA');
console.log(`arquivos: ${summary.files.join(', ')}${includeDev ? ' (incluindo dev)' : ''}`);
console.log(`gerado em: ${fmtDate(Date.now())}`);
line();
console.log(`Jogadores: ${summary.totals.players}   Sessões: ${summary.totals.sessions} (${summary.totals.endedSessions} com session_end)`);
console.log(`Duração observada por sessão (mediana): ${fmtDur(summary.totals.medianSessionMs)}   Heartbeats: ${heartbeats}   Resets: ${resets}`);
console.log(`Jogadores que já renasceram: ${playersWhoPrestiged}/${summary.totals.players}   Pararam com Renascer pronto: ${stuckPrestigeReady} sessões`);
if (malformed > 0) console.log(`Linhas inválidas ignoradas: ${malformed}`);

console.log('\nFUNIL / MARCOS (alcançados dentro da sessão, tempo desde abrir o jogo)');
for (const m of summary.milestones) {
  console.log(`  ${m.key.padEnd(26)} ${String(m.sessions).padStart(3)}/${summary.totals.sessions} (${pct(m.sessions, summary.totals.sessions).padStart(4)})  mediana ${fmtDur(m.medianMs)}`);
}

console.log('\nGERADORES (compras registradas)');
for (const g of summary.generators) {
  if (g.unitsBought === 0 && g.sessions === 0) continue;
  console.log(`  ${g.name.padEnd(18)} ${String(g.unitsBought).padStart(5)} un.  ${String(g.sessions).padStart(3)} sessões  gasto ${fmtNum(g.spent).padStart(7)}  1ª compra mediana ${fmtDur(g.medianFirstBuyMs)}`);
}

console.log('\nUPGRADES (por sessão; ordem da loja)');
for (const u of summary.upgrades) {
  const costLabel = u.cost != null ? fmtNum(u.cost) : '?';
  console.log(`  ${u.name.padEnd(20)} ${costLabel.padStart(6)}  ${String(u.sessions).padStart(3)} sessões (${pct(u.sessions, summary.totals.sessions).padStart(4)})  mediana ${fmtDur(u.medianMs)}`);
}

console.log('\nEVENTOS ESPACIAIS (disparados)');
const spaceEntries = Object.entries(spaceCounts);
if (spaceEntries.length === 0) console.log('  nenhum ainda');
for (const [kind, count] of spaceEntries) console.log(`  ${kind.padEnd(10)} ${count}`);

console.log('\nORBES DE DESEJO (coletados)');
const wishEntries = Object.entries(wishCounts);
if (wishEntries.length === 0) console.log('  nenhum ainda');
for (const [kind, count] of wishEntries) console.log(`  ${kind.padEnd(10)} ${count}`);

console.log('\nRETORNOS OFFLINE');
console.log(`  ${offlineReturns.length} retornos com ganho offline  ·  mediana ${fmtDur((summary.offlineReturns.medianSeconds ?? 0) * 1000)} fora  ·  ${summary.offlineReturns.capped} atingiram o teto`);

console.log('\nONDE PARARAM (snapshot final de cada sessão)');
console.log('  Era: ' + Object.entries(stageCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(' · '));
const goalsTop = Object.entries(lastGoalCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log('  Último objetivo: ' + (goalsTop.length ? goalsTop.map(([k, v]) => `${k} (${v})`).join(' · ') : '—'));

console.log('\nJOGADORES (mais recentes primeiro)');
const MAX_ROWS = 30;
for (const p of summary.players.slice(0, MAX_ROWS)) {
  const f = p.final;
  const era = f?.stageName ?? '—';
  const goal = f?.goal ? `${f.goal}${f.goalReady ? ' (pronto)' : ''}` : '—';
  const extra = f
    ? `total ${fmtNum(f.totalEssence)} · ${f.prestigeCount} renascer(es) · ${f.upgradesCount} upgrades · ${f.clicks} cliques · ${f.achievementsCount ?? '?'}/${totalAchievements} conquistas`
    : 'sem snapshot';
  console.log(`  ${p.playerId.slice(0, 12).padEnd(12)} ${String(p.sessions).padStart(2)} sess.  ${fmtDur(p.observedMs).padStart(6)}  ${era.padEnd(12)} ${extra}`);
  console.log(`               objetivo: ${goal}  ·  visto por último ${fmtDate(p.lastAt)}`);
}
if (summary.players.length > MAX_ROWS) console.log(`  ... e mais ${summary.players.length - MAX_ROWS} jogadores (use --json para a lista completa)`);
line();
console.log('Dica: tempos de marco são "desde abrir o jogo" e só contam eventos da sessão;');
console.log('para ver jogadores que voltaram, compare os snapshots (playTimeSeconds) entre sessões.');
