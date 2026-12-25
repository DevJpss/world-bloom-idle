import { formatDuration, formatNumber, getSeedUpgradeBonus, getWorldStage, STAGE_THRESHOLDS } from './logic';
import type { GameState, MissionMetric, MissionState } from './types';

/**
 * Missões diárias ("Missões do Dia"): 3 objetivos por dia local, sorteados de forma
 * determinística a partir da data (AAA-MM-DD) e escalados pela era do jogador.
 *
 * Progresso = valor atual da métrica − baseline (valor no momento em que a missão nasceu).
 * Todas as métricas são contadores vitalícios/monotônicos (cliques totais, essência vitalícia,
 * eventos vistos, tempo de jogo, contratos concluídos, Renasceres), então a barra de progresso
 * NUNCA desce — nem quando o jogador gasta essência ou Renasce.
 *
 * Resgatar cada missão paga sementes na hora; resgatar as 3 do dia paga um bônus e aumenta a
 * sequência (streak), que zera se um dia passar sem completar as 3.
 */

export const MISSION_REWARDS: Record<MissionMetric, number> = {
  clicks: 2,
  essence: 3,
  events: 3,
  playTime: 2,
  contracts: 3,
  prestige: 4,
};

/** Sementes extras ao resgatar as 3 missões do mesmo dia. */
export const MISSION_COMPLETE_BONUS = 2;
/** Minutos de jogo ativos pedidos pela missão de presença. */
export const MISSION_PLAYTIME_MINUTES = 10;

export const MISSION_METRICS: MissionMetric[] = ['clicks', 'essence', 'events', 'playTime', 'contracts', 'prestige'];

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Dia local no formato YYYY-MM-DD (o dia vira à meia-noite do relógio do aparelho). */
export function missionDayKey(now: Date | number = Date.now()): string {
  const d = typeof now === 'number' ? new Date(now) : now;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Dia anterior a um YYYY-MM-DD (aritmética em UTC para não sofrer com horário de verão). */
export function previousDayKey(dayKey: string): string {
  if (!DAY_RE.test(dayKey)) return '';
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d) - 86400000);
  return date.toISOString().slice(0, 10);
}

/** Hash FNV-1a de uma string (semente determinística do sorteio do dia). */
function hashDay(dayKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Gerador pseudoaleatório determinístico (mulberry32). */
function seededRandom(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Valor atual de uma métrica de missão (sempre monotônica). */
export function getMissionMetricValue(
  state: Pick<
    GameState,
    'totalClicks' | 'lifetimeEssence' | 'eventsSeen' | 'playTimeSeconds' | 'contractsDone' | 'prestigeCount'
  >,
  metric: MissionMetric,
): number {
  switch (metric) {
    case 'clicks':
      return state.totalClicks;
    case 'essence':
      return state.lifetimeEssence;
    case 'events':
      return state.eventsSeen;
    case 'playTime':
      return state.playTimeSeconds;
    case 'contracts':
      return state.contractsDone;
    case 'prestige':
      return state.prestigeCount;
  }
}

/** Alvo de essência gerada na era atual (meio caminho do limiar da era, mínimo 150). */
function essenceTarget(eraLevel: number): number {
  const idx = Math.max(1, Math.min(STAGE_THRESHOLDS.length - 1, eraLevel));
  return Math.max(150, Math.ceil(STAGE_THRESHOLDS[idx] * 0.5));
}

type MissionTemplate = { id: MissionMetric; target: number };

/** Alvos das missões disponíveis para o estado (as de contrato/prestígio só após o 1º Renascer). */
function missionPool(state: GameState): MissionTemplate[] {
  const era = getWorldStage(state.totalEssence).level;
  const pool: MissionTemplate[] = [
    { id: 'clicks', target: 120 + 60 * Math.min(era, 6) },
    { id: 'essence', target: essenceTarget(era) },
    { id: 'events', target: 2 + (era >= 4 ? 1 : 0) },
    { id: 'playTime', target: MISSION_PLAYTIME_MINUTES * 60 },
  ];
  if (state.prestigeCount >= 1) {
    pool.push({ id: 'contracts', target: 2 + (era >= 5 ? 1 : 0) });
    pool.push({ id: 'prestige', target: state.prestigeCount >= 4 ? 2 : 1 });
  }
  return pool;
}

/** Sorteia as 3 missões do dia (determinístico pela data; mesma data = mesmas missões). */
export function generateDailyMissions(dayKey: string, state: GameState): MissionState[] {
  const random = seededRandom(hashDay(dayKey));
  const pool = missionPool(state);
  // Fisher-Yates com o gerador determinístico
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3).map((tpl) => ({
    id: tpl.id,
    target: Math.max(1, Math.floor(tpl.target)),
    baseline: getMissionMetricValue(state, tpl.id),
    claimed: false,
  }));
}

/**
 * Garante que o estado tem as missões do dia informado. Idempotente: se já está no dia
 * (e há 3 missões) devolve a MESMA referência. Ao virar o dia, gera novas missões com
 * baseline = valores atuais; a sequência continua só se o dia anterior foi completo.
 */
export function ensureDailyMissions(state: GameState, dayKey: string): GameState {
  if (state.missionsDay === dayKey && state.missions.length === 3) return state;
  return {
    ...state,
    missionsDay: dayKey,
    missions: generateDailyMissions(dayKey, state),
    missionStreak: state.missionLastCompleteDay === previousDayKey(dayKey) ? state.missionStreak : 0,
  };
}

/** Progresso de uma missão (0..target), a partir do baseline. */
export function getMissionProgress(state: GameState, mission: MissionState): number {
  const value = getMissionMetricValue(state, mission.id) - mission.baseline;
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(mission.target, value));
}

export function isMissionComplete(state: GameState, mission: MissionState): boolean {
  return getMissionProgress(state, mission) >= mission.target;
}

export function canClaimMission(state: GameState, mission: MissionState): boolean {
  return !mission.claimed && isMissionComplete(state, mission);
}


/** Título/detalhe/ícone textual de cada métrica (ícone fica na UI). */
export const MISSION_COPY: Record<MissionMetric, { title: string; verb: string }> = {
  clicks: { title: 'Toques no mundo', verb: 'cliques no planeta' },
  essence: { title: 'Colheita do dia', verb: 'de essência gerada' },
  events: { title: 'Olhos no céu', verb: 'eventos cósmicos presenciados' },
  playTime: { title: 'Presença', verb: 'minutos de jogo ativo' },
  contracts: { title: 'Serviço cósmico', verb: 'Contratos Cósmicos concluídos' },
  prestige: { title: 'Recomeço', verb: 'Renasceres' },
};

export function getMissionTitle(metric: MissionMetric): string {
  return MISSION_COPY[metric].title;
}

export function getMissionDetail(mission: MissionState): string {
  switch (mission.id) {
    case 'clicks':
      return `Faça ${formatNumber(mission.target)} ${mission.target === 1 ? 'clique' : 'cliques'} no planeta.`;
    case 'essence':
      return `Gere ${formatNumber(mission.target)} de essência.`;
    case 'events':
      return `Presencie ${mission.target} ${mission.target === 1 ? 'evento cósmico' : 'eventos cósmicos'}.`;
    case 'playTime':
      return `Jogue por ${formatDuration(mission.target)}.`;
    case 'contracts':
      return `Conclua ${mission.target} ${mission.target === 1 ? 'Contrato Cósmico' : 'Contratos Cósmicos'}.`;
    case 'prestige':
      return `Renasça ${mission.target} ${mission.target === 1 ? 'vez' : 'vezes'}.`;
  }
}

/** Texto curto do progresso atual (ex.: "3/10 min", "12/150 cliques"). */
export function formatMissionProgress(mission: MissionState, progress: number): string {
  if (mission.id === 'playTime') return `${formatDuration(Math.floor(progress))} / ${formatDuration(mission.target)}`;
  if (mission.id === 'events' || mission.id === 'contracts' || mission.id === 'prestige') {
    return `${Math.floor(progress)} / ${mission.target}`;
  }
  return `${formatNumber(progress)} / ${formatNumber(mission.target)}`;
}

/**
 * Resgata uma missão do dia (paga a recompensa em sementes). Se o dia já virou, apenas
 * atualiza para as missões novas (sem resgatar). Ao resgatar a 3ª missão do dia paga o
 * bônus (MISSION_COMPLETE_BONUS), atualiza a sequência e marca o dia como completo.
 */
export function claimDailyMission(state: GameState, id: MissionMetric, dayKey: string): GameState {
  const current = ensureDailyMissions(state, dayKey);
  if (current !== state) return current; // dia virou: não dá para resgatar missão do dia anterior
  const index = current.missions.findIndex((m) => m.id === id);
  if (index < 0) return state;
  const mission = current.missions[index];
  if (mission.claimed || !isMissionComplete(current, mission)) return state;

  // recompensa da missão + bônus da relíquia "Flor das Missões" (+1 semente por nível em cada missão resgatada)
  let reward = MISSION_REWARDS[mission.id] + Math.round(getSeedUpgradeBonus(current.seedUpgrades, 'mission_bloom'));
  const missions = current.missions.map((m, i) => (i === index ? { ...m, claimed: true } : m));
  const allDone = missions.every((m) => m.claimed);
  let missionStreak = current.missionStreak;
  let missionLastCompleteDay = current.missionLastCompleteDay;
  if (allDone && missionLastCompleteDay !== dayKey) {
    missionStreak = missionLastCompleteDay === previousDayKey(dayKey) ? current.missionStreak + 1 : 1;
    missionLastCompleteDay = dayKey;
    reward += MISSION_COMPLETE_BONUS;
  }
  return {
    ...current,
    missions,
    missionStreak,
    missionLastCompleteDay,
    missionsClaimedTotal: current.missionsClaimedTotal + 1,
    lightSeeds: current.lightSeeds + reward,
    totalLightSeeds: Math.max(current.lightSeeds, current.totalLightSeeds ?? current.lightSeeds) + reward,
  };
}
