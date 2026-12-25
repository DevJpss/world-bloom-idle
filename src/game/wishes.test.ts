import { describe, expect, it } from 'vitest';
import {
  collectWish,
  getNextWishDelay,
  getWishFrenzyMult,
  getWishGapFactor,
  getWishLifetimeMs,
  getWishPower,
  getWishSeedReward,
  getWishWindfallSeconds,
  pickWishKind,
  WISH_COMPASS_GAP_PER_LEVEL,
  WISH_COMPASS_LIFE_PER_LEVEL,
  WISH_FRENZY_BASE_MULT,
  WISH_FRENZY_SECONDS,
  WISH_GAP_MAX_MS,
  WISH_GAP_MIN_MS,
  WISH_KINDS,
  WISH_LIFETIME_MS,
  WISH_SEED_BASE,
  WISH_WINDFALL_SECONDS,
} from './wishes';
import {
  applyAchievements,
  countUnlockedAchievements,
  emptySeedUpgrades,
  getActiveBuffLabel,
  INITIAL_STATE,
  recalcDerived,
  tick,
} from './logic';
import type { GameState } from './types';

/** Estado já com as conquistas que o estado satisfaz desbloqueadas (para isolar o efeito do orbe). */
function makeState(partial: Partial<GameState> = {}): GameState {
  return applyAchievements(
    recalcDerived({
      ...INITIAL_STATE,
      generators: { ...INITIAL_STATE.generators },
      upgrades: { ...INITIAL_STATE.upgrades },
      trails: { ...INITIAL_STATE.trails },
      achievements: { ...INITIAL_STATE.achievements },
      seedUpgrades: emptySeedUpgrades(),
      ...partial,
    }),
  );
}

/**
 * Estado "estável": 10 chuvas (1/s base), total 250 (era 2, eco ×1.5), longe dos limiares de era
 * (200 e 1.000) para as recompensas dos testes não trocarem de era no meio das contas.
 */
function steady(partial: Partial<GameState> = {}): GameState {
  return makeState({
    generators: { ...INITIAL_STATE.generators, rain: 10 },
    totalEssence: 250,
    lifetimeEssence: 250,
    essence: 50,
    ...partial,
  });
}

describe('Orbes de Desejo (wishes)', () => {
  it('agenda: primeiro orbe ~70s, depois intervalo de 95s a 185s limitado a 0..1', () => {
    expect(WISH_LIFETIME_MS).toBe(12_000);
    expect(getNextWishDelay(0)).toBe(WISH_GAP_MIN_MS);
    expect(getNextWishDelay(1)).toBe(WISH_GAP_MAX_MS);
    expect(getNextWishDelay(-3)).toBe(WISH_GAP_MIN_MS);
    expect(getNextWishDelay(Number.NaN)).toBe(Math.round((WISH_GAP_MIN_MS + WISH_GAP_MAX_MS) / 2));
    for (let i = 0; i <= 10; i++) {
      const d = getNextWishDelay(i / 10);
      expect(d).toBeGreaterThanOrEqual(WISH_GAP_MIN_MS);
      expect(d).toBeLessThanOrEqual(WISH_GAP_MAX_MS);
    }
  });

  it('sorteio: 45% essência, 30% Frenesi, 25% sementes (faixas fixas e 3 tipos)', () => {
    expect(pickWishKind(0)).toBe('windfall');
    expect(pickWishKind(0.449999)).toBe('windfall');
    expect(pickWishKind(0.45)).toBe('frenzy');
    expect(pickWishKind(0.749999)).toBe('frenzy');
    expect(pickWishKind(0.75)).toBe('seeds');
    expect(pickWishKind(0.999999)).toBe('seeds');
    expect(pickWishKind(Number.NaN)).toBe('windfall');
    expect(new Set(WISH_KINDS)).toEqual(new Set(['windfall', 'frenzy', 'seeds']));

    const counts: Record<string, number> = { windfall: 0, frenzy: 0, seeds: 0 };
    const N = 4000;
    for (let i = 0; i < N; i++) counts[pickWishKind((i + 0.5) / N)] += 1;
    expect(counts.windfall).toBe(1800);
    expect(counts.frenzy).toBe(1200);
    expect(counts.seeds).toBe(1000);
  });

  it('força dos orbes: Desejo Eterno dá +25% por nível (máx. 4 → ×2) em essência, Frenesi e sementes', () => {
    expect(getWishPower()).toBe(1);
    expect(getWishPower(emptySeedUpgrades())).toBe(1);
    const lv2 = { ...emptySeedUpgrades(), wish_luck: 2 };
    const lv4 = { ...emptySeedUpgrades(), wish_luck: 4 };
    const lv9 = { ...emptySeedUpgrades(), wish_luck: 9 }; // limitado ao máximo (4)
    expect(getWishPower(lv2)).toBeCloseTo(1.5, 12);
    expect(getWishPower(lv4)).toBeCloseTo(2, 12);
    expect(getWishPower(lv9)).toBeCloseTo(2, 12);

    expect(getWishWindfallSeconds()).toBe(WISH_WINDFALL_SECONDS);
    expect(getWishWindfallSeconds(lv2)).toBe(135);
    expect(getWishWindfallSeconds(lv4)).toBe(180);

    expect(getWishFrenzyMult()).toBe(WISH_FRENZY_BASE_MULT);
    expect(getWishFrenzyMult(lv2)).toBe(4);
    expect(getWishFrenzyMult(lv4)).toBe(5);

    // sementes: 1 + era ÷ 3, multiplicado pela força e arredondado para baixo
    expect(getWishSeedReward(makeState())).toBe(WISH_SEED_BASE);
    expect(getWishSeedReward(makeState({ totalEssence: 1_000 }))).toBe(2); // era 3
    expect(getWishSeedReward(makeState({ totalEssence: 1e11 }))).toBe(3); // era 6
    expect(getWishSeedReward(makeState({ totalEssence: 1e36 }))).toBe(3); // era 8 (máx. do bônus de era)
    expect(getWishSeedReward(makeState({ seedUpgrades: lv4 }))).toBe(2);
    expect(getWishSeedReward(makeState({ totalEssence: 1e11, seedUpgrades: lv2 }))).toBe(4); // floor(3 × 1,5)
  });

  it('Chuva de Essência: paga 90s de produção (× força) na hora, soma wishesCaught e desbloqueia a 1ª conquista', () => {
    const base = steady();
    const epsBefore = base.essencePerSecond;
    const achBefore = countUnlockedAchievements(base.achievements);
    expect(epsBefore).toBeCloseTo(1 * 1.5 * (1 + 0.01 * achBefore), 8);
    const res = collectWish(base, 'windfall');
    expect(res.kind).toBe('windfall');
    expect(res.amount).toBeCloseTo(epsBefore * WISH_WINDFALL_SECONDS, 8);
    expect(res.wishesCaught).toBe(1);
    expect(res.state.wishesCaught).toBe(1);
    expect(res.state.essence).toBeCloseTo(50 + epsBefore * 90, 8);
    expect(res.state.totalEssence).toBeCloseTo(250 + epsBefore * 90, 8);
    expect(res.state.lifetimeEssence).toBeCloseTo(250 + epsBefore * 90, 8);
    // a conquista "Desejo realizado" (+1% de produção) recalcula a produção
    expect(res.state.achievements.first_wish).toBe(true);
    expect(countUnlockedAchievements(res.state.achievements)).toBe(achBefore + 1);
    // bônus de conquista é aditivo (+1% cada): 4 → 5 conquistas = ×(1,05 ÷ 1,04)
    expect(res.state.essencePerSecond).toBeCloseTo(
      (epsBefore / (1 + 0.01 * achBefore)) * (1 + 0.01 * (achBefore + 1)),
      8,
    );
    expect(res.pop.startsWith('+')).toBe(true);
    expect(res.text).toContain('90s de produção');

    // com Desejo Eterno nível 4 o mesmo desejo paga 180s
    const luckyBase = steady({ seedUpgrades: { ...emptySeedUpgrades(), wish_luck: 4 } });
    const res2 = collectWish(luckyBase, 'windfall');
    expect(res2.amount).toBeCloseTo(luckyBase.essencePerSecond * 180, 8);
    expect(res2.text).toContain('180s de produção');
    // o orbe NUNCA altera cliques/eventos (não é evento espacial)
    expect(res2.state.totalClicks).toBe(base.totalClicks);
    expect(res2.state.eventsSeen).toBe(base.eventsSeen);
  });

  it('Frenesi de Luz: buff ×3 por 25s (×5 no nível máximo), aparece como buff ativo e o tick consome o tempo', () => {
    const base = steady({ essence: 0 });
    expect(getActiveBuffLabel('wish')).toBe('Frenesi de Luz');
    const res = collectWish(base, 'frenzy');
    expect(res.kind).toBe('frenzy');
    expect(res.amount).toBe(3);
    expect(res.state.buffKind).toBe('wish');
    expect(res.state.buffMult).toBe(3);
    expect(res.state.buffTime).toBe(WISH_FRENZY_SECONDS);
    expect(res.state.wishesCaught).toBe(1);
    expect(res.pop).toBe('×3');
    // a produção com o buff é exatamente ×3 a produção do mesmo estado sem buff
    const noBuff = recalcDerived({ ...res.state, buffKind: null, buffMult: 1, buffTime: 0 });
    expect(noBuff.essencePerSecond).toBeGreaterThan(base.essencePerSecond); // +1% da conquista nova
    expect(res.state.essencePerSecond).toBeCloseTo(noBuff.essencePerSecond * 3, 8);
    const epsBuffed = res.state.essencePerSecond;

    // depois de 10s o buff continua e o tempo baixou (mesma era: 250 + ganho continua < 1.000)
    const mid = tick(res.state, 10);
    expect(mid.buffKind).toBe('wish');
    expect(mid.buffTime).toBeCloseTo(15, 8);
    expect(mid.essence).toBeCloseTo(res.state.essence + epsBuffed * 10, 6);
    // depois de mais 20s o buff expirou: 15s no buff + 5s na produção normal
    const end = tick(mid, 20);
    expect(end.buffKind).toBeNull();
    expect(end.buffTime).toBe(0);
    expect(end.buffMult).toBe(1);
    expect(end.essence - mid.essence).toBeCloseTo(epsBuffed * 15 + noBuff.essencePerSecond * 5, 6);
    expect(end.essencePerSecond).toBeCloseTo(noBuff.essencePerSecond, 8);

    // Desejo Eterno: Frenesi ×5
    const lucky = steady({ seedUpgrades: { ...emptySeedUpgrades(), wish_luck: 4 } });
    const res2 = collectWish(lucky, 'frenzy');
    expect(res2.state.buffMult).toBe(5);
    expect(res2.amount).toBe(5);
    const luckyNoBuff = recalcDerived({ ...res2.state, buffKind: null, buffMult: 1, buffTime: 0 });
    expect(res2.state.essencePerSecond).toBeCloseTo(luckyNoBuff.essencePerSecond * 5, 8);
  });

  it('Semente da Sorte: +1 Semente de Luz (escala com a era e com Desejo Eterno), soma saldo e total histórico', () => {
    const base = steady();
    const res = collectWish(base, 'seeds');
    expect(res.kind).toBe('seeds');
    expect(res.amount).toBe(1); // era 2 → 1 + floor(2/3) = 1
    expect(res.state.lightSeeds).toBe(base.lightSeeds + 1);
    expect(res.state.totalLightSeeds).toBe(base.totalLightSeeds + 1);
    expect(res.state.wishesCaught).toBe(1);
    expect(res.pop).toBe('+1');
    expect(res.text).toBe('Semente da Sorte: +1 Semente de Luz!');
    // o total histórico soma mesmo com saldo anterior; nunca gasta sementes
    const rich = makeState({
      generators: { ...INITIAL_STATE.generators, rain: 10 },
      lightSeeds: 30,
      totalLightSeeds: 250,
      totalEssence: 1e11, // era 6 → 3 sementes
      seedUpgrades: { ...emptySeedUpgrades(), wish_luck: 1 }, // ×1,25 → floor(3 × 1,25) = 3
    });
    const res2 = collectWish(rich, 'seeds');
    expect(res2.amount).toBe(3);
    expect(res2.state.lightSeeds).toBe(33);
    expect(res2.state.totalLightSeeds).toBe(253);
    expect(res2.state.seedUpgrades).toEqual(rich.seedUpgrades);
  });

  it('conquistas dos orbes: 10/50/100 coletados e nenhuma antes da hora', () => {
    const base = steady();
    const nine = collectWish({ ...base, wishesCaught: 9 }, 'windfall');
    expect(nine.state.wishesCaught).toBe(10);
    expect(nine.state.achievements.first_wish).toBe(true);
    expect(nine.state.achievements.wishes_10).toBe(true);
    expect(nine.state.achievements.wishes_50).toBe(false);
    expect(nine.state.achievements.wishes_100).toBe(false);

    const fifty = collectWish({ ...base, wishesCaught: 49 }, 'seeds');
    expect(fifty.state.achievements.wishes_50).toBe(true);
    expect(fifty.state.achievements.wishes_100).toBe(false);

    const hundred = collectWish({ ...base, wishesCaught: 99 }, 'frenzy');
    expect(hundred.state.achievements.wishes_100).toBe(true);
  });
});

describe('Bússola dos Desejos (relíquia wish_compass)', () => {
  it('acelera o intervalo entre orbes (-8% por nível) e estende a vida do orbe na cena (+2s por nível)', () => {
    const lv2 = { ...emptySeedUpgrades(), wish_compass: 2 };
    const lv4 = { ...emptySeedUpgrades(), wish_compass: 4 };
    const lv9 = { ...emptySeedUpgrades(), wish_compass: 9 }; // limitado ao máximo (4)
    expect(WISH_COMPASS_GAP_PER_LEVEL).toBe(0.08);
    expect(WISH_COMPASS_LIFE_PER_LEVEL).toBe(2_000);
    expect(getWishGapFactor()).toBe(1);
    expect(getWishGapFactor(lv2)).toBeCloseTo(0.84, 10);
    expect(getWishGapFactor(lv4)).toBeCloseTo(0.68, 10);
    expect(getWishGapFactor(lv9)).toBeCloseTo(0.68, 10);
    expect(getWishLifetimeMs()).toBe(WISH_LIFETIME_MS);
    expect(getWishLifetimeMs(lv2)).toBe(WISH_LIFETIME_MS + 4_000);
    expect(getWishLifetimeMs(lv4)).toBe(WISH_LIFETIME_MS + 8_000);
    expect(getWishLifetimeMs(lv9)).toBe(WISH_LIFETIME_MS + 8_000);
    // sem a relíquia o intervalo base é o mesmo de antes
    expect(getNextWishDelay(0)).toBe(WISH_GAP_MIN_MS);
    expect(getNextWishDelay(0.5)).toBe(140_000);
    expect(getNextWishDelay(1)).toBe(WISH_GAP_MAX_MS);
    // com a Bússola no nível 4: ×0,68 (95s → ~64,6s; 140s → 95,2s; 185s → 125,8s)
    expect(getNextWishDelay(0, lv4)).toBe(Math.round(95_000 * 0.68));
    expect(getNextWishDelay(0.5, lv4)).toBe(95_200);
    expect(getNextWishDelay(1, lv4)).toBe(Math.round(185_000 * 0.68));
    expect(getNextWishDelay(0.5, lv2)).toBe(Math.round(140_000 * 0.84));
  });
});
