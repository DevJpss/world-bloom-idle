/**
 * Ciclo dia/noite do mundo (usado pela janela de close-up e sincronizado com o
 * terminador do planeta na cena). Um dia completo dura 2 minutos:
 * fase 0 = nascer do sol, 0.25 = meio-dia, 0.5 = pôr do sol, 0.75 = meia-noite.
 * Tudo é função pura do tempo (em ms), então dá para testar e adiantar no dev.
 */

export const DAY_CYCLE_MS = 120_000;

export type SkyMoment = 'dawn' | 'day' | 'dusk' | 'night';

export type SkyState = {
  /** 0..1 (0 = nascer do sol, 0.25 = meio-dia, 0.5 = pôr do sol, 0.75 = meia-noite) */
  phase: number;
  /** 0..1: 0 à noite, 1 ao meio-dia */
  daylight: number;
  /** 0..1: 0 de dia, 1 à meia-noite */
  night: number;
  /** posição do sol na janela, em % (0..100) */
  sunX: number;
  sunY: number;
  /** posição da lua na janela, em % (0..100) */
  moonX: number;
  moonY: number;
  moment: SkyMoment;
};

export const SKY_MOMENT_LABELS: Record<SkyMoment, string> = {
  dawn: 'Amanhecer',
  day: 'Dia',
  dusk: 'Anoitecer',
  night: 'Noite',
};

/** Normaliza a fase para 0..1 (funciona com tempos negativos também). */
export function normalizePhase(phase: number): number {
  return ((phase % 1) + 1) % 1;
}

/** Deriva o estado do céu a partir da fase 0..1 (sem depender do relógio). */
export function getSkyFromPhase(rawPhase: number): SkyState {
  const phase = normalizePhase(rawPhase);
  const elevation = Math.sin(phase * Math.PI * 2); // 1 ao meio-dia, -1 à meia-noite
  const daylight = Math.max(0, elevation);
  const night = Math.max(0, -elevation);

  // sol: nasce à esquerda (fase 0), cruza o céu e se põe à direita (fase 0.5)
  const dayT = Math.min(1, phase / 0.5);
  const sunX = 10 + 80 * dayT;
  const sunY = 60 - 34 * Math.sin(dayT * Math.PI);

  // lua: nasce à esquerda quando anoitece (fase 0.5), cruza e some no amanhecer
  const nightT = Math.min(1, Math.max(0, (phase - 0.5) / 0.5));
  const moonX = 12 + 76 * nightT;
  const moonY = 58 - 30 * Math.sin(nightT * Math.PI);

  let moment: SkyMoment;
  if (elevation > 0.25) moment = 'day';
  else if (elevation < -0.25) moment = 'night';
  else if (phase < 0.25 || phase > 0.75) moment = 'dawn';
  else moment = 'dusk';

  return { phase, daylight, night, sunX, sunY, moonX, moonY, moment };
}

/** Estado do céu para um instante (ms desde a época). */
export function getSkyState(nowMs: number, cycleMs: number = DAY_CYCLE_MS): SkyState {
  const safeCycle = cycleMs > 0 ? cycleMs : DAY_CYCLE_MS;
  return getSkyFromPhase(nowMs / safeCycle);
}
