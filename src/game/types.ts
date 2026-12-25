export type GeneratorId = 'rain' | 'seed' | 'tree' | 'bird';

export type GeneratorDef = {
  id: GeneratorId;
  name: string;
  description: string;
  baseCost: number;
  costMultiplier: number;
  baseProduction: number; // essência por segundo por unidade
};

export type UpgradeId = 'touch' | 'cloud' | 'fertilizer' | 'song';

export type UpgradeDef = {
  id: UpgradeId;
  name: string;
  description: string;
  cost: number;
  target: 'click' | 'generator' | 'global';
  generatorId?: GeneratorId;
  multiplier: number;
};

export type GameState = {
  essence: number;
  totalEssence: number;
  essencePerClick: number;
  essencePerSecond: number;
  hasClicked: boolean;
  generators: Record<GeneratorId, number>;
  upgrades: Record<UpgradeId, boolean>;
};

export type FloatingText = {
  id: number;
  value: number;
  x: number;
  y: number;
};
