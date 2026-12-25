import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  applyAchievements,
  applySpaceEvent,
  buyGenerator,
  buyUpgrade,
  canBuyUpgrade,
  canPrestige,
  CLICK_COMBO_MAX,
  CLICK_COMBO_WINDOW,
  CLICK_EPS_SHARE,
  devAddEssence,
  devAddGenerators,
  devJumpStage,
  devSimulate,
  devUnlockUpgrades,
  ECLIPSE_BUFF_MULT,
  ECLIPSE_BUFF_SECONDS,
  formatDuration,
  formatFullNumber,
  countUnlockedAchievements,
  formatNumber,
  formatRate,
  generateEssence,
  GENERATORS,
  getActiveBuffLabel,
  getClickComboMultiplier,
  getClickComboWindow,
  getClickGain,
  getClickValue,
  getEventBuffMultiplier,
  getGeneratorBulkCost,
  getGeneratorCost,
  getGlobalMultiplier,
  getMaxAffordable,
  getMilestoneMultiplier,
  getNextMilestone,
  getNextSpaceEventDelay,
  getOfflineCapSeconds,
  getPrestigeCostMultiplier,
  getPrestigeGain,
  getPrestigeRequirement,
  getProductionBreakdown,
  getUpgradeUnlockStage,
  isUpgradeUnlocked,
  OFFLINE_CAP_BASE_SECONDS,
  pickSpaceEventKind,
  PRESTIGE_COST_GROWTH,
  PRESTIGE_SEED_BONUS,
  SPACE_EVENT_FIRST_DELAY_MS,
  SPACE_EVENT_GAP_MAX_MS,
  SPACE_EVENT_GAP_MIN_MS,
  getTotalEssencePerSecond,
  getWorldStage,
  INITIAL_STATE,
  METEOR_BUFF_MULT,
  METEOR_BUFF_SECONDS,
  prestige,
  recalcDerived,
  SHOOTING_STAR_BONUS_SECONDS,
  tick,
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
    // único upgrade de clique continua sendo o Toque de Vida (x2)
    expect(getClickValue(all)).toBeCloseTo(2 * (1 + CLICK_EPS_SHARE * all.essencePerSecond), 6);
    // chuva: Nuvem Carregada x2 · globais: Canção x2, Sinfonia x1,5, Coração x1,5, Cosmos x1,5 (x6,75) · bônus das conquistas
    expect(all.essencePerSecond).toBeCloseTo(
      0.1 * 2 * 2 * 6.75 * getGlobalMultiplier(all),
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

  it('estágios do mundo por total de essência (6 eras)', () => {
    expect(getWorldStage(0).level).toBe(0);
    expect(getWorldStage(30)).toEqual({ name: 'Esfriando', level: 1 });
    expect(getWorldStage(200)).toEqual({ name: 'Brotando', level: 2 });
    expect(getWorldStage(1000)).toEqual({ name: 'Florescendo', level: 3 });
    expect(getWorldStage(5000)).toEqual({ name: 'Mundo Vivo', level: 4 });
    expect(getWorldStage(25_000)).toEqual({ name: 'Mundo Vivo', level: 4 });
    expect(getWorldStage(9_999_999)).toEqual({ name: 'Mundo Vivo', level: 4 });
    expect(getWorldStage(10_000_000)).toEqual({ name: 'Mundo Radiante', level: 5 });
    expect(getWorldStage(25_000_000_000)).toEqual({ name: 'Mundo Radiante', level: 5 });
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

    const all = devUnlockUpgrades(base); // nuvem x2, marco x2, globais x6,75 e bônus de conquistas
    expect(all.essencePerSecond).toBeCloseTo(
      0.1 * 25 * 2 * 2 * 6.75 * getGlobalMultiplier(all),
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
    expect(next.generators).toEqual({
      rain: 10,
      seed: 10,
      tree: 10,
      bird: 10,
      village: 10,
      workshop: 10,
      temple: 10,
      observatory: 10,
      fountain: 10,
      portal: 10,
    });
    expect(next.essencePerSecond).toBeGreaterThan(0);
  });

  it('devJumpStage posiciona no estágio pedido', () => {
    for (let level = 0; level <= 5; level++) {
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

  it('UPGRADES tem 17 definições únicas, ordenadas por custo e cobrindo todos os geradores + utilidades', () => {
    expect(UPGRADES).toHaveLength(17);
    expect(new Set(UPGRADES.map((u) => u.id)).size).toBe(UPGRADES.length);
    const costs = UPGRADES.map((u) => u.cost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));

    const generatorUpgrades = UPGRADES.filter((u) => u.target === 'generator');
    expect(new Set(generatorUpgrades.map((u) => u.generatorId))).toEqual(
      new Set(GENERATORS.map((g) => g.id)),
    );
    expect(UPGRADES.some((u) => u.target === 'click')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'global')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'combo')).toBe(true);
    expect(UPGRADES.some((u) => u.target === 'offlineCap')).toBe(true);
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
    expect(ACHIEVEMENTS).toHaveLength(32);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(32);
    expect(Object.keys(INITIAL_STATE.achievements)).toHaveLength(32);

    const oneM = applyAchievements(makeState({ lifetimeEssence: 1_000_000 }));
    expect(oneM.achievements.essence_1m).toBe(true);
    expect(oneM.achievements.essence_100m).toBe(false);
    expect(oneM.achievements.essence_10b).toBe(false);

    const hundredM = applyAchievements(makeState({ lifetimeEssence: 100_000_000 }));
    expect(hundredM.achievements.essence_100m).toBe(true);
    expect(hundredM.achievements.essence_10b).toBe(false);

    const tenB = applyAchievements(makeState({ lifetimeEssence: 10_000_000_000 }));
    expect(tenB.achievements.essence_10b).toBe(true);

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
  it('ganho = floor(sqrt(total / (500 × 2^renascimentos))) a partir de 5.000; o custo dobra a cada Renascer', () => {
    expect(getPrestigeGain(0)).toBe(0);
    expect(getPrestigeGain(1999)).toBe(0);
    expect(getPrestigeGain(4999)).toBe(0);
    expect(getPrestigeGain(5000)).toBe(3); // 1º Renascer: sqrt(10) = 3.16
    expect(getPrestigeGain(20_000)).toBe(6); // sqrt(40) = 6.32
    expect(getPrestigeGain(18_000)).toBe(6); // sqrt(36) = 6
    expect(getPrestigeGain(1_800_000)).toBe(60); // sqrt(3600) = 60

    // o custo das sementes dobra a cada Renascer: o mesmo total rende cada vez menos
    expect(getPrestigeGain(5000, 1)).toBe(2); // sqrt(5)
    expect(getPrestigeGain(5000, 2)).toBe(1); // sqrt(2.5)
    expect(getPrestigeGain(5000, 3)).toBe(1); // sqrt(1.25)
    expect(getPrestigeGain(5000, 4)).toBe(0); // custo 8.000 > total
    expect(getPrestigeGain(8000, 4)).toBe(1); // sqrt(1)
    expect(getPrestigeGain(20_000, 1)).toBe(4); // sqrt(20)
    expect(getPrestigeGain(20_000, 2)).toBe(3); // sqrt(10)
    expect(getPrestigeGain(20_000, 3)).toBe(2); // sqrt(5)
    expect(getPrestigeGain(100_000_000, 0)).toBe(447);
    expect(getPrestigeGain(100_000_000, 1)).toBe(316);

    expect(PRESTIGE_SEED_BONUS).toBe(0.02);
    expect(PRESTIGE_COST_GROWTH).toBe(2);
    expect(getPrestigeCostMultiplier(0)).toBe(1);
    expect(getPrestigeCostMultiplier(3)).toBe(8);
    expect(getPrestigeCostMultiplier(-5)).toBe(1);
    expect(getPrestigeRequirement(0)).toBe(5000);
    expect(getPrestigeRequirement(3)).toBe(5000); // custo 4.000, vale o mínimo de 5.000
    expect(getPrestigeRequirement(4)).toBe(8000);
    expect(getPrestigeRequirement(6)).toBe(32_000);
  });

  it('não pode renascer sem essência suficiente (mínimo 5.000)', () => {
    for (const total of [0, 1999, 2000, 4999]) {
      const state = makeState({ totalEssence: total });
      expect(canPrestige(state)).toBe(false);
      expect(prestige(state)).toBe(state);
    }
    // depois de vários Renasceres o mínimo efetivo sobe (custo dobra a cada ciclo)
    expect(canPrestige(makeState({ totalEssence: 5000, prestigeCount: 4 }))).toBe(false);
    expect(canPrestige(makeState({ totalEssence: 8000, prestigeCount: 4 }))).toBe(true);
  });

  it('renascer zera a run, mantém conquistas e dá sementes', () => {
    const before = recalcDerived(
      makeState({
        essence: 12_345,
        totalEssence: 18_000,
        lifetimeEssence: 50_000,
        generators: {
          rain: 30,
          seed: 5,
          tree: 2,
          bird: 1,
          village: 2,
          workshop: 1,
          temple: 1,
          observatory: 0,
          fountain: 0,
          portal: 0,
        },
        upgrades: { ...INITIAL_STATE.upgrades, touch: true, cloud: true },
        achievements: { ...INITIAL_STATE.achievements, first_touch: true, first_rain: true, milestone: true },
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
    const gain = getPrestigeGain(18_000); // 6
    expect(gain).toBe(6);
    expect(after.essence).toBe(0);
    expect(after.totalEssence).toBe(0);
    expect(after.generators).toEqual({
      rain: 0,
      seed: 0,
      tree: 0,
      bird: 0,
      village: 0,
      workshop: 0,
      temple: 0,
      observatory: 0,
      fountain: 0,
      portal: 0,
    });
    expect(after.upgrades).toEqual(INITIAL_STATE.upgrades);
    expect(after.lightSeeds).toBe(7);
    expect(after.prestigeCount).toBe(1);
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
    // +14% (7 sementes × 2%) * bônus das conquistas
    expect(getGlobalMultiplier(after)).toBeCloseTo(
      (1 + PRESTIGE_SEED_BONUS * 7) * (1 + 0.01 * countUnlockedAchievements(after.achievements)),
      6,
    );
    // já no 2º ciclo o próximo Renascer custa o dobro
    expect(getPrestigeGain(18_000, after.prestigeCount)).toBe(4);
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

  it('a lista de geradores tem 10 tipos e inclui as construções do Mundo Radiante', () => {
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
    ]);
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
    const counts = { meteor: 0, shooting: 0, eclipse: 0 };
    for (let i = 0; i < 1000; i++) counts[pickSpaceEventKind((i + 0.5) / 1000)]++;
    expect(counts).toEqual({ meteor: 450, shooting: 350, eclipse: 200 });
  });
});
