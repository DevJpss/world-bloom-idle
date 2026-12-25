import { describe, expect, it } from 'vitest';
import {
  buyGenerator,
  devAddEssence,
  devAddGenerators,
  devJumpStage,
  devSimulate,
  devUnlockUpgrades,
  formatDuration,
  formatNumber,
  formatRate,
  generateEssence,
  GENERATORS,
  getGeneratorBulkCost,
  getGeneratorCost,
  getMaxAffordable,
  getMilestoneMultiplier,
  getNextMilestone,
  getTotalEssencePerSecond,
  getWorldStage,
  INITIAL_STATE,
  recalcDerived,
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
    expect(next.essencePerSecond).toBeCloseTo(0.1, 6);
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
    expect(all.essencePerClick).toBe(2);
    expect(all.essencePerSecond).toBeCloseTo(0.8, 6); // 0.1 * 2 * (nuvem 2) * (canção 2)
    expect(Object.values(all.upgrades).every(Boolean)).toBe(true);
  });

  it('estágios do mundo por total de essência', () => {
    expect(getWorldStage(0).level).toBe(0);
    expect(getWorldStage(30)).toEqual({ name: 'Esfriando', level: 1 });
    expect(getWorldStage(200)).toEqual({ name: 'Brotando', level: 2 });
    expect(getWorldStage(1000)).toEqual({ name: 'Florescendo', level: 3 });
    expect(getWorldStage(5000)).toEqual({ name: 'Mundo Vivo', level: 4 });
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

    const all = devUnlockUpgrades(base); // nuvem x2 e canção x2 também
    expect(all.essencePerSecond).toBeCloseTo(0.1 * 25 * 2 * 2 * 2, 6);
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
    expect(next.generators).toEqual({ rain: 10, seed: 10, tree: 10, bird: 10 });
    expect(next.essencePerSecond).toBeGreaterThan(0);
  });

  it('devJumpStage posiciona no estágio pedido', () => {
    for (let level = 0; level <= 4; level++) {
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

  it('UPGRADES continua com 4 definições', () => {
    expect(UPGRADES).toHaveLength(4);
  });
});
