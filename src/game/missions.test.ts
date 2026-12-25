import { describe, expect, it } from 'vitest';
import {
  canClaimMission,
  claimDailyMission,
  ensureDailyMissions,
  formatMissionProgress,
  generateDailyMissions,
  getMissionDetail,
  getMissionMetricValue,
  getMissionProgress,
  getMissionTitle,
  isMissionComplete,
  MISSION_COMPLETE_BONUS,
  MISSION_PLAYTIME_MINUTES,
  MISSION_REWARDS,
  missionDayKey,
  previousDayKey,
} from './missions';
import { INITIAL_STATE, recalcDerived } from './logic';
import type { GameState, MissionMetric, MissionState } from './types';

function makeState(partial: Partial<GameState> = {}): GameState {
  return recalcDerived({
    ...INITIAL_STATE,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    trails: { ...INITIAL_STATE.trails },
    achievements: { ...INITIAL_STATE.achievements },
    ...partial,
  });
}

const DAY = '2026-12-25';
const NEXT = '2026-12-26';

function mission(id: MissionMetric, target: number, baseline = 0, claimed = false): MissionState {
  return { id, target, baseline, claimed };
}

describe('missões diárias (Missões do Dia)', () => {
  it('dia local e dia anterior (viradas de mês/ano em UTC, sem depender de fuso)', () => {
    expect(missionDayKey(new Date(2026, 11, 25, 23, 59, 59))).toBe('2026-12-25');
    expect(missionDayKey(new Date(2026, 0, 1, 0, 0, 1))).toBe('2026-01-01');
    expect(previousDayKey('2026-01-01')).toBe('2025-12-31');
    expect(previousDayKey('2026-03-01')).toBe('2026-02-28');
    expect(previousDayKey('2024-03-01')).toBe('2024-02-29'); // ano bissexto
    expect(previousDayKey('lixo')).toBe('');
  });

  it('sorteio determinístico pelo dia: 3 missões distintas, escaladas pela era e sem contrato/prestígio antes do 1º Renascer', () => {
    const fresh = makeState();
    const a = generateDailyMissions(DAY, fresh);
    const b = generateDailyMissions(DAY, fresh);
    expect(a).toEqual(b);
    expect(a).toHaveLength(3);
    expect(new Set(a.map((m) => m.id)).size).toBe(3);
    for (const m of a) {
      expect(['clicks', 'essence', 'events', 'playTime']).toContain(m.id);
      expect(m.baseline).toBe(0);
      expect(m.claimed).toBe(false);
    }
    // alvos da era 0
    const byId = Object.fromEntries(a.map((m) => [m.id, m.target]));
    if (byId.clicks !== undefined) expect(byId.clicks).toBe(120);
    if (byId.essence !== undefined) expect(byId.essence).toBe(150);
    if (byId.events !== undefined) expect(byId.events).toBe(2);
    if (byId.playTime !== undefined) expect(byId.playTime).toBe(MISSION_PLAYTIME_MINUTES * 60);

    // depois do 1º Renascer entram contratos e prestígio no sorteio, com alvos maiores
    const veteran = makeState({
      totalEssence: 1e24,
      prestigeCount: 5,
      totalClicks: 777,
      lifetimeEssence: 1234.5,
      eventsSeen: 9,
      playTimeSeconds: 4321,
      contractsDone: 12,
    });
    const seen = new Set<MissionMetric>();
    for (let d = 1; d <= 28; d++) {
      const day = `2026-03-${String(d).padStart(2, '0')}`;
      const ms = generateDailyMissions(day, veteran);
      expect(ms).toHaveLength(3);
      expect(new Set(ms.map((m) => m.id)).size).toBe(3);
      for (const m of ms) {
        seen.add(m.id);
        expect(m.baseline).toBe(getMissionMetricValue(veteran, m.id));
        if (m.id === 'clicks') expect(m.target).toBe(120 + 60 * 6);
        if (m.id === 'events') expect(m.target).toBe(3);
        if (m.id === 'contracts') expect(m.target).toBe(3);
        if (m.id === 'prestige') expect(m.target).toBe(2);
        if (m.id === 'essence') expect(m.target).toBe(5e23);
      }
    }
    // ao longo de 28 dias todos os 6 tipos aparecem
    expect(seen.size).toBe(6);
    // dias diferentes tendem a dar combinações diferentes
    const combos = new Set<string>();
    for (let d = 1; d <= 14; d++) combos.add(generateDailyMissions(`2026-04-${String(d).padStart(2, '0')}`, fresh).map((m) => m.id).join(','));
    expect(combos.size).toBeGreaterThan(1);
  });

  it('ensureDailyMissions é idempotente no mesmo dia e troca as missões na virada (baseline = contadores atuais)', () => {
    const start = makeState({ totalClicks: 40, lifetimeEssence: 900 });
    const day1 = ensureDailyMissions(start, DAY);
    expect(day1).not.toBe(start);
    expect(day1.missionsDay).toBe(DAY);
    expect(day1.missions).toHaveLength(3);
    expect(ensureDailyMissions(day1, DAY)).toBe(day1);

    const later = { ...day1, totalClicks: 500, lifetimeEssence: 5000 };
    const day2 = ensureDailyMissions(later, NEXT);
    expect(day2).not.toBe(later);
    expect(day2.missionsDay).toBe(NEXT);
    for (const m of day2.missions) expect(m.baseline).toBe(getMissionMetricValue(later, m.id));
    expect(day2.missionStreak).toBe(0); // ontem não foi completo
  });

  it('progresso é monotônico: gastar essência ou Renascer não faz a barra descer', () => {
    const mEssence = mission('essence', 1000);
    const earned = makeState({ lifetimeEssence: 600, essence: 600 });
    expect(getMissionProgress(earned, mEssence)).toBe(600);
    expect(isMissionComplete(earned, mEssence)).toBe(false);
    expect(canClaimMission(earned, mEssence)).toBe(false);
    // gastou tudo (essência atual 0) — a essência VITALÍCIA continua 600
    const spent = makeState({ lifetimeEssence: 600, essence: 0 });
    expect(getMissionProgress(spent, mEssence)).toBe(600);
    expect(canClaimMission(spent, mEssence)).toBe(false);
    // gerou mais 400 (mesmo já tendo gasto) → completou
    const done = makeState({ lifetimeEssence: 1000, essence: 0 });
    expect(getMissionProgress(done, mEssence)).toBe(1000);
    expect(isMissionComplete(done, mEssence)).toBe(true);
    expect(canClaimMission(done, mEssence)).toBe(true);
    // cliques: baseline conta (só os cliques depois da missão)
    const clicks = mission('clicks', 10, 50);
    expect(getMissionProgress(makeState({ totalClicks: 55 }), clicks)).toBe(5);
    expect(getMissionProgress(makeState({ totalClicks: 60 }), clicks)).toBe(10);
    expect(isMissionComplete(makeState({ totalClicks: 59 }), clicks)).toBe(false);
    // textos
    expect(getMissionTitle('clicks')).toBe('Toques no mundo');
    expect(getMissionDetail(mission('events', 3))).toBe('Presencie 3 eventos cósmicos.');
    expect(getMissionDetail(mission('prestige', 1))).toBe('Renasça 1 vez.');
    expect(getMissionDetail(mission('clicks', 1))).toBe('Faça 1 clique no planeta.');
    expect(getMissionDetail(mission('clicks', 120))).toBe('Faça 120 cliques no planeta.');
    expect(getMissionDetail(mission('contracts', 1))).toBe('Conclua 1 Contrato Cósmico.');
    expect(getMissionDetail(mission('contracts', 3))).toBe('Conclua 3 Contratos Cósmicos.');
    expect(formatMissionProgress(mission('prestige', 2), 1)).toBe('1 / 2');
    expect(formatMissionProgress(mission('playTime', 600), 300)).toBe('5m 0s / 10m 0s');
  });

  it('resgate: paga a recompensa, só uma vez, e a 3ª missão do dia paga o bônus e conta a sequência', () => {
    const base = makeState({
      missionsDay: DAY,
      missions: [mission('clicks', 10, 0), mission('events', 2, 0), mission('essence', 100, 0)],
      totalClicks: 10,
      eventsSeen: 1,
      lifetimeEssence: 200,
      lightSeeds: 5,
      totalLightSeeds: 20,
    });
    // incompleta: não resgata
    expect(claimDailyMission(base, 'events', DAY)).toBe(base);
    // 1ª: cliques (+2)
    const c1 = claimDailyMission(base, 'clicks', DAY);
    expect(c1).not.toBe(base);
    expect(c1.lightSeeds).toBe(5 + MISSION_REWARDS.clicks);
    expect(c1.totalLightSeeds).toBe(20 + MISSION_REWARDS.clicks);
    expect(c1.missions.find((m) => m.id === 'clicks')!.claimed).toBe(true);
    expect(c1.missionsClaimedTotal).toBe(1);
    expect(c1.missionStreak).toBe(0);
    expect(c1.missionLastCompleteDay).toBe('');
    // resgatar de novo não paga nada
    expect(claimDailyMission(c1, 'clicks', DAY)).toBe(c1);
    // 2ª: essência (+3), ainda sem bônus
    const c2 = claimDailyMission(c1, 'essence', DAY);
    expect(c2.lightSeeds).toBe(c1.lightSeeds + MISSION_REWARDS.essence);
    expect(c2.missionLastCompleteDay).toBe('');
    // completa os eventos e resgata a 3ª: +3 da missão +2 de bônus, sequência 1
    const eventsDone = { ...c2, eventsSeen: 2 };
    const c3 = claimDailyMission(eventsDone, 'events', DAY);
    expect(c3.lightSeeds).toBe(c2.lightSeeds + MISSION_REWARDS.events + MISSION_COMPLETE_BONUS);
    expect(c3.totalLightSeeds - c2.totalLightSeeds).toBe(MISSION_REWARDS.events + MISSION_COMPLETE_BONUS);
    expect(c3.missionStreak).toBe(1);
    expect(c3.missionLastCompleteDay).toBe(DAY);
    expect(c3.missionsClaimedTotal).toBe(3);
    expect(c3.missions.every((m) => m.claimed)).toBe(true);

    // Flor das Missões (relíquia): +1 semente por nível em CADA missão resgatada (o bônus das 3 não muda)
    const seedUpgrades = { ...base.seedUpgrades, mission_bloom: 2 };
    const bloom1 = claimDailyMission({ ...base, seedUpgrades }, 'clicks', DAY);
    expect(bloom1.lightSeeds).toBe(base.lightSeeds + MISSION_REWARDS.clicks + 2);
    expect(bloom1.totalLightSeeds).toBe(base.totalLightSeeds + MISSION_REWARDS.clicks + 2);
    expect(c3.missions.every((m) => m.claimed)).toBe(true);
    expect(claimDailyMission(c3, 'events', DAY)).toBe(c3);
  });

  it('virada do dia: claim não resgata missão antiga; completar o dia seguinte mantém a sequência; pular um dia zera', () => {
    const day1Done = makeState({
      missionsDay: DAY,
      missions: [mission('clicks', 1, 0, true), mission('events', 1, 0, true), mission('essence', 1, 0, true)],
      missionStreak: 1,
      missionLastCompleteDay: DAY,
      missionsClaimedTotal: 3,
      totalClicks: 1000,
      lifetimeEssence: 5000,
      eventsSeen: 10,
      playTimeSeconds: 5000,
    });
    // pedir resgate com o dia já virado: só atualiza para as missões novas, sem pagar
    const rolled = claimDailyMission(day1Done, 'clicks', NEXT);
    expect(rolled.missionsDay).toBe(NEXT);
    expect(rolled.lightSeeds).toBe(day1Done.lightSeeds);
    expect(rolled.missionStreak).toBe(1); // ontem (DAY) foi completo → sequência continua
    expect(rolled.missions.every((m) => !m.claimed)).toBe(true);
    // completa tudo no dia seguinte: sequência 2
    const strong: GameState = {
      ...rolled,
      totalClicks: rolled.totalClicks + 1_000_000,
      lifetimeEssence: rolled.lifetimeEssence + 1e45,
      eventsSeen: rolled.eventsSeen + 50,
      playTimeSeconds: rolled.playTimeSeconds + 1_000_000,
      contractsDone: rolled.contractsDone + 100,
      prestigeCount: rolled.prestigeCount + 10,
    };
    let current = strong;
    for (const m of strong.missions) current = claimDailyMission(current, m.id, NEXT);
    expect(current.missions.every((m) => m.claimed)).toBe(true);
    expect(current.missionStreak).toBe(2);
    expect(current.missionLastCompleteDay).toBe(NEXT);
    // se pular um dia (28), a sequência zera
    const skipped = ensureDailyMissions(current, '2026-12-28');
    expect(skipped.missionStreak).toBe(0);
    // ...mas o total resgatado e as recompensas ficam
    expect(skipped.missionsClaimedTotal).toBe(6);
  });
});
