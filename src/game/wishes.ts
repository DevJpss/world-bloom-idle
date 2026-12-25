import {
  applyAchievements,
  clampGameNumber,
  formatNumber,
  formatRate,
  getLifetimeSeeds,
  getSeedUpgradeLevel,
  getWorldStage,
  recalcDerived,
} from './logic';
import type { GameState, SeedUpgradeId, WishKind } from './types';

/**
 * Orbes de Desejo: orbes dourados que aparecem de tempos em tempos na cena (o primeiro
 * por volta de 70s, depois a cada 1,5–3 min), duram 12s e, quando clicados, realizam um
 * desejo aleatório. São o momento de "sorte" do jogo: recompensam quem está presente.
 *
 *   - windfall (Chuva de Essência): ganho imediato de ~90s de produção;
 *   - frenzy (Frenesi de Luz): produção ×3 por 25s (vira o buff ativo, como um evento);
 *   - seeds (Semente da Sorte): +1 Semente de Luz (cresce com a era; o dobro em eras altas).
 *
 * A relíquia "Desejo Eterno" (wish_luck) deixa os orbes +25% mais fortes por nível.
 * Coletar um orbe soma em `wishesCaught` (vitalício) e pode desbloquear conquistas.
 */

export const WISH_FIRST_DELAY_MS = 70_000;
export const WISH_GAP_MIN_MS = 95_000;
export const WISH_GAP_MAX_MS = 185_000;
/** Tempo que o orbe fica na cena antes de escapar (se a aba ficar escondida, ele espera você voltar). */
export const WISH_LIFETIME_MS = 12_000;

export const WISH_WINDFALL_SECONDS = 90;
export const WISH_FRENZY_BASE_MULT = 3;
export const WISH_FRENZY_SECONDS = 25;
export const WISH_SEED_BASE = 1;
/** A cada quantos níveis de era a Semente da Sorte rende +1 semente. */
export const WISH_SEED_ERA_STEP = 3;
/** Força ganha por nível da relíquia "Desejo Eterno". */
export const WISH_LUCK_PER_LEVEL = 0.25;
/** Bússola dos Desejos ("wish_compass"): -8% no intervalo entre orbes por nível (mín. ×0,25). */
export const WISH_COMPASS_GAP_PER_LEVEL = 0.08;
/** Bússola dos Desejos: +2s de vida do orbe na cena por nível. */
export const WISH_COMPASS_LIFE_PER_LEVEL = 2_000;

export const WISH_KINDS: WishKind[] = ['windfall', 'frenzy', 'seeds'];

/** Pesos dos desejos (a soma é 1): 45% essência, 30% Frenesi, 25% sementes. */
export const WISH_WEIGHTS: Record<WishKind, number> = {
  windfall: 0.45,
  frenzy: 0.3,
  seeds: 0.25,
};

export function isWishKind(value: unknown): value is WishKind {
  return value === 'windfall' || value === 'frenzy' || value === 'seeds';
}

/** Fator de frequência dos orbes: 1 − 8% por nível de "Bússola dos Desejos" (mínimo 0,25). */
export function getWishGapFactor(seedUpgrades?: Partial<Record<SeedUpgradeId, number>>): number {
  const lv = getSeedUpgradeLevel(seedUpgrades, 'wish_compass');
  return Math.max(0.25, 1 - WISH_COMPASS_GAP_PER_LEVEL * lv);
}

/** Intervalo (ms) até o próximo orbe: 95s a 185s conforme o random 0..1 (× fator da Bússola). */
export function getNextWishDelay(
  random: number,
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): number {
  const r = Number.isFinite(random) ? Math.min(0.999999, Math.max(0, random)) : 0.5;
  const base = WISH_GAP_MIN_MS + r * (WISH_GAP_MAX_MS - WISH_GAP_MIN_MS);
  return Math.round(base * getWishGapFactor(seedUpgrades));
}

/** Quanto tempo o orbe fica na cena: 12s + 2s por nível de "Bússola dos Desejos" (até 20s). */
export function getWishLifetimeMs(seedUpgrades?: Partial<Record<SeedUpgradeId, number>>): number {
  return WISH_LIFETIME_MS + WISH_COMPASS_LIFE_PER_LEVEL * getSeedUpgradeLevel(seedUpgrades, 'wish_compass');
}

/** Sorteia o tipo de desejo pelo random 0..1 (faixas fixas e testáveis). */
export function pickWishKind(random: number): WishKind {
  const r = Number.isFinite(random) ? Math.min(0.999999, Math.max(0, random)) : 0;
  if (r < WISH_WEIGHTS.windfall) return 'windfall';
  if (r < WISH_WEIGHTS.windfall + WISH_WEIGHTS.frenzy) return 'frenzy';
  return 'seeds';
}

/** Força dos Orbes de Desejo: 1 + 25% por nível de "Desejo Eterno" (1 a 2). */
export function getWishPower(seedUpgrades?: Partial<Record<SeedUpgradeId, number>>): number {
  return 1 + WISH_LUCK_PER_LEVEL * getSeedUpgradeLevel(seedUpgrades, 'wish_luck');
}

/** Segundos de produção pagos pela Chuva de Essência (90s × força; 180s no nível máximo). */
export function getWishWindfallSeconds(seedUpgrades?: Partial<Record<SeedUpgradeId, number>>): number {
  return Math.round(WISH_WINDFALL_SECONDS * getWishPower(seedUpgrades));
}

/** Multiplicador do Frenesi de Luz: ×3 (+0,5 por nível de "Desejo Eterno"; ×5 no máximo). */
export function getWishFrenzyMult(seedUpgrades?: Partial<Record<SeedUpgradeId, number>>): number {
  return WISH_FRENZY_BASE_MULT + 0.5 * getSeedUpgradeLevel(seedUpgrades, 'wish_luck');
}

/** Sementes de Luz pagas pela Semente da Sorte: (1 + era ÷ 3) × força, mínimo 1. */
export function getWishSeedReward(
  state: Pick<GameState, 'totalEssence' | 'seedUpgrades'>,
): number {
  const era = getWorldStage(state.totalEssence).level;
  const base = WISH_SEED_BASE + Math.floor(era / WISH_SEED_ERA_STEP);
  return Math.max(1, Math.floor(base * getWishPower(state.seedUpgrades)));
}

export type WishResult = {
  state: GameState;
  kind: WishKind;
  /** essência ganha (windfall), multiplicador do buff (frenzy) ou sementes ganhas (seeds) */
  amount: number;
  /** valor curto que aparece no lugar do orbe (ex.: "+12.5K", "×3") */
  pop: string;
  /** texto do flash da cena */
  text: string;
  /** quantos orbes já foram coletados no total (para telemetria/conquistas) */
  wishesCaught: number;
};

/**
 * Coleta um Orbe de Desejo: aplica a recompensa do tipo indicado, soma em `wishesCaught`,
 * recalcula derivados e desbloqueia conquistas/contratos (applyAchievements).
 */
export function collectWish(state: GameState, kind: WishKind): WishResult {
  const wishesCaught = Math.max(0, Math.floor(state.wishesCaught ?? 0)) + 1;
  if (kind === 'windfall') {
    const seconds = getWishWindfallSeconds(state.seedUpgrades);
    const bonus = clampGameNumber(state.essencePerSecond * seconds);
    const next = applyAchievements({
      ...state,
      essence: clampGameNumber(state.essence + bonus),
      totalEssence: clampGameNumber(state.totalEssence + bonus),
      lifetimeEssence: clampGameNumber(state.lifetimeEssence + bonus),
      wishesCaught,
    });
    return {
      state: next,
      kind,
      amount: bonus,
      pop: `+${formatNumber(bonus)}`,
      text: `Desejo realizado: +${formatNumber(bonus)} essência (${seconds}s de produção!)`,
      wishesCaught,
    };
  }
  if (kind === 'frenzy') {
    const mult = getWishFrenzyMult(state.seedUpgrades);
    const next = applyAchievements(
      recalcDerived({
        ...state,
        buffKind: 'wish',
        buffMult: mult,
        buffTime: WISH_FRENZY_SECONDS,
        wishesCaught,
      }),
    );
    return {
      state: next,
      kind,
      amount: mult,
      pop: `×${formatRate(mult)}`,
      text: `Frenesi de Luz: ×${formatRate(mult)} de produção por ${WISH_FRENZY_SECONDS}s!`,
      wishesCaught,
    };
  }
  const seeds = getWishSeedReward(state);
  const next = applyAchievements(
    recalcDerived({
      ...state,
      lightSeeds: clampGameNumber(state.lightSeeds + seeds),
      totalLightSeeds: clampGameNumber(getLifetimeSeeds(state) + seeds),
      wishesCaught,
    }),
  );
  return {
    state: next,
    kind,
    amount: seeds,
    pop: `+${seeds}`,
    text: `Semente da Sorte: +${seeds} ${seeds === 1 ? 'Semente de Luz' : 'Sementes de Luz'}!`,
    wishesCaught,
  };
}
