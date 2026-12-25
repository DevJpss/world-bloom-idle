import type { GameState, GeneratorDef, GeneratorId, UpgradeDef, UpgradeId } from './types';

export const GENERATORS: GeneratorDef[] = [
  {
    id: 'rain',
    name: 'Gota de Chuva',
    description: 'Uma chuva suave que desperta a terra.',
    baseCost: 10,
    costMultiplier: 1.15,
    baseProduction: 0.1,
  },
  {
    id: 'seed',
    name: 'Semente Mágica',
    description: 'Brotam sozinhas e espalham vida.',
    baseCost: 50,
    costMultiplier: 1.15,
    baseProduction: 0.5,
  },
  {
    id: 'tree',
    name: 'Árvore Anciã',
    description: 'Raízes profundas geram essência constante.',
    baseCost: 250,
    costMultiplier: 1.15,
    baseProduction: 2,
  },
  {
    id: 'bird',
    name: 'Ninho de Pássaros',
    description: 'Vida em movimento espalha energia pelo mundo.',
    baseCost: 1200,
    costMultiplier: 1.15,
    baseProduction: 8,
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'touch',
    name: 'Toque de Vida',
    description: 'Seu clique gera o dobro de essência.',
    cost: 100,
    target: 'click',
    multiplier: 2,
  },
  {
    id: 'cloud',
    name: 'Nuvem Carregada',
    description: 'Gotas de Chuva produzem o dobro.',
    cost: 250,
    target: 'generator',
    generatorId: 'rain',
    multiplier: 2,
  },
  {
    id: 'fertilizer',
    name: 'Adubo Encantado',
    description: 'Sementes Mágicas produzem o dobro.',
    cost: 750,
    target: 'generator',
    generatorId: 'seed',
    multiplier: 2,
  },
  {
    id: 'song',
    name: 'Canção do Mundo',
    description: 'Toda produção automática dobra.',
    cost: 2000,
    target: 'global',
    multiplier: 2,
  },
];

export const INITIAL_STATE: GameState = {
  essence: 0,
  totalEssence: 0,
  essencePerClick: 1,
  essencePerSecond: 0,
  hasClicked: false,
  generators: {
    rain: 0,
    seed: 0,
    tree: 0,
    bird: 0,
  },
  upgrades: {
    touch: false,
    cloud: false,
    fertilizer: false,
    song: false,
  },
};

export function getGeneratorCost(def: GeneratorDef, owned: number): number {
  return Math.ceil(def.baseCost * Math.pow(def.costMultiplier, owned));
}

export function getClickValue(state: Pick<GameState, 'upgrades'>): number {
  let value = 1;
  if (state.upgrades.touch) value *= 2;
  return value;
}

export function getGeneratorMultiplier(
  state: Pick<GameState, 'upgrades'>,
  generatorId: GeneratorId,
  owned = 0,
): number {
  let mult = 1;
  if (state.upgrades.song) mult *= 2;
  if (generatorId === 'rain' && state.upgrades.cloud) mult *= 2;
  if (generatorId === 'seed' && state.upgrades.fertilizer) mult *= 2;
  mult *= getMilestoneMultiplier(owned);
  return mult;
}

// ---- Marcos de geradores (a cada 25/50/100/200... unidades: x2) ----

export const MILESTONE_BASE = 25;
export const MILESTONE_MAX_LEVELS = 10;

export function getMilestoneMultiplier(owned: number): number {
  let mult = 1;
  let threshold = MILESTONE_BASE;
  for (let i = 0; i < MILESTONE_MAX_LEVELS && owned >= threshold; i++) {
    mult *= 2;
    threshold *= 2;
  }
  return mult;
}

export function getNextMilestone(owned: number): { threshold: number; multiplier: number } | null {
  let threshold = MILESTONE_BASE;
  let mult = 1;
  for (let i = 0; i < MILESTONE_MAX_LEVELS; i++) {
    if (owned < threshold) return { threshold, multiplier: mult * 2 };
    threshold *= 2;
    mult *= 2;
  }
  return null;
}

export function getTotalEssencePerSecond(state: Pick<GameState, 'generators' | 'upgrades'>): number {
  let total = 0;
  for (const def of GENERATORS) {
    const owned = state.generators[def.id] ?? 0;
    total += def.baseProduction * owned * getGeneratorMultiplier(state, def.id, owned);
  }
  return total;
}

export function recalcDerived(state: GameState): GameState {
  return {
    ...state,
    essencePerClick: getClickValue(state),
    essencePerSecond: getTotalEssencePerSecond(state),
  };
}

export function canBuyGenerator(state: GameState, def: GeneratorDef): boolean {
  const owned = state.generators[def.id] ?? 0;
  return state.essence >= getGeneratorCost(def, owned);
}

export type BuyAmount = 1 | 10 | 'max';

export function getGeneratorBulkCost(def: GeneratorDef, owned: number, amount: number): number {
  let total = 0;
  for (let i = 0; i < amount; i++) total += getGeneratorCost(def, owned + i);
  return total;
}

export function getMaxAffordable(
  def: GeneratorDef,
  owned: number,
  essence: number,
): { count: number; cost: number } {
  let count = 0;
  let cost = 0;
  while (count < 1000) {
    const next = getGeneratorCost(def, owned + count);
    if (cost + next > essence) break;
    cost += next;
    count++;
  }
  return { count, cost };
}

export function buyGenerator(state: GameState, id: GeneratorId, mode: BuyAmount = 1): GameState {
  const def = GENERATORS.find((g) => g.id === id);
  if (!def) return state;
  const owned = state.generators[id] ?? 0;

  let count: number;
  let cost: number;
  if (mode === 'max') {
    const result = getMaxAffordable(def, owned, state.essence);
    count = result.count;
    cost = result.cost;
  } else {
    count = mode;
    cost = getGeneratorBulkCost(def, owned, count);
  }

  if (count <= 0 || state.essence < cost) return state;

  const next: GameState = {
    ...state,
    essence: state.essence - cost,
    generators: {
      ...state.generators,
      [id]: owned + count,
    },
  };
  return recalcDerived(next);
}

export function canBuyUpgrade(state: GameState, def: UpgradeDef): boolean {
  return !state.upgrades[def.id] && state.essence >= def.cost;
}

export function buyUpgrade(state: GameState, id: UpgradeId): GameState {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def || state.upgrades[id] || state.essence < def.cost) return state;
  const next: GameState = {
    ...state,
    essence: state.essence - def.cost,
    upgrades: { ...state.upgrades, [id]: true },
  };
  return recalcDerived(next);
}

export function generateEssence(state: GameState): GameState {
  const amount = state.essencePerClick;
  return {
    ...state,
    essence: state.essence + amount,
    totalEssence: state.totalEssence + amount,
    hasClicked: true,
  };
}

export function tick(state: GameState, deltaSeconds: number): GameState {
  if (state.essencePerSecond <= 0 || deltaSeconds <= 0) return state;
  const amount = state.essencePerSecond * deltaSeconds;
  return {
    ...state,
    essence: state.essence + amount,
    totalEssence: state.totalEssence + amount,
  };
}

export const STAGE_THRESHOLDS = [0, 30, 200, 1000, 5000] as const;

export function getWorldStage(totalEssence: number): { name: string; level: number } {
  if (totalEssence >= 5000) return { name: 'Mundo Vivo', level: 4 };
  if (totalEssence >= 1000) return { name: 'Florescendo', level: 3 };
  if (totalEssence >= 200) return { name: 'Brotando', level: 2 };
  if (totalEssence >= 30) return { name: 'Esfriando', level: 1 };
  return { name: 'Em formação', level: 0 };
}

// ---- Ferramentas de desenvolvimento (painel de teste no jogo) ----

export function devAddEssence(state: GameState, amount: number): GameState {
  return { ...state, essence: state.essence + amount };
}

export function devAddGenerators(state: GameState, count: number): GameState {
  const generators = { ...state.generators };
  for (const def of GENERATORS) {
    generators[def.id] = Math.max(0, (generators[def.id] ?? 0) + count);
  }
  return recalcDerived({ ...state, generators });
}

export function devUnlockUpgrades(state: GameState): GameState {
  const upgrades = { ...state.upgrades };
  for (const def of UPGRADES) upgrades[def.id] = true;
  return recalcDerived({ ...state, upgrades });
}

export function devJumpStage(state: GameState, level: number): GameState {
  const clamped = Math.max(0, Math.min(STAGE_THRESHOLDS.length - 1, level));
  return { ...state, totalEssence: STAGE_THRESHOLDS[clamped] };
}

export function devSimulate(state: GameState, seconds: number): GameState {
  const gain = state.essencePerSecond * seconds;
  return {
    ...state,
    essence: state.essence + gain,
    totalEssence: state.totalEssence + gain,
  };
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  if (value < 0) return `-${formatNumber(-value)}`;
  if (value < 1000) {
    // mantém 1 casa decimal para o número crescer de forma suave (ex.: 10.4 → 10.5 → 11.2)
    const floored = Math.floor(value * 10) / 10;
    return floored.toFixed(1).replace(/\.0$/, '');
  }
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let unitIndex = -1;
  let scaled = value;
  while (scaled >= 1000 && unitIndex < units.length - 1) {
    scaled /= 1000;
    unitIndex++;
  }
  const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  return `${scaled.toFixed(digits)}${units[unitIndex]}`;
}

export function formatRate(value: number): string {
  if (value < 1000) {
    return value.toFixed(1).replace(/\.0$/, '');
  }
  return formatNumber(value);
}

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}
