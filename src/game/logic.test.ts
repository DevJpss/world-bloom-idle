import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATALOG_SIZE,
  ACHIEVEMENT_GROUP_TITLES,
  applyAchievements,
  applySpaceEvent,
  AUTO_CLICK_MIN_INTERVAL_MS,
  AURORA_BUFF_MULT,
  AURORA_BUFF_SECONDS,
  buyGenerator,
  buySeedUpgrade,
  buyTrail,
  buyUpgrade,
  canBuySeedUpgrade,
  devAddSeeds,
  canBuyTrail,
  canBuyUpgrade,
  canPrestige,
  CLICK_COMBO_MAX,
  CLICK_COMBO_STEP,
  CLICK_COMBO_WINDOW,
  CLICK_EPS_SHARE,
  clampGameNumber,
  formatNumberName,
  MAX_GAME_NUMBER,
  countOwnedUpgrades,
  devAddEssence,
  devAddGenerators,
  devJumpStage,
  devMaxTrails,
  devSimulate,
  devUnlockUpgrades,
  ECLIPSE_BUFF_MULT,
  ECLIPSE_BUFF_SECONDS,
  emptySeedUpgrades,
  ERA_ECHO_BONUS,
  formatDuration,
  formatFullNumber,
  formatSeedUpgradeEffect,
  countUnlockedAchievements,
  formatNumber,
  formatRate,
  generateAutoEssence,
  generateEssence,
  GENERATOR_FORMS,
  GENERATORS,
  getActiveBuffLabel,
  getActiveContract,
  getAutoClickGain,
  getAutoClickStats,
  getClickComboMax,
  getClickComboMultiplier,
  getClickComboWindow,
  getClickGain,
  getClickValue,
  getContractSpec,
  getEraTheme,
  getEraEchoMultiplier,
  getEventBuffMultiplier,
  getEventDurationMultiplier,
  getEventPowerMultiplier,
  getGeneratorBulkCost,
  getGeneratorCost,
  getGeneratorForm,
  getGlobalMultiplier,
  getLifetimeSeeds,
  getMaxAffordable,
  getMilestoneMultiplier,
  getNextMilestone,
  getNextSpaceEventDelay,
  getOfflineCapSeconds,
  getPrestigeCostMultiplier,
  getPrestigeGain,
  getPrestigeHarvestMultiplier,
  getPrestigeRequirement,
  getProductionBreakdown,
  getSeedUpgradeBonus,
  getSeedUpgradeCost,
  getSeedUpgradeDef,
  getSeedUpgradeLevel,
  getTotalEssencePerSecond,
  getTrailCost,
  getUpgradeUnlockStage,
  getWorldStage,
  INITIAL_STATE,
  isAutoClickUnlocked,
  isContractsUnlocked,
  isGeneratorUnlocked,
  isStewardUnlocked,
  isTrailUnlocked,
  isUpgradeUnlocked,
  METEOR_BUFF_MULT,
  METEOR_BUFF_SECONDS,
  OFFLINE_CAP_BASE_SECONDS,
  pickSpaceEventKind,
  PRESTIGE_COST_GROWTH,
  PRESTIGE_SEED_BONUS,
  PRESTIGE_SEED_RATE,
  runAutoClickCycle,
  SEED_UPGRADES,
  STAGE_NAMES,
  STAGE_THRESHOLDS,
  SPACE_EVENT_FIRST_DELAY_MS,
  SPACE_EVENT_GAP_MAX_MS,
  STAGE_THEME_NAMES,
  SUPERNOVA_BONUS_SECONDS,
  SPACE_EVENT_GAP_MIN_MS,
  prestige,
  recalcDerived,
  SHOOTING_STAR_BONUS_SECONDS,
  tick,
  TRAIL_GENERATOR_MAX_LEVEL,
  TRAIL_LEVELS_TOTAL,
  TRAILS,
  UPGRADE_CATALOG_SIZE,
  UPGRADES,
} from './logic';
import type { GameState } from './types';

const rain = GENERATORS[0];

function makeState(partial: Partial<GameState> = {}): GameState {
  return {
    ...INITIAL_STATE,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    ...partial,
  };
}

describe('formatNumber / formatRate / formatDuration', () => {
  it('mantém 1 casa decimal abaixo de 1000 (crescimento suave)', () => {
    expect(formatNumber(6.34)).toBe('6.3');
    expect(formatNumber(10.58)).toBe('10.5');
    expect(formatNumber(11)).toBe('11');
    expect(formatNumber(999.9)).toBe('999.9');
  });

  it('abrevia a partir de 1000', () => {
    expect(formatNumber(1000)).toBe('1.00K');
    expect(formatNumber(1234)).toBe('1.23K');
    expect(formatNumber(12_345)).toBe('12.3K');
    expect(formatNumber(123_456)).toBe('123K');
  });

  it('formatRate e formatDuration', () => {
    expect(formatRate(0)).toBe('0');
    expect(formatRate(0.1)).toBe('0.1');
    expect(formatRate(12.5)).toBe('12.5');
    expect(formatDuration(5)).toBe('5s');
    expect(formatDuration(65)).toBe('1m 5s');
    expect(formatDuration(3600)).toBe('1h 0m');
    expect(formatDuration(3660)).toBe('1h 1m');
  });

  it('formatFullNumber usa dígitos completos com separador pt-BR', () => {
    expect(formatFullNumber(1234)).toBe('1.234');
    expect(formatFullNumber(11_800_000)).toBe('11.800.000');
    expect(formatFullNumber(0)).toBe('0');
    // acima de 1e21 não existe "por extenso" legível: cai na escala longa (nunca "1e+24" cru)
    expect(formatFullNumber(1e24)).toBe('1.00Sp');
    expect(formatFullNumber(3.817e38)).toBe('382Ud');
  });

  it('formatNumber: escala longa brasileira correta (quatrilhão…vigintilhão), virada de degrau e científica acima de 10^66', () => {
    // degraus da escala longa (cada um = 1000× o anterior)
    const expected: [number, string][] = [
      [1e6, '1.00M'], // milhão
      [1e9, '1.00B'], // bilhão
      [1e12, '1.00T'], // trilhão
      [1e15, '1.00Qa'], // quatrilhão
      [1e18, '1.00Qi'], // quintilhão
      [1e21, '1.00Sx'], // sextilhão
      [1e24, '1.00Sp'], // septilhão
      [1e27, '1.00Oc'], // octilhão
      [1e30, '1.00No'], // nonilhão
      [1e33, '1.00Dc'], // decilhão
      [1e36, '1.00Ud'], // undecilhão
      [1e39, '1.00Dd'], // duodecilhão
      [1e42, '1.00Td'], // tredecilhão
      [1e45, '1.00Qad'], // quatordecilhão
      [1e48, '1.00Qid'], // quindecilhão
      [1e51, '1.00Sxd'], // sexdecilhão
      [1e54, '1.00Spd'], // septendecilhão
      [1e57, '1.00Ocd'], // octodecilhão
      [1e60, '1.00Nod'], // novendecilhão
      [1e63, '1.00Vg'], // vigintilhão
      [3.817e38, '382Ud'],
      [2.5e21, '2.50Sx'],
      [1.25e33, '1.25Dc'],
      [9.99e33, '9.99Dc'],
    ];
    for (const [value, text] of expected) expect(formatNumber(value)).toBe(text);

    // virada de degrau: 999.960 não vira "1000K", vira "1.00M"; 999.400 arredonda para "999K"
    expect(formatNumber(999_400)).toBe('999K');
    expect(formatNumber(999_960)).toBe('1.00M');
    expect(formatNumber(999_999_999)).toBe('1.00B');

    // acima do último degrau nomeado (>= 10^66): notação científica, nunca "1234…Vg" nem "Infinity"
    expect(formatNumber(1e66)).toBe('1.00e66');
    expect(formatNumber(9.999e65)).toBe('1.00e66'); // mantissa 10,00 vira 1,00 do próximo expoente
    expect(formatNumber(1.5e70)).toBe('1.50e70');
    expect(formatNumber(1e100)).toBe('1.00e100');
    expect(formatNumber(MAX_GAME_NUMBER)).toBe('1.00e300');

    // casos especiais
    expect(formatNumber(Number.NaN)).toBe('0');
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe('∞');
    expect(formatNumber(-2500)).toBe('-2.50K');
    expect(formatNumber(0)).toBe('0');
  });

  it('formatNumberName: nomes por extenso para tooltips (singular/plural e científica)', () => {
    expect(formatNumberName(999.9)).toBe('999.9');
    expect(formatNumberName(2500)).toBe('2,50 mil');
    expect(formatNumberName(1e6)).toBe('1,00 milhão');
    expect(formatNumberName(2.5e6)).toBe('2,50 milhões');
    expect(formatNumberName(1.25e18)).toBe('1,25 quintilhões');
    expect(formatNumberName(3.817e38)).toBe('382 undecilhões');
    expect(formatNumberName(1e45)).toBe('1,00 quatordecilhão');
    expect(formatNumberName(1e63)).toBe('1,00 vigintilhão');
    expect(formatNumberName(9.999e65)).toBe('1,00 × 10^66');
    expect(formatNumberName(1.5e70)).toBe('1,50 × 10^70');
    expect(formatNumberName(Number.NaN)).toBe('0');
    expect(formatNumberName(Number.POSITIVE_INFINITY)).toBe('infinito');
  });

  it('clampGameNumber e teto do jogo: nada vira Infinity/NaN quando o número cresce demais', () => {
    expect(MAX_GAME_NUMBER).toBe(1e300);
    expect(clampGameNumber(Number.NaN)).toBe(0);
    expect(clampGameNumber(Number.POSITIVE_INFINITY)).toBe(MAX_GAME_NUMBER);
    expect(clampGameNumber(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(clampGameNumber(-50)).toBe(0);
    expect(clampGameNumber(123)).toBe(123);
    expect(clampGameNumber(1e305)).toBe(MAX_GAME_NUMBER);

    // produção absurda (multiplicadores gigantes) fica presa ao teto e jamais vira Infinity
    const absurd = makeState({
      essence: MAX_GAME_NUMBER - 10,
      totalEssence: MAX_GAME_NUMBER - 10,
      lifetimeEssence: MAX_GAME_NUMBER - 10,
      hasClicked: true,
      generators: { ...INITIAL_STATE.generators, rain: 500 },
      achievements: { ...INITIAL_STATE.achievements },
      lightSeeds: 1e290,
      buffKind: 'eclipse',
      buffMult: 1e20,
      buffTime: 15,
      trails: { ...INITIAL_STATE.trails, global: 21, gen_rain: 14 },
    });
    const producing = recalcDerived(absurd);
    expect(Number.isFinite(producing.essencePerSecond)).toBe(true);
    expect(producing.essencePerSecond).toBeLessThanOrEqual(MAX_GAME_NUMBER);
    const after = tick(producing, 10);
    expect(Number.isFinite(after.essence)).toBe(true);
    expect(after.essence).toBeLessThanOrEqual(MAX_GAME_NUMBER);
    expect(after.lifetimeEssence).toBeLessThanOrEqual(MAX_GAME_NUMBER);
    expect(Number.isFinite(after.totalEssence)).toBe(true);
    // cliques e eventos também não estouram o teto
    const clicked = generateEssence({ ...producing, essence: MAX_GAME_NUMBER - 1 });
    expect(clicked.essence).toBe(MAX_GAME_NUMBER);
    expect(Number.isFinite(clicked.essence)).toBe(true);
  });
});

describe('clique e tick', () => {
  it('gerar essência soma ao total e marca hasClicked', () => {
    const next = generateEssence(makeState());
    expect(next.essence).toBe(1);
    expect(next.totalEssence).toBe(1);
    expect(next.hasClicked).toBe(true);
  });

  it('tick produz por segundo e não muda nada sem produção', () => {
    const idle = makeState();
    expect(tick(idle, 1)).toBe(idle);

    const producing = makeState({ generators: { ...idle.generators, rain: 2 } });
    const next = tick(recalcDerived(producing), 10);
    expect(next.essence).toBeCloseTo(2, 5);
    expect(next.totalEssence).toBeCloseTo(2, 5);
  });

  it('tick credita intervalos longos (tempo com a aba escondida/dormindo)', () => {
    const producing = recalcDerived(makeState({ generators: { ...INITIAL_STATE.generators, rain: 10 } }));
    // 10 gotas = 1/s (× conquistas); 1h parada rende 3600s de produção
    const afterHour = tick(producing, 3600);
    expect(afterHour.essence).toBeCloseTo(producing.essencePerSecond * 3600, 6);
    expect(afterHour.lifetimeEssence).toBeCloseTo(producing.essencePerSecond * 3600, 6);
    expect(afterHour.totalEssence).toBeCloseTo(producing.essencePerSecond * 3600, 6);
  });

  it('clique acompanha a produção e o Pulso acumula com cliques rápidos', () => {
    const base = recalcDerived(
      makeState({
        generators: { ...INITIAL_STATE.generators, rain: 10 },
        achievements: { ...INITIAL_STATE.achievements, first_touch: true },
      }),
    );
    expect(base.essencePerSecond).toBeCloseTo(1 * 1.01, 6);
    expect(getClickValue(base)).toBeCloseTo(1 + CLICK_EPS_SHARE * base.essencePerSecond, 6);
    expect(base.essencePerClick).toBeCloseTo(getClickValue(base), 6);

    const first = generateEssence(base);
    expect(first.essence - base.essence).toBeCloseTo(getClickValue(base), 6);
    expect(first.clickCombo).toBe(1);
    expect(first.clickComboTime).toBeCloseTo(CLICK_COMBO_WINDOW, 6);
    expect(getClickGain(first)).toBeCloseTo(getClickValue(first) * 1.2, 6);

    // segundo clique na sequência usa Pulso x1.2
    const second = generateEssence(first);
    expect(second.essence - first.essence).toBeCloseTo(getClickValue(first) * 1.2, 6);
    expect(second.clickCombo).toBe(2);

    // cliques suficientes saturam o Pulso em x2 e o mantêm lá
    let maxed = second;
    for (let i = 0; i < 6; i++) maxed = generateEssence(maxed);
    expect(maxed.clickCombo).toBe(CLICK_COMBO_MAX);
    expect(getClickComboMultiplier(maxed)).toBeCloseTo(2, 6);
    const beforeMax = maxed;
    const afterMax = generateEssence(maxed);
    expect(afterMax.essence - beforeMax.essence).toBeCloseTo(getClickValue(beforeMax) * 2, 6);
    expect(afterMax.clickCombo).toBe(CLICK_COMBO_MAX);

    // esfriou parcialmente: ainda vale; passou da janela: zera
    const partial = tick(maxed, 0.4);
    expect(partial.clickCombo).toBe(CLICK_COMBO_MAX);
    expect(partial.clickComboTime).toBeCloseTo(CLICK_COMBO_WINDOW - 0.4, 6);
    const cooled = tick(maxed, CLICK_COMBO_WINDOW + 0.01);
    expect(cooled.clickCombo).toBe(0);
    expect(cooled.clickComboTime).toBe(0);
  });

  it('Toque de Vida dobra o valor do clique', () => {
    const plain = recalcDerived(makeState({ generators: { ...INITIAL_STATE.generators, rain: 5 } }));
    const touched = recalcDerived(
      makeState({
        generators: { ...INITIAL_STATE.generators, rain: 5 },
        upgrades: { ...INITIAL_STATE.upgrades, touch: true },
      }),
    );
    expect(getClickValue(touched)).toBeCloseTo(getClickValue(plain) * 2, 6);
  });
});

describe('custos e compras', () => {
  it('custo cresce 15% por unidade', () => {
    expect(getGeneratorCost(rain, 0)).toBe(10);
    expect(getGeneratorCost(rain, 1)).toBe(12);
    expect(getGeneratorCost(rain, 2)).toBe(14);
  });

  it('custo em lote é a soma dos custos individuais', () => {
    expect(getGeneratorBulkCost(rain, 0, 3)).toBe(36);
    expect(getGeneratorBulkCost(rain, 0, 10)).toBe(209);
  });

  it('getMaxAffordable encontra o máximo possível', () => {
    expect(getMaxAffordable(rain, 0, 100)).toEqual({ count: 6, cost: 91 });
    expect(getMaxAffordable(rain, 0, 0)).toEqual({ count: 0, cost: 0 });
  });

  it('compra unitária', () => {
    const next = buyGenerator(makeState({ essence: 20 }), 'rain');
    expect(next.essence).toBe(10);
    expect(next.generators.rain).toBe(1);
    // comprar a primeira chuva também desbloqueia a conquista "Primeira chuva" (+1%)
    expect(next.essencePerSecond).toBeCloseTo(0.1 * (1 + 0.01 * countUnlockedAchievements(next.achievements)), 6);
  });

  it('não compra sem essência (retorna o mesmo estado)', () => {
    const state = makeState({ essence: 5 });
    expect(buyGenerator(state, 'rain')).toBe(state);
    expect(buyGenerator(state, 'rain', 10)).toBe(state);
    expect(buyGenerator(state, 'rain', 'max')).toBe(state);
  });

  it('compra em lote x10 e Máx', () => {
    const ten = buyGenerator(makeState({ essence: 500 }), 'rain', 10);
    expect(ten.generators.rain).toBe(10);
    expect(ten.essence).toBe(291);

    const max = buyGenerator(makeState({ essence: 100 }), 'rain', 'max');
    expect(max.generators.rain).toBe(6);
    expect(max.essence).toBe(9);
  });
});

describe('multiplicadores e estágios', () => {
  it('upgrades aplicam multiplicadores (clique, gerador e global)', () => {
    const state = makeState({ generators: { ...INITIAL_STATE.generators, rain: 2 } });
    expect(getTotalEssencePerSecond(state)).toBeCloseTo(0.2, 6);

    const all = devUnlockUpgrades(state);
    // upgrades de clique (v11): Toque de Vida × Toque de Cometa × Toque da Floresta × Mão Cósmica × Mão dos Sonhos = ×32
    expect(getClickValue(all)).toBeCloseTo(32 * (1 + CLICK_EPS_SHARE * all.essencePerSecond), 6);
    // chuva: Nuvem Carregada ×2 × Chuva Morna ×2 = ×4
    // globais: Canção ×2 · Sinfonia/Coração do Mundo/Cosmos/Constelação ×1,5⁴ · Despertar do Cosmos/Florescer Eterno/
    // Sonho Cósmico (era 9) ×2³ = ×81 · bônus das conquistas (totalEssence 0 = era 0, sem eco)
    const globalAll = 2 * 1.5 * 1.5 * 1.5 * 1.5 * 2 * 2 * 2;
    expect(globalAll).toBeCloseTo(81, 10);
    expect(all.essencePerSecond).toBeCloseTo(
      0.1 * 2 * 4 * globalAll * getGlobalMultiplier(all),
      6,
    );
    expect(Object.values(all.upgrades).every(Boolean)).toBe(true);
  });

  it('cada upgrade de gerador dobra só o próprio gerador; globais aumentam toda a produção', () => {
    const base = makeState({
      generators: { ...INITIAL_STATE.generators, rain: 1, seed: 1, tree: 1, bird: 1, village: 1, workshop: 1, temple: 1 },
    });
    const baseEps = getTotalEssencePerSecond(base);

    // Raízes Profundas (tree x2) sem nenhum global: +produção de 1 árvore (2/s)
    const rooted = makeState({
      generators: { ...base.generators },
      upgrades: { ...INITIAL_STATE.upgrades, roots: true },
    });
    expect(getTotalEssencePerSecond(rooted) - baseEps).toBeCloseTo(2, 6);

    // Sinfonia do Mundo (global x1,5) aumenta a produção total em 50% (sem conquistas novas)
    const symphonic = makeState({
      generators: { ...base.generators },
      upgrades: { ...INITIAL_STATE.upgrades, symphony: true },
    });
    expect(getTotalEssencePerSecond(symphonic)).toBeCloseTo(baseEps * 1.5, 6);

    // Coração do Mundo (global x1,5) também multiplica a produção total
    const heartfelt = makeState({
      generators: { ...base.generators },
      upgrades: { ...INITIAL_STATE.upgrades, heart: true },
    });
    expect(getTotalEssencePerSecond(heartfelt)).toBeCloseTo(baseEps * 1.5, 6);

    // Cálice da Lua e Pulso Firme não mexem na produção passiva
    const utility = makeState({
      generators: { ...base.generators },
      upgrades: { ...INITIAL_STATE.upgrades, cup: true, pulse: true },
    });
    expect(getTotalEssencePerSecond(utility)).toBeCloseTo(baseEps, 6);
  });

  it('upgrades de gerador só podem ser comprados depois que o gerador desbloqueia', () => {
    const rootsDef = UPGRADES.find((u) => u.id === 'roots')!;
    const faithDef = UPGRADES.find((u) => u.id === 'faith')!;
    expect(getUpgradeUnlockStage(rootsDef)).toBe(2);
    expect(getUpgradeUnlockStage(faithDef)).toBe(4);
    expect(getUpgradeUnlockStage(UPGRADES.find((u) => u.id === 'touch')!)).toBe(0);

    const richEarly = makeState({ essence: 10_000_000, totalEssence: 30 });
    expect(isUpgradeUnlocked(richEarly, rootsDef)).toBe(false);
    expect(canBuyUpgrade(richEarly, rootsDef)).toBe(false);
    expect(buyUpgrade(richEarly, 'roots')).toBe(richEarly);

    const richSprouting = makeState({ essence: 10_000_000, totalEssence: 200 });
    expect(canBuyUpgrade(richSprouting, rootsDef)).toBe(true);
    const bought = buyUpgrade(richSprouting, 'roots');
    expect(bought.upgrades.roots).toBe(true);
    // já comprado: não compra de novo
    expect(buyUpgrade(bought, 'roots')).toBe(bought);
    // e não pode comprar sem essência
    expect(buyUpgrade(makeState({ essence: 100, totalEssence: 200 }), 'roots').upgrades.roots).toBe(false);
  });

  it('Pulso Firme amplia a janela do Pulso de 1,3s para 2,2s', () => {
    expect(getClickComboWindow(INITIAL_STATE.upgrades)).toBeCloseTo(CLICK_COMBO_WINDOW, 6);
    const pulseUpgrades = { ...INITIAL_STATE.upgrades, pulse: true };
    expect(getClickComboWindow(pulseUpgrades)).toBeCloseTo(CLICK_COMBO_WINDOW * 1.7, 6);
    expect(getClickComboWindow(pulseUpgrades)).toBeCloseTo(2.21, 6);

    const withPulse = generateEssence(makeState({ upgrades: pulseUpgrades }));
    expect(withPulse.clickComboTime).toBeCloseTo(2.21, 6);
    // 1,5s depois o Pulso ainda está de pé com Pulso Firme...
    expect(tick(withPulse, 1.5).clickCombo).toBe(1);
    // ...mas já teria esfriado sem o upgrade (janela 1,3s)
    expect(tick(generateEssence(makeState()), 1.5).clickCombo).toBe(0);
  });

  it('limite offline: 8h base, 24h com o Cálice da Lua (x3)', () => {
    expect(OFFLINE_CAP_BASE_SECONDS).toBe(8 * 3600);
    expect(getOfflineCapSeconds(INITIAL_STATE.upgrades)).toBe(8 * 3600);
    expect(getOfflineCapSeconds({ ...INITIAL_STATE.upgrades, cup: true })).toBe(24 * 3600);
  });

  it('estágios do mundo por total de essência (8 eras: 0..7)', () => {
    expect(getWorldStage(0).level).toBe(0);
    expect(getWorldStage(30)).toEqual({ name: 'Esfriando', level: 1 });
    expect(getWorldStage(200)).toEqual({ name: 'Brotando', level: 2 });
    expect(getWorldStage(1000)).toEqual({ name: 'Florescendo', level: 3 });
    expect(getWorldStage(5000)).toEqual({ name: 'Mundo Vivo', level: 4 });
    expect(getWorldStage(25_000)).toEqual({ name: 'Mundo Vivo', level: 4 });
    expect(getWorldStage(9_999_999)).toEqual({ name: 'Mundo Vivo', level: 4 });
    expect(getWorldStage(10_000_000)).toEqual({ name: 'Mundo Radiante', level: 5 });
    expect(getWorldStage(99_999_999_999)).toEqual({ name: 'Mundo Radiante', level: 5 });
    expect(getWorldStage(100_000_000_000)).toEqual({ name: 'Mundo Estelar', level: 6 });
    expect(getWorldStage(1e21)).toEqual({ name: 'Mundo Estelar', level: 6 });
    expect(getWorldStage(1e24)).toEqual({ name: 'Mundo Singular', level: 7 });
    expect(getWorldStage(1e35)).toEqual({ name: 'Mundo Singular', level: 7 });
    expect(getWorldStage(1e36)).toEqual({ name: 'Mundo Infinito', level: 8 });
    expect(getWorldStage(1e40)).toEqual({ name: 'Mundo Infinito', level: 8 });
  });

  it('geradores são desbloqueados pela era do mundo', () => {
    const richButYoung = makeState({ essence: 100_000, totalEssence: 0 });
    expect(buyGenerator(richButYoung, 'seed')).toBe(richButYoung);
    expect(buyGenerator(richButYoung, 'tree')).toBe(richButYoung);
    expect(buyGenerator(richButYoung, 'bird')).toBe(richButYoung);
    expect(buyGenerator(richButYoung, 'village')).toBe(richButYoung);
    // gota de chuva está disponível desde o início
    expect(buyGenerator(richButYoung, 'rain').generators.rain).toBe(1);

    const cooled = makeState({ essence: 100_000, totalEssence: 30 });
    expect(buyGenerator(cooled, 'seed').generators.seed).toBe(1);
    expect(buyGenerator(cooled, 'tree')).toBe(cooled);

    const sprouting = makeState({ essence: 100_000, totalEssence: 200 });
    expect(buyGenerator(sprouting, 'tree').generators.tree).toBe(1);
    expect(buyGenerator(sprouting, 'bird')).toBe(sprouting);

    const blooming = makeState({ essence: 100_000, totalEssence: 1000 });
    expect(buyGenerator(blooming, 'bird').generators.bird).toBe(1);
    expect(buyGenerator(blooming, 'village')).toBe(blooming);

    const living = makeState({ essence: 100_000, totalEssence: 5000 });
    expect(buyGenerator(living, 'village').generators.village).toBe(1);
  });

  it('marcos: x2 a cada 25/50/100/200... unidades', () => {
    expect(getMilestoneMultiplier(0)).toBe(1);
    expect(getMilestoneMultiplier(24)).toBe(1);
    expect(getMilestoneMultiplier(25)).toBe(2);
    expect(getMilestoneMultiplier(49)).toBe(2);
    expect(getMilestoneMultiplier(50)).toBe(4);
    expect(getMilestoneMultiplier(100)).toBe(8);
    expect(getMilestoneMultiplier(199)).toBe(8);
    expect(getMilestoneMultiplier(200)).toBe(16);
  });

  it('getNextMilestone aponta o próximo limiar e multiplicador', () => {
    expect(getNextMilestone(0)).toEqual({ threshold: 25, multiplier: 2 });
    expect(getNextMilestone(25)).toEqual({ threshold: 50, multiplier: 4 });
    expect(getNextMilestone(80)).toEqual({ threshold: 100, multiplier: 8 });
  });

  it('produção inclui o multiplicador de marco', () => {
    const base = makeState({ generators: { ...INITIAL_STATE.generators, rain: 25 } });
    expect(getTotalEssencePerSecond(base)).toBeCloseTo(0.1 * 25 * 2, 6);

    const all = devUnlockUpgrades(base); // chuva ×4, marco ×2, globais ×81 e bônus de conquistas (era 0, sem eco)
    expect(all.essencePerSecond).toBeCloseTo(
      0.1 * 25 * 2 * 4 * 81 * getGlobalMultiplier(all),
      6,
    );
  });
});

describe('ferramentas de desenvolvimento', () => {
  it('devAddEssence mexe só na essência disponível', () => {
    const next = devAddEssence(makeState({ essence: 10, totalEssence: 50 }), 10_000);
    expect(next.essence).toBe(10_010);
    expect(next.totalEssence).toBe(50);
  });

  it('devAddGenerators soma e recalcula a produção', () => {
    const next = devAddGenerators(makeState(), 10);
    expect(next.generators).toEqual({ ...INITIAL_STATE.generators, ...Object.fromEntries(GENERATORS.map((g) => [g.id, 10])) });
    expect(Object.keys(next.generators)).toHaveLength(22);
    expect(next.essencePerSecond).toBeGreaterThan(0);
  });

  it('devJumpStage posiciona no estágio pedido (0..9)', () => {
    for (let level = 0; level <= 9; level++) {
      const jumped = devJumpStage(makeState({ totalEssence: 9999 }), level);
      expect(getWorldStage(jumped.totalEssence).level).toBe(level);
    }
  });

  it('devSimulate adiciona produção equivalente aos segundos', () => {
    const state = recalcDerived(makeState({ generators: { ...INITIAL_STATE.generators, seed: 2 } }));
    const next = devSimulate(state, 60);
    expect(next.essence).toBeCloseTo(60, 5); // 0.5*2 por segundo * 60
    expect(next.totalEssence).toBeCloseTo(60, 5);
  });

  it('UPGRADES tem 76 definições únicas, ordenadas por custo, cobrindo todos os 22 geradores (formas + segundos ×2) + utilidades', () => {
    expect(UPGRADES).toHaveLength(76);
    expect(new Set(UPGRADES.map((u) => u.id)).size).toBe(UPGRADES.length);
    const costs = UPGRADES.map((u) => u.cost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));

    const generatorUpgrades = UPGRADES.filter((u) => u.target === 'generator');
    // 22 upgrades "clássicos" (um por gerador) + 11 de forma (village 3, workshop 2, temple 2, bird 2, tree 2)
    // + 11 segundos ×2 dos Milagres do Jardim (v11)
    expect(generatorUpgrades).toHaveLength(GENERATORS.length + 11 + 11);
    expect(generatorUpgrades.filter((u) => u.generatorId === 'village')).toHaveLength(5); // Lar Acolhedor + 3 formas + Sinos da Vila
    expect(generatorUpgrades.filter((u) => u.id.startsWith('village_'))).toHaveLength(4); // tendas, prédios, torres e sinos (v11)
    expect(new Set(generatorUpgrades.map((u) => u.generatorId))).toEqual(
      new Set(GENERATORS.map((g) => g.id)),
    );
    expect(UPGRADES.some((u) => u.target === 'click')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'global')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'combo')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'offlineCap')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'comboCap')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'eventDuration')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'eventPower')).toBe(true);
    // upgrades do Toque automático do Mordomo (todos da era 7)
    const autoUps = UPGRADES.filter((u) => u.target.startsWith('autoClick'));
    expect(autoUps.map((u) => u.id)).toEqual([
      'steward_wind',
      'steward_hands',
      'steward_harmony',
      'steward_overclock',
      'steward_ascendant',
      'steward_eternal',
      'steward_dream',
    ]);
    expect(autoUps.find((u) => u.id === 'steward_overclock')).toMatchObject({ target: 'autoClickExtra', multiplier: 1 });
    expect(autoUps.find((u) => u.id === 'steward_ascendant')).toMatchObject({ target: 'autoClickPower', multiplier: 2 });
    // 5 da era 7 + Mordomo Eterno (era 8) + Mordomo dos Sonhos (era 9)
    for (const def of autoUps) {
      const expectedStage = def.id === 'steward_eternal' ? 8 : def.id === 'steward_dream' ? 9 : 7;
      expect(getUpgradeUnlockStage(def)).toBe(expectedStage);
    }
    for (const def of generatorUpgrades) {
      expect(def.multiplier).toBeGreaterThan(1);
    }
  });
});

describe('conquistas', () => {
  it('desbloqueiam por cliques, compras e marcos', () => {
    let s = makeState();
    s = generateEssence(s);
    expect(s.achievements.first_touch).toBe(true);
    expect(s.totalClicks).toBe(1);

    // 50 cliques -> cliqueiro + primeiro toque
    for (let i = 0; i < 49; i++) s = generateEssence(s);
    expect(s.totalClicks).toBe(50);
    expect(s.achievements.clicker_50).toBe(true);

    // comprar chuva desbloqueia primeira chuva
    s = { ...s, essence: 50 };
    s = buyGenerator(s, 'rain');
    expect(s.achievements.first_rain).toBe(true);

    // 25 unidades -> marco
    const withMilestone = buyGenerator(makeState({ essence: 100_000, totalEssence: 500 }), 'rain', 'max');
    expect(withMilestone.generators.rain).toBeGreaterThanOrEqual(25);
    expect(withMilestone.achievements.milestone).toBe(true);
  });

  it('cabanas desbloqueiam conquistas de vila', () => {
    const worldAlive = makeState({ totalEssence: 5000, essence: 10_000_000 });
    const one = buyGenerator(worldAlive, 'village');
    expect(one.generators.village).toBe(1);
    expect(one.achievements.first_hut).toBe(true);
    expect(one.achievements.village).toBe(false);
    const three = buyGenerator({ ...one, essence: 10_000_000 }, 'village', 'max');
    expect(three.generators.village).toBeGreaterThanOrEqual(3);
    expect(three.achievements.village).toBe(true);
  });

  it('conquistas de essência usam a essência vitalícia', () => {
    const s = applyAchievements(makeState({ lifetimeEssence: 15_000 }));
    expect(s.achievements.essence_1k).toBe(true);
    expect(s.achievements.essence_10k).toBe(true);
    expect(s.achievements.essence_100k).toBe(false);
    expect(getGlobalMultiplier(s)).toBeCloseTo(1.02, 6);
  });

  it('conquistas de longo prazo (pós-platina): essência 1M/100M/10B, sementes 50/250 e Renasceres 5/10', () => {
    // catálogo grande: 32 históricas + novas manuais + centenas geradas (meta: 300+)
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(300);
    expect(ACHIEVEMENT_CATALOG_SIZE).toBe(ACHIEVEMENTS.length);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    expect(Object.keys(INITIAL_STATE.achievements)).toHaveLength(ACHIEVEMENTS.length);
    for (const def of ACHIEVEMENTS) {
      expect(def.group).toBeTruthy();
      expect(ACHIEVEMENT_GROUP_TITLES[def.group]).toBeTruthy();
    }
    // distribuição por grupos: cada gerador tem um grupo com 10 conquistas (primeira + escada)
    for (const gen of GENERATORS) {
      const group = `gen_${gen.id}`;
      expect(ACHIEVEMENTS.filter((a) => a.group === group).length).toBeGreaterThanOrEqual(9);
    }

    const oneM = applyAchievements(makeState({ lifetimeEssence: 1_000_000 }));
    expect(oneM.achievements.essence_1m).toBe(true);
    expect(oneM.achievements.essence_100m).toBe(false);
    expect(oneM.achievements.essence_10b).toBe(false);

    const hundredM = applyAchievements(makeState({ lifetimeEssence: 100_000_000 }));
    expect(hundredM.achievements.essence_100m).toBe(true);
    expect(hundredM.achievements.essence_10b).toBe(false);

    const tenB = applyAchievements(makeState({ lifetimeEssence: 10_000_000_000 }));
    expect(tenB.achievements.essence_10b).toBe(true);

    // tiers gigantes com os nomes certos da escala longa (até 10^45, quatordecilhão)
    expect(ACHIEVEMENTS.find((a) => a.id === 'lifetime_1e33')?.name).toBe('Um decilhão de essência');
    expect(ACHIEVEMENTS.find((a) => a.id === 'lifetime_1e36')?.name).toBe('Um undecilhão de essência');
    expect(ACHIEVEMENTS.find((a) => a.id === 'lifetime_1e38')?.name).toBe('Cem undecilhões de essência');
    expect(ACHIEVEMENTS.find((a) => a.id === 'lifetime_1e45')?.name).toBe('Um quatordecilhão de essência');
    expect(ACHIEVEMENTS.find((a) => a.id === 'lifetime_1e45')?.description).toBe('Gere 1.00Qad de essência no total.');
    const huge = applyAchievements(makeState({ lifetimeEssence: 3.817e38 }));
    expect(huge.achievements.lifetime_1e36).toBe(true);
    expect(huge.achievements.lifetime_1e38).toBe(true);
    expect(huge.achievements.lifetime_1e39).toBe(false);

    const seeds50 = applyAchievements(makeState({ lightSeeds: 50 }));
    expect(seeds50.achievements.light_50).toBe(true);
    expect(seeds50.achievements.light_250).toBe(false);
    expect(applyAchievements(makeState({ lightSeeds: 250 })).achievements.light_250).toBe(true);

    const prestige5 = applyAchievements(makeState({ prestigeCount: 5 }));
    expect(prestige5.achievements.prestige_5).toBe(true);
    expect(prestige5.achievements.prestige_10).toBe(false);
    expect(applyAchievements(makeState({ prestigeCount: 10 })).achievements.prestige_10).toBe(true);
  });

  it('conquistas do Mundo Radiante: estágio 5, Observatório, Fonte, Portal e 10 Observatórios', () => {
    const radiant = applyAchievements(makeState({ totalEssence: 10_000_000 }));
    expect(radiant.achievements.radiant_world).toBe(true);

    const oneObs = buyGenerator(
      makeState({ essence: 100_000_000, totalEssence: 10_000_000 }),
      'observatory',
    );
    expect(oneObs.generators.observatory).toBe(1);
    expect(oneObs.achievements.first_observatory).toBe(true);
    expect(oneObs.achievements.stargazer).toBe(false);

    const tenObs = buyGenerator(
      makeState({ essence: 100_000_000_000, totalEssence: 10_000_000 }),
      'observatory',
      'max',
    );
    expect(tenObs.generators.observatory).toBeGreaterThanOrEqual(10);
    expect(tenObs.achievements.stargazer).toBe(true);

    const fountain = buyGenerator(
      makeState({ essence: 100_000_000, totalEssence: 10_000_000 }),
      'fountain',
    );
    expect(fountain.achievements.first_fountain).toBe(true);

    const portal = buyGenerator(
      makeState({ essence: 10_000_000_000, totalEssence: 10_000_000 }),
      'portal',
    );
    expect(portal.achievements.first_portal).toBe(true);
  });

  it('cada conquista dá +1% de produção', () => {
    const state = recalcDerived(
      makeState({
        generators: { ...INITIAL_STATE.generators, rain: 1 },
        achievements: { ...INITIAL_STATE.achievements, first_touch: true, first_rain: true },
      }),
    );
    expect(getGlobalMultiplier(state)).toBeCloseTo(1.02, 6);
    expect(state.essencePerSecond).toBeCloseTo(0.1 * 1.02, 6);
  });
});

describe('prestígio (renascer)', () => {
  it('ganho logarítmico: floor(10 × log10(total / (500 × 2^renasceres))) a partir de 5.000; o custo dobra a cada Renascer', () => {
    expect(getPrestigeGain(0)).toBe(0);
    expect(getPrestigeGain(1999)).toBe(0);
    expect(getPrestigeGain(4999)).toBe(0);
    expect(getPrestigeGain(5000)).toBe(10); // 10 × log10(10) = 10
    expect(getPrestigeGain(20_000)).toBe(16); // 10 × log10(40) = 16,02
    expect(getPrestigeGain(18_000)).toBe(15); // 10 × log10(36) = 15,56
    expect(getPrestigeGain(1_800_000)).toBe(35); // 10 × log10(3600) = 35,56
    expect(PRESTIGE_SEED_RATE).toBe(10);

    // o custo das sementes dobra a cada Renascer: o mesmo total rende menos (~3 sementes a menos por ciclo)
    expect(getPrestigeGain(5000, 1)).toBe(6); // 10 × log10(5) = 6,99
    expect(getPrestigeGain(5000, 2)).toBe(3); // 10 × log10(2,5) = 3,98
    expect(getPrestigeGain(5000, 3)).toBe(0); // custo 4.000, razão 1,25 → 0,97
    expect(getPrestigeGain(5000, 4)).toBe(0); // custo 8.000 > total
    expect(getPrestigeGain(8000, 4)).toBe(0); // razão 1 → 0
    expect(getPrestigeGain(getPrestigeRequirement(4), 4)).toBe(1); // limiar exato rende 1
    expect(getPrestigeGain(20_000, 1)).toBe(13); // 10 × log10(20)
    expect(getPrestigeGain(20_000, 2)).toBe(10); // 10 × log10(10)
    expect(getPrestigeGain(20_000, 3)).toBe(6); // 10 × log10(5)
    expect(getPrestigeGain(100_000_000, 0)).toBe(53); // 10 × log10(200.000)
    expect(getPrestigeGain(100_000_000, 1)).toBe(50);
    // eras tardias não explodem: 10^24 na run rende centenas de sementes, não milhões
    expect(getPrestigeGain(1e24, 0)).toBe(213);
    expect(getPrestigeGain(1e24, 20)).toBe(152);

    expect(PRESTIGE_COST_GROWTH).toBe(2);
    expect(getPrestigeCostMultiplier(0)).toBe(1);
    expect(getPrestigeCostMultiplier(3)).toBe(8);
    expect(getPrestigeCostMultiplier(-5)).toBe(1);
    expect(getPrestigeRequirement(0)).toBe(5000);
    expect(getPrestigeRequirement(2)).toBe(5000); // custo 2.000 × 1,259 = 2.518, vale o mínimo de 5.000
    expect(getPrestigeRequirement(3)).toBe(5036); // 4.000 × 1,259 = 5.035,7
    expect(getPrestigeRequirement(4)).toBe(10072); // 8.000 × 1,259 = 10.071,4
    expect(getPrestigeRequirement(6)).toBe(40286); // 32.000 × 1,259
  });

  it('não pode renascer sem essência suficiente (mínimo 5.000 e o limiar do ciclo)', () => {
    for (const total of [0, 1999, 2000, 4999]) {
      const state = makeState({ totalEssence: total });
      expect(canPrestige(state)).toBe(false);
      expect(prestige(state)).toBe(state);
    }
    // depois de vários Renasceres o mínimo efetivo sobe: no 5º ciclo precisa de 10.072
    expect(canPrestige(makeState({ totalEssence: 8000, prestigeCount: 4 }))).toBe(false);
    expect(canPrestige(makeState({ totalEssence: getPrestigeRequirement(4), prestigeCount: 4 }))).toBe(true);
    // em ciclos altos o limiar fica enorme (ciclo 72 → ~2,97 × 10^24)
    expect(canPrestige(makeState({ totalEssence: 1e24, prestigeCount: 72 }))).toBe(false);
    expect(canPrestige(makeState({ totalEssence: getPrestigeRequirement(72), prestigeCount: 72 }))).toBe(true);
  });

  it('renascer zera a run, mantém conquistas e dá sementes', () => {
    const before = recalcDerived(
      makeState({
        essence: 12_345,
        totalEssence: 18_000,
        lifetimeEssence: 50_000,
        generators: {
          ...INITIAL_STATE.generators,
          rain: 30,
          seed: 5,
          tree: 2,
          bird: 1,
          village: 2,
          workshop: 1,
          temple: 1,
        },
        upgrades: { ...INITIAL_STATE.upgrades, touch: true, cloud: true },
        trails: { ...INITIAL_STATE.trails, gen_rain: 4, global: 2 },
        achievements: { ...INITIAL_STATE.achievements, first_touch: true, first_rain: true, milestone: true },
        contractsDone: 3,
        totalClicks: 77,
        playTimeSeconds: 500,
        runTimeSeconds: 120,
        eventsSeen: 4,
        buffKind: 'meteor',
        buffMult: METEOR_BUFF_MULT,
        buffTime: 10,
        lightSeeds: 1,
        prestigeCount: 0,
        clickCombo: 3,
        clickComboTime: 1,
      }),
    );
    expect(canPrestige(before)).toBe(true);

    const after = prestige(before);
    const gain = getPrestigeGain(18_000); // 10 × log10(36) = 15
    expect(gain).toBe(15);
    expect(after.essence).toBe(0);
    expect(after.totalEssence).toBe(0);
    expect(after.generators).toEqual(INITIAL_STATE.generators);
    expect(after.upgrades).toEqual(INITIAL_STATE.upgrades);
    expect(after.trails).toEqual(INITIAL_STATE.trails);
    expect(after.lightSeeds).toBe(16);
    expect(after.prestigeCount).toBe(1);
    expect(after.contractsDone).toBe(3);
    expect(after.clickCombo).toBe(0);
    expect(after.clickComboTime).toBe(0);
    expect(after.runTimeSeconds).toBe(0);
    expect(after.playTimeSeconds).toBe(500);
    expect(after.eventsSeen).toBe(4);
    expect(after.buffKind).toBeNull();
    expect(after.buffMult).toBe(1);
    expect(after.buffTime).toBe(0);
    expect(after.lifetimeEssence).toBe(50_000);
    expect(after.totalClicks).toBe(77);
    expect(after.achievements.first_touch).toBe(true);
    expect(after.achievements.prestige_first).toBe(true);
    expect(after.essencePerSecond).toBe(0);
    // +32% (16 sementes × 2%) × bônus das conquistas
    expect(getGlobalMultiplier(after)).toBeCloseTo(
      (1 + PRESTIGE_SEED_BONUS * 16) * (1 + 0.01 * countUnlockedAchievements(after.achievements)),
      6,
    );
    // já no 2º ciclo o próximo Renascer custa o dobro: 10 × log10(18/1) = 12
    expect(getPrestigeGain(18_000, after.prestigeCount)).toBe(12);
    expect(after.achievements.prestige_first).toBe(true);
    expect(after.achievements.all_upgrades).toBe(false);
    expect(after.achievements.living_world).toBe(false);
  });

  it('sementes de luz aumentam a produção global', () => {
    const state = recalcDerived(
      makeState({
        generators: { ...INITIAL_STATE.generators, rain: 2 },
        lightSeeds: 4,
      }),
    );
    expect(state.essencePerSecond).toBeCloseTo(0.1 * 2 * (1 + PRESTIGE_SEED_BONUS * 4), 6);
  });
});

const ALL_ACHIEVEMENTS = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, true]),
) as GameState['achievements'];

describe('Oficina e Templo (civilização)', () => {
  it('só desbloqueiam em Mundo Vivo e mesma essência compra', () => {
    const early = makeState({ essence: 10_000_000, totalEssence: 1000 });
    expect(buyGenerator(early, 'workshop')).toBe(early);
    expect(buyGenerator(early, 'temple')).toBe(early);

    const alive = makeState({ essence: 10_000_000, totalEssence: 5000 });
    const one = buyGenerator(alive, 'workshop');
    expect(one.generators.workshop).toBe(1);
    expect(one.achievements.first_workshop).toBe(true);
    expect(one.achievements.first_temple).toBe(false);
    const two = buyGenerator({ ...one, essence: 10_000_000 }, 'temple');
    expect(two.generators.temple).toBe(1);
    expect(two.achievements.first_temple).toBe(true);
    expect(two.essencePerSecond).toBeGreaterThan(one.essencePerSecond);
  });

  it('a lista de geradores tem 22 tipos: 10 originais + 12 das eras 6 a 9 (Mundo Estelar, Singular, Infinito e dos Sonhos)', () => {
    expect(GENERATORS.map((g) => g.id)).toEqual([
      'rain',
      'seed',
      'tree',
      'bird',
      'village',
      'workshop',
      'temple',
      'observatory',
      'fountain',
      'portal',
      'rocket',
      'station',
      'beacon',
      'forge',
      'dyson',
      'singularity',
      'quasar',
      'nebula',
      'infinity',
      'dream',
      'starlight',
      'heart',
    ]);
    expect(GENERATORS.filter((g) => g.minStage === 6).map((g) => g.id)).toEqual(['rocket', 'station', 'beacon']);
    expect(GENERATORS.filter((g) => g.minStage === 7).map((g) => g.id)).toEqual(['forge', 'dyson', 'singularity']);
    expect(GENERATORS.filter((g) => g.minStage === 8).map((g) => g.id)).toEqual(['quasar', 'nebula', 'infinity']);
    expect(GENERATORS.filter((g) => g.minStage === 9).map((g) => g.id)).toEqual(['dream', 'starlight', 'heart']);
  });

  it('eras 6 e 7: geradores só desbloqueiam ao alcançar Mundo Estelar (100B) e Mundo Singular (10^24)', () => {
    for (const id of ['rocket', 'station', 'beacon'] as const) {
      const early = makeState({ essence: 1e40, totalEssence: 99_999_999_999 });
      expect(buyGenerator(early, id)).toBe(early);
      const ok = buyGenerator(makeState({ essence: 1e40, totalEssence: 100_000_000_000 }), id);
      expect(ok.generators[id]).toBe(1);
    }
    for (const id of ['forge', 'dyson', 'singularity'] as const) {
      const early = makeState({ essence: 1e40, totalEssence: 9.999e20 });
      expect(buyGenerator(early, id)).toBe(early);
      const ok = buyGenerator(makeState({ essence: 1e40, totalEssence: 1e24 }), id);
      expect(ok.generators[id]).toBe(1);
    }
  });

  it('Mundo Radiante (era 5): Observatório, Fonte e Portal só desbloqueiam com 10M de essência na run', () => {
    for (const id of ['observatory', 'fountain', 'portal'] as const) {
      const early = makeState({ essence: 1e15, totalEssence: 9_999_999 });
      expect(buyGenerator(early, id)).toBe(early);
      expect(buyGenerator(early, id).generators[id]).toBe(0);

      const radiant = makeState({ essence: 1e15, totalEssence: 10_000_000 });
      const bought = buyGenerator(radiant, id);
      expect(bought.generators[id]).toBe(1);
    }
  });
});

describe('eventos espaciais com efeito mecânico', () => {
  const baseState = (extra: Partial<GameState> = {}) =>
    recalcDerived(
      makeState({
        essence: 10,
        totalEssence: 5000,
        lifetimeEssence: 100,
        hasClicked: true,
        generators: { ...INITIAL_STATE.generators, rain: 10 },
        achievements: { ...ALL_ACHIEVEMENTS },
        ...extra,
      }),
    );

  it('meteoro dá +30% por 20s e eclipse dá x2 por 15s', () => {
    const base = baseState();
    const baseEps = base.essencePerSecond;
    const meteor = applySpaceEvent(base, 'meteor');
    expect(meteor.eventsSeen).toBe(1);
    expect(meteor.buffKind).toBe('meteor');
    expect(meteor.buffMult).toBeCloseTo(METEOR_BUFF_MULT, 6);
    expect(meteor.buffTime).toBe(METEOR_BUFF_SECONDS);
    expect(getEventBuffMultiplier(meteor)).toBeCloseTo(1.3, 6);
    expect(meteor.essencePerSecond).toBeCloseTo(baseEps * 1.3, 6);
    expect(meteor.essencePerClick).toBeCloseTo(getClickValue(meteor), 6);

    const eclipse = applySpaceEvent(base, 'eclipse');
    expect(eclipse.buffKind).toBe('eclipse');
    expect(eclipse.buffMult).toBeCloseTo(ECLIPSE_BUFF_MULT, 6);
    expect(eclipse.buffTime).toBe(ECLIPSE_BUFF_SECONDS);
    expect(eclipse.essencePerSecond).toBeCloseTo(baseEps * 2, 6);

    expect(getActiveBuffLabel('eclipse')).toBe('Alinhamento cósmico');
    expect(getActiveBuffLabel('meteor')).toBe('Poeira estelar');
    expect(getActiveBuffLabel('shooting')).toBe('Desejo realizado');
  });

  it('chuva de estrelas dá 30s de produção imediata', () => {
    const base = baseState();
    const bonus = base.essencePerSecond * SHOOTING_STAR_BONUS_SECONDS;
    const after = applySpaceEvent(base, 'shooting');
    expect(after.buffKind).toBeNull();
    expect(after.eventsSeen).toBe(1);
    expect(after.essence).toBeCloseTo(base.essence + bonus, 6);
    expect(after.totalEssence).toBeCloseTo(base.totalEssence + bonus, 6);
    expect(after.lifetimeEssence).toBeCloseTo(base.lifetimeEssence + bonus, 6);
  });

  it('tick consome o buff, produz com o multiplicador e depois volta à taxa base', () => {
    const base = baseState({ essence: 0 });
    const baseEps = base.essencePerSecond;
    const buffed = applySpaceEvent(base, 'eclipse');
    const t10 = tick(buffed, 10);
    expect(t10.buffTime).toBeCloseTo(5, 6);
    expect(t10.buffKind).toBe('eclipse');
    expect(t10.essence - buffed.essence).toBeCloseTo(baseEps * 2 * 10, 6);
    expect(t10.essencePerSecond).toBeCloseTo(baseEps * 2, 6);

    const t20 = tick(t10, 8); // 5s com buff + 3s sem
    expect(t20.buffTime).toBe(0);
    expect(t20.buffKind).toBeNull();
    expect(t20.buffMult).toBe(1);
    expect(t20.essence - t10.essence).toBeCloseTo(baseEps * 2 * 5 + baseEps * 3, 6);
    expect(t20.essencePerSecond).toBeCloseTo(baseEps, 6);
    expect(t20.playTimeSeconds).toBeCloseTo(18, 6);
    expect(t20.runTimeSeconds).toBeCloseTo(18, 6);
    expect(t20.eventsSeen).toBe(1);
  });
});

describe('estatísticas e produção', () => {
  it('getProductionBreakdown soma a produção total e distribui a participação', () => {
    const state = recalcDerived(
      makeState({
        generators: { ...INITIAL_STATE.generators, rain: 10, seed: 5, village: 2, workshop: 1, temple: 1 },
        achievements: { ...ALL_ACHIEVEMENTS },
      }),
    );
    const rows = getProductionBreakdown(state);
    expect(rows).toHaveLength(GENERATORS.length);
    const sum = rows.reduce((acc, r) => acc + r.perSecond, 0);
    const shares = rows.reduce((acc, r) => acc + r.share, 0);
    expect(sum).toBeCloseTo(state.essencePerSecond, 6);
    expect(shares).toBeCloseTo(1, 6);
    expect(rows.find((r) => r.id === 'rain')?.owned).toBe(10);
    expect(rows.find((r) => r.id === 'temple')?.perSecond).toBeGreaterThan(0);
  });

  it('sem geradores, a quebra fica zerada (sem divisão por zero)', () => {
    const rows = getProductionBreakdown(recalcDerived(makeState()));
    expect(rows.every((r) => r.perSecond === 0 && r.share === 0)).toBe(true);
  });

  it('tick acumula tempo de jogo só depois do primeiro clique', () => {
    const idle = makeState();
    expect(tick(idle, 3)).toBe(idle);
    const clicked = recalcDerived(
      makeState({ hasClicked: true, generators: { ...INITIAL_STATE.generators, rain: 10 } }),
    );
    const after = tick(clicked, 2.5);
    expect(after.playTimeSeconds).toBeCloseTo(2.5, 6);
    expect(after.runTimeSeconds).toBeCloseTo(2.5, 6);
  });

  it('formata duração longa com dias', () => {
    expect(formatDuration(3600)).toBe('1h 0m');
    expect(formatDuration(90_000)).toBe('1d 1h');
    expect(formatDuration(172_800)).toBe('2d 0h');
  });
});

describe('ritmo dos eventos espaciais', () => {
  it('primeiro evento é ocasional (~45s) e o intervalo fica entre 2 e 4 minutos', () => {
    expect(SPACE_EVENT_FIRST_DELAY_MS).toBe(45_000);
    expect(SPACE_EVENT_GAP_MIN_MS).toBe(120_000);
    expect(SPACE_EVENT_GAP_MAX_MS).toBe(240_000);
    expect(getNextSpaceEventDelay(0)).toBe(120_000);
    expect(getNextSpaceEventDelay(0.5)).toBe(180_000);
    expect(getNextSpaceEventDelay(1)).toBe(240_000);
    // valores fora de 0..1 são limitados
    expect(getNextSpaceEventDelay(-3)).toBe(120_000);
    expect(getNextSpaceEventDelay(9)).toBe(240_000);
  });

  it('o intervalo mínimo é bem maior que a duração dos buffs (não fica evento o tempo todo)', () => {
    expect(SPACE_EVENT_GAP_MIN_MS).toBeGreaterThan(METEOR_BUFF_SECONDS * 1000 * 3);
    expect(SPACE_EVENT_GAP_MIN_MS).toBeGreaterThan(ECLIPSE_BUFF_SECONDS * 1000 * 3);
  });

  it('sorteia eclipse com menos frequência (meteoro 45%, chuva 35%, eclipse 20%)', () => {
    expect(pickSpaceEventKind(0)).toBe('meteor');
    expect(pickSpaceEventKind(0.44)).toBe('meteor');
    expect(pickSpaceEventKind(0.45)).toBe('shooting');
    expect(pickSpaceEventKind(0.79)).toBe('shooting');
    expect(pickSpaceEventKind(0.8)).toBe('eclipse');
    expect(pickSpaceEventKind(0.999999)).toBe('eclipse');
    // distribuição aproximada em 1000 sorteios
    const counts: Record<string, number> = { meteor: 0, shooting: 0, eclipse: 0 };
    for (let i = 0; i < 1000; i++) counts[pickSpaceEventKind((i + 0.5) / 1000)]++;
    expect(counts).toEqual({ meteor: 450, shooting: 350, eclipse: 200 });
  });
});

describe('eras 6 e 7: geradores, eco da época e trilhas', () => {
  it('Eco da Época: +25% por era passada desde a era do gerador', () => {
    expect(ERA_ECHO_BONUS).toBe(0.25);
    expect(getEraEchoMultiplier(0, 0)).toBe(1);
    expect(getEraEchoMultiplier(0, 5)).toBe(2.25);
    expect(getEraEchoMultiplier(4, 5)).toBe(1.25);
    expect(getEraEchoMultiplier(5, 5)).toBe(1);
    expect(getEraEchoMultiplier(5, 7)).toBe(1.5);
    expect(getEraEchoMultiplier(6, 5)).toBe(1);
    // produção: 1 chuva na era 5 = 0,1 × 2,25; na era 7 = 0,1 × 2,75
    const era5 = recalcDerived(makeState({ totalEssence: 10_000_000, generators: { ...INITIAL_STATE.generators, rain: 1 } }));
    expect(era5.essencePerSecond).toBeCloseTo(0.1 * 2.25, 6);
    const era7 = recalcDerived(makeState({ totalEssence: 1e24, generators: { ...INITIAL_STATE.generators, rain: 1 } }));
    expect(era7.essencePerSecond).toBeCloseTo(0.1 * 2.75, 6);
    // gerador da própria era ainda não tem eco
    const rocket = recalcDerived(makeState({ totalEssence: 1e11, generators: { ...INITIAL_STATE.generators, rocket: 1 } }));
    expect(rocket.essencePerSecond).toBeCloseTo(70_000_000, 6);
  });

  it('catálogo de upgrades: 76 únicos + trilhas repetíveis = 400+ upgrades', () => {
    expect(TRAILS.length).toBe(29);
    expect(TRAIL_LEVELS_TOTAL).toBeGreaterThanOrEqual(250);
    expect(UPGRADE_CATALOG_SIZE).toBeGreaterThanOrEqual(300);
    expect(UPGRADE_CATALOG_SIZE).toBe(UPGRADES.length + TRAIL_LEVELS_TOTAL);
    // cada gerador tem sua trilha, começando na era dele, e seu upgrade único x2
    for (const gen of GENERATORS) {
      const trail = TRAILS.find((t) => t.id === `gen_${gen.id}`);
      expect(trail).toBeTruthy();
      expect(trail!.minStage).toBe(gen.minStage);
      expect(trail!.maxLevel).toBe(TRAIL_GENERATOR_MAX_LEVEL);
      expect(trail!.multiplier).toBe(2);
      expect(UPGRADES.some((u) => u.target === 'generator' && u.generatorId === gen.id)).toBe(true);
    }
  });

  it('trilhas: custo cresce pelo custo do nível, efeito multiplica produção, clique e Pulso', () => {
    const rainTrail = TRAILS.find((t) => t.id === 'gen_rain')!;
    expect(getTrailCost(rainTrail, 0)).toBe(rainTrail.baseCost);
    expect(getTrailCost(rainTrail, 1)).toBe(Math.ceil(rainTrail.baseCost * rainTrail.costMultiplier));
    // trilha do gerador: chuva ×2 no nível 1 (e ×4 no nível 2)
    // estado na era 4 (Mundo Vivo) para as trilhas global (era 4), click (era 2) e de gerador estarem liberadas;
    // a chuva (era 0) na era 4 tem eco ×2 → 0,2/s
    const base = recalcDerived(
      makeState({ essence: 1e9, totalEssence: 5000, generators: { ...INITIAL_STATE.generators, rain: 1 } }),
    );
    expect(base.essencePerSecond).toBeCloseTo(0.2, 6);
    expect(canBuyTrail(base, rainTrail)).toBe(true);
    const bought = buyTrail(base, 'gen_rain');
    expect(bought.trails.gen_rain).toBe(1);
    expect(bought.essence).toBe(base.essence - getTrailCost(rainTrail, 0));
    const growth = bought.essencePerSecond / base.essencePerSecond;
    // ×2 da trilha × bônus das conquistas novas (Primeira chuva + Primeiro passo da trilha)
    expect(growth).toBeCloseTo(2 * (getGlobalMultiplier(bought) / getGlobalMultiplier(base)), 6);
    // não compra sem essência nem acima do máximo
    const poor = { ...base, essence: 0 };
    expect(buyTrail(poor, 'gen_rain')).toBe(poor);
    const maxed = { ...base, essence: 1e40, trails: { ...base.trails, gen_rain: rainTrail.maxLevel } };
    expect(canBuyTrail(maxed, rainTrail)).toBe(false);
    expect(buyTrail(maxed, 'gen_rain')).toBe(maxed);
    // trilha global ×1,5 e trilha de clique ×1,25
    const g = buyTrail(base, 'global');
    expect(g.essencePerSecond / base.essencePerSecond).toBeCloseTo(
      1.5 * (getGlobalMultiplier(g) / getGlobalMultiplier(base)),
      6,
    );
    const c = buyTrail(base, 'click');
    expect(c.trails.click).toBe(1);
    // o mesmo estado com a trilha de clique zerada: valor do clique exatamente ×1,25
    expect(
      getClickValue(c) / getClickValue({ ...c, trails: { ...c.trails, click: 0 } }),
    ).toBeCloseTo(1.25, 6);
    // trilha de Pulso Expansivo soma +1 pilha máxima; Pulso Maior dobra o teto (5 → 10)
    expect(getClickComboMax(INITIAL_STATE.upgrades)).toBe(5);
    expect(getClickComboMax({ ...INITIAL_STATE.upgrades, pulse_max: true })).toBe(10);
    expect(
      getClickComboMax({ ...INITIAL_STATE.upgrades, pulse_max: true }, { ...INITIAL_STATE.trails, comboMax: 3 }),
    ).toBe(13);
    // trilha do Cálice Eterno amplia o offline: 8h → 16h → 32h base; com o Cálice da Lua (x3), 96h
    const cupUpgrades = { ...INITIAL_STATE.upgrades, cup: true };
    expect(getOfflineCapSeconds(INITIAL_STATE.upgrades, { ...INITIAL_STATE.trails, offlineCap: 1 })).toBe(16 * 3600);
    expect(getOfflineCapSeconds(cupUpgrades, { ...INITIAL_STATE.trails, offlineCap: 2 })).toBe(96 * 3600);
    // trilha de evento + Olhos no Céu/Ecos do Cosmos ampliam duração e força dos buffs
    expect(
      getEventDurationMultiplier({ ...INITIAL_STATE.upgrades, sky_eyes: true }, { ...INITIAL_STATE.trails, eventDuration: 2 }),
    ).toBeCloseTo(1.5 * 1.2 * 1.2, 6);
    expect(
      getEventPowerMultiplier({ ...INITIAL_STATE.upgrades, sky_echo: true }, { ...INITIAL_STATE.trails, eventPower: 2 }),
    ).toBeCloseTo(1.25 * 1.15 * 1.15, 6);
    // trilha bloqueada pela era não compra (eventPower exige Mundo Radiante)
    const eventTrail = TRAILS.find((t) => t.id === 'eventPower')!;
    expect(isTrailUnlocked(makeState({ totalEssence: 1000 }), eventTrail)).toBe(false);
    expect(isTrailUnlocked(makeState({ totalEssence: 10_000_000 }), eventTrail)).toBe(true);
    const earlyEvent = makeState({ essence: 1e40, totalEssence: 1000 });
    expect(canBuyTrail(earlyEvent, eventTrail)).toBe(false);
    expect(buyTrail(earlyEvent, 'eventPower')).toBe(earlyEvent);
  });

  it('Pulso Maior e trilhas de Pulso: cliques saturam em 10 (ou mais) pilhas', () => {
    let s = makeState({ upgrades: { ...INITIAL_STATE.upgrades, pulse_max: true } });
    for (let i = 0; i < 15; i++) s = generateEssence(s);
    expect(s.clickCombo).toBe(10);
    expect(getClickComboMultiplier(s)).toBeCloseTo(3, 6); // 1 + 0,2 × 10
    const upgraded = makeState({
      upgrades: { ...INITIAL_STATE.upgrades, pulse_max: true, pulse: true, pulse_flow: true },
    });
    expect(getClickComboWindow(upgraded.upgrades)).toBeCloseTo(1.3 * 1.7 * 2, 6);
    expect(
      getClickComboWindow(upgraded.upgrades, { ...INITIAL_STATE.trails, comboWindow: 1 }),
    ).toBeCloseTo(1.3 * 1.7 * 2 * 1.5, 6);
  });

  it('upgrades novos: Toque de Cometa, Olhos no Céu, Ecos do Cosmos e globais de era (minStage)', () => {
    const comet = UPGRADES.find((u) => u.id === 'comet')!;
    const skyEyes = UPGRADES.find((u) => u.id === 'sky_eyes')!;
    const constellation = UPGRADES.find((u) => u.id === 'constellation')!;
    const prism = UPGRADES.find((u) => u.id === 'prism')!;
    expect(getUpgradeUnlockStage(skyEyes)).toBe(5);
    expect(getUpgradeUnlockStage(constellation)).toBe(6);
    expect(getUpgradeUnlockStage(prism)).toBe(6);
    expect(getUpgradeUnlockStage(UPGRADES.find((u) => u.id === 'awakening')!)).toBe(7);
    const early = makeState({ essence: 1e40, totalEssence: 100 });
    expect(canBuyUpgrade(early, comet)).toBe(false);
    expect(canBuyUpgrade(early, constellation)).toBe(false);
    const late = makeState({ essence: 1e40, totalEssence: 1e24 });
    expect(canBuyUpgrade(late, constellation)).toBe(true);
    // clique: Toque de Vida × Toque de Cometa = x4
    const clicked = makeState({ upgrades: { ...INITIAL_STATE.upgrades, touch: true, comet: true } });
    expect(getClickValue({ ...clicked, essencePerSecond: 0 })).toBeCloseTo(4, 6);
    // eventos: sem upgrades, multiplicadores neutros
    expect(getEventDurationMultiplier(INITIAL_STATE.upgrades)).toBe(1);
    expect(getEventPowerMultiplier(INITIAL_STATE.upgrades)).toBe(1);
  });

  it('cada gerador novo do Mundo Estelar/Singular tem produção e custo crescentes', () => {
    const by = (id: string) => GENERATORS.find((g) => g.id === id)!;
    const chain = ['rocket', 'station', 'beacon', 'forge', 'dyson', 'singularity'].map(by);
    for (let i = 1; i < chain.length; i++) {
      expect(chain[i].baseCost).toBeGreaterThan(chain[i - 1].baseCost);
      expect(chain[i].baseProduction).toBeGreaterThan(chain[i - 1].baseProduction);
      expect(chain[i].minStage).toBeGreaterThanOrEqual(chain[i - 1].minStage);
    }
    expect(chain[0].minStage).toBe(6);
    expect(chain[5].minStage).toBe(7);
  });
});

describe('formas das eras (construções e animais antigos evoluem nas eras novas)', () => {
  it('cada forma é um upgrade único de gerador ×2 com minStage da sua era (5 Mágica, 6 Tecnológica, 7 Cósmica)', () => {
    expect(GENERATOR_FORMS).toHaveLength(11);
    for (const form of GENERATOR_FORMS) {
      const u = UPGRADES.find((x) => x.id === form.upgradeId);
      expect(u).toBeTruthy();
      expect(u!.target).toBe('generator');
      expect(u!.generatorId).toBe(form.generatorId);
      expect(u!.multiplier).toBe(2);
      expect(getUpgradeUnlockStage(u!)).toBe(form.era);
      expect(form.theme).toBe(form.era === 5 ? 'magic' : form.era === 6 ? 'tech' : 'singular');
      expect(form.name).not.toBe(GENERATORS.find((g) => g.id === form.generatorId)!.name);
    }
    // village: 3 formas (tendas → prédios → torres); workshop/temple/bird/tree: 2 cada (mágica → tecnológica)
    const byGen = (id: string) => GENERATOR_FORMS.filter((x) => x.generatorId === id).map((x) => x.upgradeId);
    expect(byGen('village')).toEqual(['village_tents', 'village_towers', 'village_spires']);
    expect(byGen('workshop')).toEqual(['workshop_arcane', 'workshop_reactor']);
    expect(byGen('temple')).toEqual(['temple_sanctuary', 'temple_starlight']);
    expect(byGen('bird')).toEqual(['bird_spirits', 'bird_drones']);
    expect(byGen('tree')).toEqual(['tree_radiant', 'tree_circuit']);
    // eras das formas: só 5, 6 e 7
    expect([...new Set(GENERATOR_FORMS.map((x) => x.era))].sort()).toEqual([5, 6, 7]);
  });

  it('getGeneratorForm: base → tendas mágicas → prédios → torres; vale a forma de maior era comprada (independente da ordem)', () => {
    const base = makeState();
    expect(getGeneratorForm(base.upgrades, 'village')).toMatchObject({ form: 'base', name: 'Cabana', theme: 'base', era: 4 });
    const tents = { ...base, upgrades: { ...base.upgrades, village_tents: true } };
    expect(getGeneratorForm(tents.upgrades, 'village')).toMatchObject({
      form: 'village_tents',
      name: 'Tenda Mágica',
      theme: 'magic',
      era: 5,
    });
    const towers = { ...tents, upgrades: { ...tents.upgrades, village_towers: true } };
    expect(getGeneratorForm(towers.upgrades, 'village')).toMatchObject({
      form: 'village_towers',
      name: 'Prédio Estelar',
      theme: 'tech',
      era: 6,
    });
    const spires = { ...towers, upgrades: { ...towers.upgrades, village_spires: true } };
    expect(getGeneratorForm(spires.upgrades, 'village')).toMatchObject({
      form: 'village_spires',
      name: 'Torre Quântica',
      theme: 'singular',
      era: 7,
    });
    // comprar a forma mais nova sem as anteriores ainda vale a mais nova
    const onlySpires = { ...base, upgrades: { ...base.upgrades, village_spires: true } };
    expect(getGeneratorForm(onlySpires.upgrades, 'village').form).toBe('village_spires');

    // animais e natureza também evoluem (e cada um tem sua própria forma)
    const nature = {
      ...base,
      upgrades: { ...base.upgrades, tree_radiant: true, tree_circuit: true, bird_spirits: true, workshop_arcane: true },
    };
    expect(getGeneratorForm(nature.upgrades, 'tree')).toMatchObject({ name: 'Árvore de Circuito', theme: 'tech' });
    expect(getGeneratorForm(nature.upgrades, 'bird')).toMatchObject({ name: 'Pássaro de Luz', theme: 'magic' });
    expect(getGeneratorForm(nature.upgrades, 'workshop')).toMatchObject({ name: 'Ateliê Arcano', theme: 'magic' });
    // geradores sem forma continuam com o nome base
    expect(getGeneratorForm(nature.upgrades, 'rain')).toMatchObject({ form: 'base', name: 'Gota de Chuva', theme: 'base' });
    expect(getGeneratorForm(nature.upgrades, 'observatory').form).toBe('base');
  });

  it('comprar a forma custa o preço, dobra a produção do gerador e o breakdown passa a usar o novo nome', () => {
    const early = makeState({
      essence: 1e12,
      totalEssence: 10_000_000,
      generators: { ...INITIAL_STATE.generators, village: 3 },
    });
    const formDef = UPGRADES.find((u) => u.id === 'village_tents')!;
    // o upgrade de forma só aparece na era 5 (antes disso fica invisível/bloqueado)
    expect(isUpgradeUnlocked(makeState({ totalEssence: 1_000_000 }), formDef)).toBe(false);
    expect(canBuyUpgrade(early, formDef)).toBe(true);
    const bought = buyUpgrade(early, 'village_tents');
    expect(bought.upgrades.village_tents).toBe(true);
    expect(bought.essence).toBe(early.essence - formDef.cost);

    // sem conquistas para a razão ser exatamente ×2
    const plain = { ...early, achievements: {} as GameState['achievements'] };
    const before = recalcDerived(plain);
    const after = recalcDerived({ ...plain, upgrades: { ...plain.upgrades, village_tents: true } });
    expect(after.essencePerSecond).toBeCloseTo(before.essencePerSecond * 2, 6);

    const rows = getProductionBreakdown(bought);
    expect(rows.find((r) => r.id === 'village')?.name).toBe('Tenda Mágica');
    expect(rows.find((r) => r.id === 'rain')?.name).toBe('Gota de Chuva');
  });

  it('temas das eras: Origem → Natureza → Primitiva → Mágica → Tecnológica → Cósmica → Infinito → Onírica', () => {
    expect(STAGE_THEME_NAMES).toHaveLength(10);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(getEraTheme)).toEqual([
      'Origem',
      'Origem',
      'Natureza',
      'Natureza',
      'Primitiva',
      'Mágica',
      'Tecnológica',
      'Cósmica',
      'Infinito',
      'Onírica',
    ]);
    expect(getEraTheme(99)).toBe('Onírica');
    expect(getEraTheme(-5)).toBe('Origem');
  });

  it('upgrades e trilhas antigos foram organizados por era (custo coerente e minStage temático)', () => {
    // upgrades que antes apareciam desde o início agora esperam a era do custo deles
    expect(getUpgradeUnlockStage(UPGRADES.find((u) => u.id === 'cup')!)).toBe(4);
    expect(getUpgradeUnlockStage(UPGRADES.find((u) => u.id === 'heart')!)).toBe(5);
    expect(getUpgradeUnlockStage(UPGRADES.find((u) => u.id === 'cosmos')!)).toBe(5);
    expect(TRAILS.find((t) => t.id === 'global')!.minStage).toBe(4);
    expect(TRAILS.find((t) => t.id === 'click')!.minStage).toBe(2);
    expect(TRAILS.find((t) => t.id === 'comboWindow')!.minStage).toBe(4);
    expect(TRAILS.find((t) => t.id === 'comboMax')!.minStage).toBe(4);
    expect(TRAILS.find((t) => t.id === 'eventPower')!.minStage).toBe(5);
    // nenhum upgrade de gerador aparece antes do gerador existir
    for (const u of UPGRADES) {
      if (u.target === 'generator' && u.generatorId) {
        const gen = GENERATORS.find((g) => g.id === u.generatorId)!;
        expect(getUpgradeUnlockStage(u)).toBeGreaterThanOrEqual(gen.minStage);
      }
    }
  });
});

describe('eventos com upgrades de duração/força', () => {
  it('Olhos no Céu e Ecos do Cosmos alteram buff e chuva de estrelas', () => {
    const base = recalcDerived(
      makeState({ essence: 0, totalEssence: 0, generators: { ...INITIAL_STATE.generators, rain: 10 } }),
    );
    const geared = { ...base, upgrades: { ...base.upgrades, sky_eyes: true, sky_echo: true } };
    const eclipse = applySpaceEvent(geared, 'eclipse');
    expect(eclipse.buffMult).toBeCloseTo(ECLIPSE_BUFF_MULT * 1.25, 6);
    expect(eclipse.buffTime).toBeCloseTo(ECLIPSE_BUFF_SECONDS * 1.5, 6);
    const meteor = applySpaceEvent(geared, 'meteor');
    expect(meteor.buffMult).toBeCloseTo(METEOR_BUFF_MULT * 1.25, 6);
    expect(meteor.buffTime).toBeCloseTo(METEOR_BUFF_SECONDS * 1.5, 6);
    const shooting = applySpaceEvent(geared, 'shooting');
    const bonus = geared.essencePerSecond * SHOOTING_STAR_BONUS_SECONDS * 1.5;
    expect(shooting.essence - geared.essence).toBeCloseTo(bonus, 6);
  });
});

describe('contratos cósmicos, Mordomo Estelar e Toque automático', () => {
  it('contratos só valem depois do 1º Renascer e pagam sementes + 1 min de produção', () => {
    expect(isContractsUnlocked(makeState({ prestigeCount: 0 }))).toBe(false);
    const fresh = makeState({ prestigeCount: 1, contractsDone: 0, lifetimeEssence: 0 });
    expect(getActiveContract(fresh)).toMatchObject({ index: 0, metric: 'essence', target: 25_000, ready: false });
    // ao cumprir o 1º contrato (25K vitalícios), recebe 1 semente + 60s de produção
    const producing = recalcDerived(
      makeState({
        prestigeCount: 1,
        contractsDone: 0,
        lifetimeEssence: 24_999,
        totalEssence: 0,
        generators: { ...INITIAL_STATE.generators, rain: 100 },
      }),
    );
    const completed = applyAchievements({ ...producing, lifetimeEssence: 30_000 });
    expect(completed.contractsDone).toBeGreaterThanOrEqual(1);
    expect(completed.lightSeeds).toBe(producing.lightSeeds + 1);
    expect(completed.essence - producing.essence).toBeGreaterThanOrEqual(producing.essencePerSecond * 60);
    // sem Renascer, o contador de contratos não anda
    const locked = applyAchievements({ ...producing, prestigeCount: 0, lifetimeEssence: 1e9 });
    expect(locked.contractsDone).toBe(0);
  });

  it('a sequência alterna essência → cliques → eventos → geradores → upgrades e as metas crescem', () => {
    expect(getContractSpec(0).metric).toBe('essence');
    expect(getContractSpec(1).metric).toBe('clicks');
    expect(getContractSpec(2).metric).toBe('events');
    expect(getContractSpec(3).metric).toBe('builders');
    expect(getContractSpec(4).metric).toBe('upgrades');
    expect(getContractSpec(5)).toEqual({ metric: 'essence', target: 25_000 * 5 });
    // depois da escada de upgrades (12 tiers) volta para essência no mesmo tier
    const far = getContractSpec(4 + 12 * 5);
    expect(far.metric).toBe('essence');
    expect(far.target).toBe(25_000 * 5 ** 12);
    // recompensa em sementes cresce devagar (1 + 1 a cada 15 contratos)
    const mid = makeState({ prestigeCount: 1, contractsDone: 30, lifetimeEssence: 0 });
    expect(getActiveContract(mid).rewardSeeds).toBe(3);
  });

  it('mecânicas liberadas por era: Mordomo Estelar (6) e Toque automático (7)', () => {
    expect(isStewardUnlocked(5)).toBe(false);
    expect(isStewardUnlocked(6)).toBe(true);
    expect(isAutoClickUnlocked(6)).toBe(false);
    expect(isAutoClickUnlocked(7)).toBe(true);
    // toque automático rende o valor base do clique (sem Pulso) e conta como clique
    const s = makeState({ generators: { ...INITIAL_STATE.generators, rain: 10 } });
    const auto = generateAutoEssence(s);
    expect(auto.totalClicks).toBe(s.totalClicks + 1);
    expect(auto.clickCombo).toBe(0);
    expect(auto.essence - s.essence).toBeCloseTo(getClickValue(s), 6);
  });

  it('upgrades do Toque automático: Mordomo Ágil (÷1,5 no intervalo), Mãos Cósmicas (×2 no ganho) e Harmonia (Pulso)', () => {
    const defs = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
    expect(defs.steward_wind).toMatchObject({ target: 'autoClickRate', multiplier: 1.5, minStage: 7 });
    expect(defs.steward_hands).toMatchObject({ target: 'autoClickPower', multiplier: 2, minStage: 7 });
    expect(defs.steward_harmony).toMatchObject({ target: 'autoClickPulso', minStage: 7 });
    // custos crescentes dentro da era 7 (ordenados junto com os outros upgrades do Mundo Singular)
    expect(defs.steward_wind.cost).toBeLessThan(defs.steward_hands.cost);
    expect(defs.steward_hands.cost).toBeLessThan(defs.steward_harmony.cost);

    const base = INITIAL_STATE.upgrades;
    expect(getAutoClickStats(base)).toEqual({ intervalMs: 1500, power: 1, pulso: false, toques: 1 });
    expect(getAutoClickStats({ ...base, steward_wind: true })).toEqual({ intervalMs: 1000, power: 1, pulso: false, toques: 1 });
    expect(getAutoClickStats({ ...base, steward_hands: true })).toEqual({ intervalMs: 1500, power: 2, pulso: false, toques: 1 });
    expect(getAutoClickStats({ ...base, steward_harmony: true })).toEqual({ intervalMs: 1500, power: 1, pulso: true, toques: 1 });
    const all = getAutoClickStats({ ...base, steward_wind: true, steward_hands: true, steward_harmony: true });
    expect(all).toEqual({ intervalMs: 1000, power: 2, pulso: true, toques: 1 });
    // Infatigável soma +1 toque; Ascendente dobra a força de novo; Mordomos Extras (relíquia) somam +1 cada
    expect(getAutoClickStats({ ...base, steward_overclock: true, steward_ascendant: true })).toEqual({
      intervalMs: 1500,
      power: 2,
      pulso: false,
      toques: 2,
    });
    expect(
      getAutoClickStats(
        { ...base, steward_overclock: true, steward_ascendant: true },
        { ...emptySeedUpgrades(), steward_extra: 2 },
      ),
    ).toEqual({ intervalMs: 1500, power: 2, pulso: false, toques: 4 });
    // trava de segurança para upgrades futuros mais rápidos
    expect(AUTO_CLICK_MIN_INTERVAL_MS).toBeGreaterThanOrEqual(100);
    expect(all.intervalMs).toBeGreaterThanOrEqual(AUTO_CLICK_MIN_INTERVAL_MS);
  });

  it('Toque automático com Harmonia vira Pulso (soma pilha, usa o multiplicador e renova a janela) e Mãos Cósmicas dobra tudo', () => {
    const gens = { ...INITIAL_STATE.generators, rain: 10 };
    const ups = (extra: Partial<GameState['upgrades']>) => ({ ...INITIAL_STATE.upgrades, ...extra });

    // Mãos Cósmicas: clique seco em dobro, sem acumular Pulso
    const strongState = recalcDerived(makeState({ generators: gens, upgrades: ups({ steward_hands: true }) }));
    const strong = generateAutoEssence(strongState);
    expect(strong.clickCombo).toBe(0);
    expect(strong.clickComboTime).toBe(0);
    expect(strong.totalClicks).toBe(strongState.totalClicks + 1);
    expect(getAutoClickGain(strongState)).toBeCloseTo(getClickValue(strongState) * 2, 6);
    expect(strong.essence - strongState.essence).toBeCloseTo(getClickValue(strongState) * 2, 6);

    // Harmonia: o 1º toque vale como 1º clique (sem pilha anterior), soma 1 pilha e abre a janela
    const harmonyState = recalcDerived(makeState({ generators: gens, upgrades: ups({ steward_harmony: true }) }));
    const win = getClickComboWindow(harmonyState.upgrades, harmonyState.trails);
    const first = generateAutoEssence(harmonyState);
    expect(first.clickCombo).toBe(1);
    expect(first.clickComboTime).toBeCloseTo(win, 6);
    expect(first.essence - harmonyState.essence).toBeCloseTo(getClickValue(harmonyState), 6);

    // 2º toque emenda: usa a pilha anterior (×1,2) e sobe para 2
    const second = generateAutoEssence(first);
    expect(second.clickCombo).toBe(2);
    expect(second.clickComboTime).toBeCloseTo(win, 6);
    // o 1º toque também libera conquistas (que aumentam a produção); o valor base é o do estado atual
    expect(second.essence - first.essence).toBeCloseTo(getClickValue(first) * (1 + CLICK_COMBO_STEP), 6);

    // Harmonia + Mãos Cósmicas: ×2 em cima do Pulso
    const full = recalcDerived(
      makeState({ generators: gens, upgrades: ups({ steward_hands: true, steward_harmony: true }) }),
    );
    const fullFirst = generateAutoEssence(full);
    expect(fullFirst.essence - full.essence).toBeCloseTo(getClickValue(full) * 2, 6);
    const fullSecond = generateAutoEssence(fullFirst);
    expect(fullSecond.essence - fullFirst.essence).toBeCloseTo(getClickValue(fullFirst) * 2 * (1 + CLICK_COMBO_STEP), 6);

    // Pulso frio não conta pilha antiga: usa 0 antes e ainda assim liga o Pulso
    const cold = generateAutoEssence({ ...fullSecond, clickCombo: 4, clickComboTime: 0 });
    expect(cold.clickCombo).toBe(1);
    expect(cold.clickComboTime).toBeCloseTo(win, 6);
    expect(cold.essence - fullSecond.essence).toBeCloseTo(getClickValue(fullSecond) * 2, 6);

    // teto de pilhas respeitado (não passa de getClickComboMax e usa o teto no multiplicador)
    const maxStacks = getClickComboMax(harmonyState.upgrades, harmonyState.trails);
    const atMax = generateAutoEssence({ ...first, clickCombo: maxStacks, clickComboTime: win });
    expect(atMax.clickCombo).toBe(maxStacks);
    expect(atMax.essence - first.essence).toBeCloseTo(
      getClickValue(first) * (1 + CLICK_COMBO_STEP * maxStacks),
      6,
    );

    // ganho nominal (getAutoClickGain): vale o Pulso atual, ou o clique seco sem Harmonia
    expect(getAutoClickGain(first)).toBeCloseTo(getClickValue(first) * (1 + CLICK_COMBO_STEP), 6);
    expect(getAutoClickGain({ ...harmonyState, clickCombo: 4, clickComboTime: 0 })).toBeCloseTo(
      getClickValue(harmonyState),
      6,
    );
    // mesmo quando a essência é tão maior que o clique que o delta arredonda para 0 no float,
    // o ganho nominal (usado no "+valor" / faíscas do Toque automático) continua correto
    const rich = { ...harmonyState, essence: 1e28, totalEssence: 1e28, lifetimeEssence: 1e28 };
    expect(getAutoClickGain(rich)).toBeCloseTo(getClickValue(rich), 6);
    const richAfter = generateAutoEssence(rich);
    expect(richAfter.essence - rich.essence).toBe(0);
    expect(richAfter.totalClicks).toBe(rich.totalClicks + 1);

    // dano gigante nunca passa do teto do jogo
    const huge = { ...full, essence: MAX_GAME_NUMBER - 1, totalEssence: MAX_GAME_NUMBER, lifetimeEssence: MAX_GAME_NUMBER };
    const capped = generateAutoEssence(huge);
    expect(capped.essence).toBe(MAX_GAME_NUMBER);
    expect(capped.totalEssence).toBe(MAX_GAME_NUMBER);
  });

  it('devMaxTrails leva todas as trilhas ao máximo e libera conquistas de trilha', () => {
    const maxed = devMaxTrails(makeState({ totalEssence: 1e24 }));
    for (const t of TRAILS) expect(maxed.trails[t.id]).toBe(t.maxLevel);
    expect(maxed.achievements.first_trail).toBe(true);
    expect(maxed.achievements.all_trails).toBe(true);
    expect(countOwnedUpgrades(maxed)).toBe(TRAIL_LEVELS_TOTAL);
    expect(TRAIL_LEVELS_TOTAL + UPGRADES.length).toBe(UPGRADE_CATALOG_SIZE);
  });
});

describe('Relíquias de Luz (Loja das Sementes), Mordomos extras e toques múltiplos', () => {
  it('SEED_UPGRADES: 13 relíquias permanentes, custos caros e crescentes, máximo sem custo', () => {
    expect(SEED_UPGRADES.map((d) => d.id)).toEqual([
      'steward_extra',
      'titan_touch',
      'eternal_root',
      'light_harvest',
      'deep_dream',
      'steward_mastery',
      'echo_eternal',
      'event_dominion',
      'pulse_fountain',
      'contract_star',
      'mission_bloom',
      'wish_luck',
      'wish_compass',
    ]);
    expect(new Set(SEED_UPGRADES.map((d) => d.id)).size).toBe(SEED_UPGRADES.length);
    for (const def of SEED_UPGRADES) {
      expect(def.costs).toHaveLength(def.maxLevel);
      expect(def.costs[0]).toBeGreaterThanOrEqual(100);
      for (let i = 1; i < def.costs.length; i++) {
        expect(def.costs[i]).toBeGreaterThan(def.costs[i - 1] * 2);
      }
      expect(getSeedUpgradeDef(def.id)).toBe(def);
      expect(getSeedUpgradeCost(def, 0)).toBe(def.costs[0]);
      expect(getSeedUpgradeCost(def, def.maxLevel)).toBeNull();
    }
    // maximizar tudo é alvo de muito longo prazo: 206.350 sementes
    const totalMax = SEED_UPGRADES.reduce((sum, def) => sum + def.costs.reduce((a, b) => a + b, 0), 0);
    expect(totalMax).toBe(206_350);
    // níveis são tolerantes a lixo e limitados ao máximo
    expect(getSeedUpgradeLevel(undefined, 'steward_extra')).toBe(0);
    expect(getSeedUpgradeLevel({ steward_extra: 99 }, 'steward_extra')).toBe(5);
    expect(getSeedUpgradeLevel({ steward_extra: -3 }, 'steward_extra')).toBe(0);
    expect(getSeedUpgradeLevel({ steward_extra: Number.NaN }, 'steward_extra')).toBe(0);
    expect(getSeedUpgradeBonus({ titan_touch: 3 }, 'titan_touch')).toBe(1.5);
  });

  it('buySeedUpgrade gasta o saldo, soma nível, preserva o total e nunca reduz o bônus passivo', () => {
    const base = applyAchievements(
      recalcDerived(makeState({ lightSeeds: 200, totalLightSeeds: 500, seedUpgrades: emptySeedUpgrades() })),
    );
    const beforeBonus = getGlobalMultiplier(base);
    const bought = buySeedUpgrade(base, 'steward_extra');
    expect(bought).not.toBe(base);
    expect(bought.seedUpgrades.steward_extra).toBe(1);
    expect(bought.lightSeeds).toBe(50);
    expect(bought.totalLightSeeds).toBe(500);
    expect(getGlobalMultiplier(bought)).toBeCloseTo(beforeBonus, 12);
    expect(getLifetimeSeeds(bought)).toBe(500);
    // o próximo nível custa 450, não 150 de novo
    expect(getSeedUpgradeCost(getSeedUpgradeDef('steward_extra')!, 1)).toBe(450);
    expect(buySeedUpgrade(bought, 'steward_extra')).toBe(bought); // saldo 50 < 450
    const second = buySeedUpgrade({ ...bought, lightSeeds: 450 }, 'steward_extra');
    expect(second.seedUpgrades.steward_extra).toBe(2);
    expect(second.lightSeeds).toBe(0);
    // saldo insuficiente / máximo não compram nem cobram
    const poor = { ...base, lightSeeds: 149 };
    expect(canBuySeedUpgrade(poor, getSeedUpgradeDef('steward_extra')!)).toBe(false);
    expect(buySeedUpgrade(poor, 'steward_extra')).toBe(poor);
    const maxed = { ...base, lightSeeds: 1e9, seedUpgrades: { ...emptySeedUpgrades(), deep_dream: 3 } };
    expect(canBuySeedUpgrade(maxed, getSeedUpgradeDef('deep_dream')!)).toBe(false);
    expect(buySeedUpgrade(maxed, 'deep_dream')).toBe(maxed);
  });

  it('relíquias: Toque do Titã, Raiz Eterna, Colheita de Luz e Sonho Profundo mudam os cálculos certos', () => {
    const gens = { ...INITIAL_STATE.generators, rain: 10 }; // 10 × 0,1 = 1 de produção base/s
    const plain = recalcDerived(makeState({ generators: gens }));
    expect(plain.essencePerSecond).toBeCloseTo(1, 10);
    const clickBase = getClickValue(plain);
    // Toque do Titã: +50% por nível no clique (×2 no nível 2) — manual e automático
    const titan = recalcDerived(
      makeState({ generators: gens, seedUpgrades: { ...emptySeedUpgrades(), titan_touch: 2 } }),
    );
    expect(getClickValue(titan)).toBeCloseTo(clickBase * 2, 8);
    expect(titan.essencePerClick).toBeCloseTo(clickBase * 2, 8);
    expect(getAutoClickGain(titan)).toBeCloseTo(getClickValue(titan), 8);
    // Raiz Eterna: +10% de produção global por nível
    const root3 = makeState({ ...plain, seedUpgrades: { ...emptySeedUpgrades(), eternal_root: 3 } });
    expect(getTotalEssencePerSecond(root3)).toBeCloseTo(plain.essencePerSecond * 1.3, 8);
    expect(getAutoClickGain(recalcDerived(root3))).toBeCloseTo(plain.essencePerSecond * 0.08 * 1.3 + 1, 8);
    // Colheita de Luz: +10% de sementes por Renascer e exigência menor para a 1ª semente
    expect(getPrestigeHarvestMultiplier(undefined)).toBe(1);
    expect(getPrestigeHarvestMultiplier({ light_harvest: 5 })).toBeCloseTo(1.5, 12);
    const baseGain = getPrestigeGain(1e24, 0);
    expect(baseGain).toBe(213);
    expect(getPrestigeGain(1e24, 0, { light_harvest: 5 })).toBe(Math.floor(15 * Math.log10(1e24 / 500) + 1e-9));
    expect(getPrestigeGain(1e24, 0, { light_harvest: 5 })).toBeGreaterThan(baseGain);
    const reqBase = getPrestigeRequirement(6);
    const reqHarvest = getPrestigeRequirement(6, { light_harvest: 5 });
    expect(reqHarvest).toBeLessThan(reqBase);
    expect(reqHarvest).toBe(Math.ceil(500 * 2 ** 6 * Math.pow(10, 1 / 15) - 1e-9));
    // com a Colheita de Luz, o total exigido já rende pelo menos 1 semente
    expect(getPrestigeGain(reqHarvest, 6, { light_harvest: 5 })).toBeGreaterThanOrEqual(1);
    // no 1º Renascer o piso de 5.000 continua valendo (o custo base × 10^(1/15) fica abaixo do piso)
    expect(getPrestigeRequirement(0, { light_harvest: 5 })).toBe(5000);
    // Sonho Profundo: +4h por nível no limite offline (some depois dos multiplicadores)
    expect(getOfflineCapSeconds(INITIAL_STATE.upgrades)).toBe(8 * 3600);
    expect(getOfflineCapSeconds(INITIAL_STATE.upgrades, undefined, { deep_dream: 2 })).toBe(
      8 * 3600 + 8 * 3600,
    );
    const cupUpgrades = { ...INITIAL_STATE.upgrades, cup: true }; // Cálice da Lua ×3 → 24h
    expect(getOfflineCapSeconds(cupUpgrades, undefined, { deep_dream: 3 })).toBe(24 * 3600 + 12 * 3600);
    // textos de efeito da loja
    const def = (id: string) => SEED_UPGRADES.find((d) => d.id === id)!;
    expect(formatSeedUpgradeEffect(def('steward_extra'), 0)).toBe('1 toque por ciclo');
    expect(formatSeedUpgradeEffect(def('steward_extra'), 2)).toBe('3 toques por ciclo');
    expect(formatSeedUpgradeEffect(def('titan_touch'), 2)).toBe('+100% no valor do clique');
    expect(formatSeedUpgradeEffect(def('eternal_root'), 5)).toBe('+50% de produção global');
    expect(formatSeedUpgradeEffect(def('light_harvest'), 3)).toBe('+30% de Sementes de Luz ao Renascer');
    expect(formatSeedUpgradeEffect(def('deep_dream'), 3)).toBe('+12h no limite offline (total 20h)');
    expect(formatSeedUpgradeEffect(def('deep_dream'), 0)).toBe('+0h no limite offline (total 8h)');
    expect(formatSeedUpgradeEffect(def('mission_bloom'), 3)).toBe('+3 Semente(s) por missão diária');
    expect(formatSeedUpgradeEffect(def('wish_luck'), 0)).toBe('Força dos Orbes de Desejo +0%');
    expect(formatSeedUpgradeEffect(def('wish_luck'), 4)).toBe('Força dos Orbes de Desejo +100%');
    expect(formatSeedUpgradeEffect(def('wish_compass'), 0)).toBe('Orbes 0% mais frequentes e +0s na cena');
    expect(formatSeedUpgradeEffect(def('wish_compass'), 4)).toBe('Orbes 32% mais frequentes e +8s na cena');
  });

  it('Renascer preserva as relíquias e o total de sementes; o ganho já usa a Colheita de Luz', () => {
    const seedUpgrades = {
      ...emptySeedUpgrades(),
      steward_extra: 1,
      light_harvest: 2,
      eternal_root: 1,
      deep_dream: 1,
      titan_touch: 1,
    };
    const state = recalcDerived(
      makeState({ totalEssence: 1e24, lightSeeds: 40, totalLightSeeds: 300, seedUpgrades }),
    );
    const expectedGain = getPrestigeGain(1e24, 0, seedUpgrades);
    expect(expectedGain).toBe(Math.floor(12 * Math.log10(1e24 / 500) + 1e-9));
    const after = prestige(state);
    expect(after.prestigeCount).toBe(1);
    expect(after.lightSeeds).toBe(40 + expectedGain);
    expect(after.totalLightSeeds).toBe(300 + expectedGain);
    expect(after.seedUpgrades).toEqual(seedUpgrades);
    expect(after.upgrades).toEqual(INITIAL_STATE.upgrades);
    expect(after.trails).toEqual(INITIAL_STATE.trails);
    // bônus passivo depois do Renascer: cada semente ganha continua contando (não só o saldo)
    const achMult = 1 + 0.01 * countUnlockedAchievements(after.achievements);
    expect(getGlobalMultiplier(after) / achMult).toBeCloseTo(
      (1 + PRESTIGE_SEED_BONUS * after.totalLightSeeds) * 1.1,
      8,
    );
    // devAddSeeds soma no saldo e no total histórico
    const seedsAdded = devAddSeeds(makeState({ lightSeeds: 10, totalLightSeeds: 100 }), 25);
    expect(seedsAdded.lightSeeds).toBe(35);
    expect(seedsAdded.totalLightSeeds).toBe(125);
  });

  it('runAutoClickCycle: um toque por Mordomo (Extras + Infatigável), emendando o Pulso com Harmonia', () => {
    // sem geradores (produção 0): o valor do clique fica estável mesmo liberando conquistas
    const dryBase = makeState({ seedUpgrades: { ...emptySeedUpgrades(), steward_extra: 1 } }); // 2 Mordomos
    const two = runAutoClickCycle(dryBase);
    expect(two.clicks).toBe(2);
    expect(two.state.totalClicks).toBe(2);
    expect(two.gained).toBeCloseTo(2, 8); // 2 toques secos de 1 cada
    expect(two.state.clickCombo).toBe(0); // seco não acumula Pulso
    const one = runAutoClickCycle(makeState());
    expect(one.clicks).toBe(1);
    expect(one.gained).toBeCloseTo(1, 8);

    // Harmonia + 5 Mordomos Extras + Infatigável = 7 toques por ciclo, cada um emendando o Pulso
    const pulsoState = recalcDerived(
      makeState({
        upgrades: { ...INITIAL_STATE.upgrades, steward_harmony: true, steward_overclock: true },
        seedUpgrades: { ...emptySeedUpgrades(), steward_extra: 5 },
      }),
    );
    const stats = getAutoClickStats(pulsoState.upgrades, pulsoState.seedUpgrades);
    expect(stats.toques).toBe(7);
    expect(getClickValue(pulsoState)).toBe(1);
    const cycle = runAutoClickCycle(pulsoState);
    expect(cycle.clicks).toBe(7);
    expect(cycle.state.totalClicks).toBe(7);
    // 1 + 1,2 + 1,4 + 1,6 + 1,8 + 2 + 2 (teto de 5 pilhas: os dois últimos usam ×2)
    const expected = 1 + 1.2 + 1.4 + 1.6 + 1.8 + 2 + 2;
    expect(cycle.gained).toBeCloseTo(expected, 8);
    expect(cycle.state.essence).toBeCloseTo(expected, 8);
    expect(cycle.state.clickCombo).toBe(5); // teto de pilhas respeitado (5)
    expect(cycle.state.clickComboTime).toBeCloseTo(
      getClickComboWindow(pulsoState.upgrades, pulsoState.trails),
      8,
    );

    // Força: Ascendente ×2, Mãos Cósmicas ×2 e Toque do Titã nível 2 (×2): clique 2 × força 4 = 8 por toque
    const strong = recalcDerived(
      makeState({
        upgrades: {
          ...INITIAL_STATE.upgrades,
          steward_harmony: true,
          steward_ascendant: true,
          steward_hands: true,
        },
        seedUpgrades: { ...emptySeedUpgrades(), titan_touch: 2, steward_extra: 2 },
      }),
    );
    const strongStats = getAutoClickStats(strong.upgrades, strong.seedUpgrades);
    expect(strongStats.toques).toBe(3);
    expect(strongStats.power).toBe(4);
    expect(getClickValue(strong)).toBe(2);
    // 3 toques: 8 × (1 + 1,2 + 1,4) = 28,8
    expect(runAutoClickCycle(strong).gained).toBeCloseTo(8 * (1 + 1.2 + 1.4), 8);
  });

  it('conquistas de sementes usam o total histórico: gastar não bloqueia novas conquistas', () => {
    const spent = applyAchievements(makeState({ lightSeeds: 0, totalLightSeeds: 300 }));
    expect(spent.achievements.light_50).toBe(true);
    expect(spent.achievements.light_250).toBe(true);
    expect(spent.achievements.seeds_100).toBe(true);
    expect(spent.achievements.seeds_500).toBe(false);
    // saldo menor que o total nunca reduz o total usado no bônus
    expect(getLifetimeSeeds({ lightSeeds: 10, totalLightSeeds: 300 })).toBe(300);
    expect(getLifetimeSeeds({ lightSeeds: 10 })).toBe(10);
  });
});


describe('Era Infinito (8), relíquias novas e eventos novos', () => {
  it('era 8: geradores, upgrades e trilhas exigem 1e36 (Mundo Infinito) e são liberados juntos', () => {
    expect(getWorldStage(1e36)).toEqual({ name: 'Mundo Infinito', level: 8 });
    for (const id of ['quasar', 'nebula', 'infinity'] as const) {
      const def = GENERATORS.find((g) => g.id === id)!;
      expect(def.minStage).toBe(8);
      expect(isGeneratorUnlocked(1e35, def)).toBe(false);
      expect(isGeneratorUnlocked(1e36, def)).toBe(true);
      const poorYoung = makeState({ essence: 1e45, totalEssence: 1e35 });
      expect(buyGenerator(poorYoung, id)).toEqual(poorYoung); // ainda não desbloqueado
      const bought = buyGenerator(makeState({ essence: 1e45, totalEssence: 1e36 }), id);
      expect(bought.generators[id]).toBe(1);
    }
    const era8 = makeState({ totalEssence: 1e36 });
    const era7 = makeState({ totalEssence: 1e35 });
    for (const id of ['quasar_jet', 'nebula_bloom', 'eternal_bloom', 'infinity_spark'] as const) {
      const def = UPGRADES.find((u) => u.id === id)!;
      expect(getUpgradeUnlockStage(def)).toBe(8);
      expect(isUpgradeUnlocked(era8, def)).toBe(true);
      expect(isUpgradeUnlocked(era7, def)).toBe(false);
    }
    for (const tid of ['gen_quasar', 'gen_nebula', 'gen_infinity'] as const) {
      const trail = TRAILS.find((t) => t.id === tid)!;
      expect(trail.minStage).toBe(8);
      expect(trail.baseCost).toBeGreaterThan(1e36);
    }
    // os 3 geradores novos têm upgrade x2 próprio; Florescer Eterno dobra a produção global (2x)
    expect(
      UPGRADES.filter((u) => u.target === 'generator' && ['quasar', 'nebula', 'infinity'].includes(u.generatorId ?? '')),
    ).toHaveLength(3);
    const base = recalcDerived(makeState({ totalEssence: 1e36, generators: { ...INITIAL_STATE.generators, quasar: 2 } }));
    const bloom = recalcDerived({ ...base, upgrades: { ...INITIAL_STATE.upgrades, eternal_bloom: true } });
    expect(bloom.essencePerSecond).toBeCloseTo(base.essencePerSecond * 2, 6);
  });

  it('relíquias novas: Mestre dos Mordomos, Eco Eterno, Senhor dos Eventos, Fonte de Pulso e Estrela dos Contratos', () => {
    const ups = { ...INITIAL_STATE.upgrades, steward_wind: true };
    const seed = {
      ...emptySeedUpgrades(),
      steward_mastery: 2,
      echo_eternal: 2,
      event_dominion: 2,
      pulse_fountain: 2,
      contract_star: 2,
    };
    // Mestre dos Mordomos: 1500 ÷ 1,5 (Ágil) ÷ 1,4 (2 níveis) = 714ms; trava no mínimo de 250ms
    expect(getAutoClickStats(ups, seed).intervalMs).toBe(Math.round(1500 / 1.5 / 1.4));
    // nível acima do máximo é limitado a 5: 1500 ÷ (1 + 0,2 × 5) = 750ms (sempre ≥ mínimo de 250ms)
    expect(getAutoClickStats(INITIAL_STATE.upgrades, { ...emptySeedUpgrades(), steward_mastery: 20 }).intervalMs).toBe(750);
    expect(getAutoClickStats(INITIAL_STATE.upgrades, { ...emptySeedUpgrades(), steward_mastery: 20 }).intervalMs).toBeGreaterThanOrEqual(AUTO_CLICK_MIN_INTERVAL_MS);
    // Eco Eterno: +25% × 1,2 por era passada (2 níveis)
    expect(getEraEchoMultiplier(0, 5, seed)).toBeCloseTo(1 + 0.25 * 1.2 * 5, 10);
    expect(getEraEchoMultiplier(4, 5, seed)).toBeCloseTo(1 + 0.25 * 1.2, 10);
    // Senhor dos Eventos: força ×1,5 (2 níveis)
    expect(getEventPowerMultiplier(INITIAL_STATE.upgrades, undefined, seed)).toBeCloseTo(1.5, 10);
    // Fonte de Pulso: +4 pilhas máximas (2 níveis × 2) → 9 (ou 14 com Pulso Maior)
    expect(getClickComboMax(INITIAL_STATE.upgrades, undefined, seed)).toBe(9);
    expect(getClickComboMax({ ...INITIAL_STATE.upgrades, pulse_max: true }, undefined, seed)).toBe(14);
    // Estrela dos Contratos: +2 sementes por contrato
    expect(getActiveContract(makeState({ prestigeCount: 1, seedUpgrades: seed })).rewardSeeds).toBe(3);
    expect(getActiveContract(makeState({ prestigeCount: 1 })).rewardSeeds).toBe(1);
    const def = (id: string) => SEED_UPGRADES.find((d) => d.id === id)!;
    expect(formatSeedUpgradeEffect(def('steward_mastery'), 5)).toBe('+100% de velocidade do Toque automático');
    expect(formatSeedUpgradeEffect(def('echo_eternal'), 5)).toBe('Eco da Época +50%');
    expect(formatSeedUpgradeEffect(def('event_dominion'), 4)).toBe('+100% de força dos eventos');
    expect(formatSeedUpgradeEffect(def('pulse_fountain'), 4)).toBe('+8 pilhas máximas de Pulso');
    expect(formatSeedUpgradeEffect(def('contract_star'), 4)).toBe('+4 Semente(s) por Contrato');
    expect(formatSeedUpgradeEffect(def('mission_bloom'), 3)).toBe('+3 Semente(s) por missão diária');
  });

  it('eventos novos: sorteio por era, aurora (buff), cometa (sementes), supernova (jackpot) e eventFlags', () => {
    for (let i = 0; i < 50; i++) {
      expect(['meteor', 'shooting', 'eclipse']).toContain(pickSpaceEventKind((i + 0.5) / 50, 3));
    }
    const kinds45 = Array.from({ length: 100 }, (_, i) => pickSpaceEventKind((i + 0.5) / 100, 4));
    expect(kinds45).toContain('aurora');
    expect(kinds45).toContain('comet');
    expect(kinds45).not.toContain('supernova');
    const kinds6 = Array.from({ length: 100 }, (_, i) => pickSpaceEventKind((i + 0.5) / 100, 6));
    expect(kinds6).toContain('supernova');
    expect(kinds6).toContain('aurora');
    expect(kinds6).toContain('comet');
    expect(kinds6.filter((k) => k === 'supernova')).toHaveLength(10);

    // era 5 (10M): produção 100 chuvas; eps lido do estado recalculado
    const base = recalcDerived(
      makeState({ totalEssence: 1e7, generators: { ...INITIAL_STATE.generators, rain: 100 } }),
    );
    expect(getWorldStage(base.totalEssence).level).toBe(5);
    const eps = base.essencePerSecond;
    // aurora: ×1,5 por 30s, conta em eventsSeen e eventFlags
    const aurora = applySpaceEvent(base, 'aurora');
    expect(aurora.buffKind).toBe('aurora');
    expect(aurora.buffMult).toBeCloseTo(AURORA_BUFF_MULT, 8);
    expect(aurora.buffTime).toBeCloseTo(AURORA_BUFF_SECONDS, 8);
    expect(getActiveBuffLabel('aurora')).toBe('Aurora cósmica');
    expect(aurora.eventFlags.aurora).toBe(1);
    expect(aurora.eventsSeen).toBe(base.eventsSeen + 1);
    // cometa: 2 + era/2 sementes (era 5 → 4), no saldo e no total histórico
    const comet = applySpaceEvent(base, 'comet');
    expect(comet.lightSeeds).toBe(base.lightSeeds + 4);
    expect(comet.totalLightSeeds).toBe(4);
    expect(comet.eventFlags.comet).toBe(1);
    // cometa em era 7 com Senhor dos Eventos nível 4 (força ×2): (2 + 3) × 2 = 10 sementes
    const cometLate = applySpaceEvent(
      recalcDerived(
        makeState({
          totalEssence: 1e24,
          lightSeeds: 5,
          totalLightSeeds: 5,
          seedUpgrades: { ...emptySeedUpgrades(), event_dominion: 4 },
        }),
      ),
      'comet',
    );
    expect(cometLate.lightSeeds).toBe(15);
    expect(cometLate.totalLightSeeds).toBe(15);
    // supernova: +120s de produção (jackpot), sem buff, e conta o tipo
    const supernova = applySpaceEvent(base, 'supernova');
    expect(supernova.essence - base.essence).toBeCloseTo(eps * SUPERNOVA_BONUS_SECONDS, 6);
    expect(supernova.buffKind).toBeNull();
    expect(supernova.eventFlags.supernova).toBe(1);
    // conquistas dos eventos novos
    const unlocked = applyAchievements(comet);
    expect(unlocked.achievements.first_comet).toBe(true);
    expect(unlocked.achievements.first_aurora).toBe(false);
  });
});


describe('v11 — Era 9 (Mundo dos Sonhos) e Milagres do Jardim', () => {
  it('era 9: limiar 1e50, 3 geradores, 4 upgrades e 3 trilhas liberados juntos', () => {
    expect(getWorldStage(1e50)).toEqual({ name: 'Mundo dos Sonhos', level: 9 });
    expect(getWorldStage(9.99e49)).toEqual({ name: 'Mundo Infinito', level: 8 }); // 1e50 - 1 === 1e50 em float
    expect(STAGE_NAMES).toHaveLength(10);
    expect(STAGE_NAMES[9]).toBe('Mundo dos Sonhos');
    expect(STAGE_THRESHOLDS[9]).toBe(1e50);
    for (const id of ['dream', 'starlight', 'heart'] as const) {
      const def = GENERATORS.find((g) => g.id === id)!;
      expect(def.minStage).toBe(9);
      expect(isGeneratorUnlocked(9.99e49, def)).toBe(false);
      expect(isGeneratorUnlocked(1e50, def)).toBe(true);
      const early = makeState({ essence: 1e60, totalEssence: 1e49 });
      expect(buyGenerator(early, id)).toEqual(early);
      const bought = buyGenerator(makeState({ essence: 1e60, totalEssence: 1e50 }), id);
      expect(bought.generators[id]).toBe(1);
    }
    const era9 = makeState({ totalEssence: 1e50 });
    const era8 = makeState({ totalEssence: 1e49 });
    for (const id of ['dream_spinner', 'star_awakening', 'cosmic_dream', 'heartbeat', 'dream_hand', 'steward_dream'] as const) {
      const def = UPGRADES.find((u) => u.id === id)!;
      expect(getUpgradeUnlockStage(def)).toBe(9);
      expect(isUpgradeUnlocked(era9, def)).toBe(true);
      expect(isUpgradeUnlocked(era8, def)).toBe(false);
    }
    for (const tid of ['gen_dream', 'gen_starlight', 'gen_heart'] as const) {
      const trail = TRAILS.find((t) => t.id === tid)!;
      expect(trail.minStage).toBe(9);
      expect(trail.baseCost).toBeGreaterThan(1e50);
      expect(trail.maxLevel).toBe(TRAIL_GENERATOR_MAX_LEVEL);
    }
    // Sonho Cósmico dobra a produção global
    const base = recalcDerived(makeState({ totalEssence: 1e50, generators: { ...INITIAL_STATE.generators, dream: 2 } }));
    const dreamy = recalcDerived({ ...base, upgrades: { ...INITIAL_STATE.upgrades, cosmic_dream: true } });
    expect(dreamy.essencePerSecond).toBeCloseTo(base.essencePerSecond * 2, 6);

    // conquistas: primeiros geradores da era 9, estágio 9 e "Mundo completo" com os 22 geradores
    const all22 = Object.fromEntries(GENERATORS.map((g) => [g.id, 1])) as GameState['generators'];
    const built = applyAchievements(recalcDerived(makeState({ totalEssence: 1e50, generators: all22 })));
    expect(built.achievements.first_dream).toBe(true);
    expect(built.achievements.first_starlight).toBe(true);
    expect(built.achievements.first_heart).toBe(true);
    expect(built.achievements.era_dream).toBe(true);
    expect(built.achievements.all_buildings).toBe(true);
    const missingHeart = applyAchievements(
      recalcDerived(makeState({ totalEssence: 1e50, generators: { ...all22, heart: 0 } })),
    );
    expect(missingHeart.achievements.all_buildings).toBe(false);
    expect(missingHeart.achievements.first_heart).toBe(false);
    // 4 manuais + 9 níveis gerados por gerador novo (5..2500) entraram no catálogo
    expect(ACHIEVEMENT_CATALOG_SIZE).toBe(363 + 4 + 27);
  });

  it('Milagres do Jardim: 22 upgrades novos espalhados das eras 1 a 9, cada um na sua era', () => {
    const expected: Record<string, number> = {
      mist: 1, warm_rain: 1,
      seed_song: 2, sap: 2, grove: 2,
      forest_touch: 3, bloom: 3, golden_flock: 3,
      village_bells: 4, masons: 4, choir: 4,
      star_map: 5, youth_spring: 5,
      twin_portal: 6, sky_harvest: 6, star_fleet: 6,
      sky_calendar: 7, cosmic_hand: 7,
      steward_eternal: 8, comet_rain: 8,
      dream_hand: 9, steward_dream: 9,
    };
    expect(Object.keys(expected)).toHaveLength(22);
    for (const [id, era] of Object.entries(expected)) {
      const def = UPGRADES.find((u) => u.id === id);
      expect(def, id).toBeTruthy();
      expect(getUpgradeUnlockStage(def!)).toBe(era);
      expect(isUpgradeUnlocked(makeState({ totalEssence: STAGE_THRESHOLDS[era] }), def!)).toBe(true);
      if (era > 0) {
        expect(isUpgradeUnlocked(makeState({ totalEssence: STAGE_THRESHOLDS[era] * 0.999 }), def!)).toBe(false);
      }
    }
    // efeitos: utilitários das eras 1–3 (offline, Pulso), segundo ×2 de gerador, cliques ×2, eventos, Toque automático ×2
    // Névoa Noturna: limite offline ×1,5 (8h → 12h); com o Cálice da Lua (×3) vira 36h
    expect(getOfflineCapSeconds({ ...INITIAL_STATE.upgrades, mist: true })).toBe(12 * 3600);
    expect(getOfflineCapSeconds({ ...INITIAL_STATE.upgrades, mist: true, cup: true })).toBe(36 * 3600);
    // Seiva Doce: 5 → 6 pilhas de Pulso (×2,2 no clique); com Pulso Maior (10) vira 12
    expect(getClickComboMax({ ...INITIAL_STATE.upgrades, sap: true })).toBe(6);
    expect(getClickComboMax({ ...INITIAL_STATE.upgrades, sap: true, pulse_max: true })).toBe(12);
    // Florescer Pleno: janela do Pulso ×1,5 (1,3s → 1,95s)
    expect(getClickComboWindow({ ...INITIAL_STATE.upgrades, bloom: true })).toBeCloseTo(1.3 * 1.5, 8);
    const rain1 = recalcDerived(makeState({ generators: { ...INITIAL_STATE.generators, rain: 1 } }));
    const withWarm = recalcDerived({ ...rain1, upgrades: { ...rain1.upgrades, warm_rain: true } });
    expect(withWarm.essencePerSecond / rain1.essencePerSecond).toBeCloseTo(2, 8);
    const clickState = makeState({ essencePerSecond: 100 });
    for (const id of ['forest_touch', 'cosmic_hand', 'dream_hand'] as const) {
      const upgraded = { ...clickState, upgrades: { ...INITIAL_STATE.upgrades, [id]: true } };
      expect(getClickValue(upgraded) / getClickValue(clickState)).toBeCloseTo(2, 8);
    }
    expect(getEventPowerMultiplier({ ...INITIAL_STATE.upgrades, sky_harvest: true })).toBeCloseTo(1.25, 8);
    expect(getEventPowerMultiplier({ ...INITIAL_STATE.upgrades, comet_rain: true })).toBeCloseTo(1.25, 8);
    expect(getEventPowerMultiplier({ ...INITIAL_STATE.upgrades, sky_harvest: true, comet_rain: true })).toBeCloseTo(1.5625, 8);
    expect(getEventDurationMultiplier({ ...INITIAL_STATE.upgrades, sky_calendar: true })).toBeCloseTo(1.5, 8);
    expect(getAutoClickStats({ ...INITIAL_STATE.upgrades, steward_eternal: true }).power).toBe(2);
    expect(getAutoClickStats({ ...INITIAL_STATE.upgrades, steward_dream: true }).power).toBe(2);
    expect(getAutoClickStats({ ...INITIAL_STATE.upgrades, steward_eternal: true, steward_dream: true }).power).toBe(4);
  });
});
