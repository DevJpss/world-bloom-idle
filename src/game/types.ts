export type GeneratorId = 'rain' | 'seed' | 'tree' | 'bird' | 'village';

export type GeneratorDef = {
  id: GeneratorId;
  name: string;
  description: string;
  baseCost: number;
  costMultiplier: number;
  baseProduction: number; // essência por segundo por unidade
  /** estágio mínimo do mundo para desbloquear (0 = disponível desde o início) */
  minStage: number;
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

export type AchievementId =
  | 'first_touch'
  | 'clicker_50'
  | 'first_rain'
  | 'garden'
  | 'tree_friend'
  | 'first_upgrade'
  | 'all_upgrades'
  | 'essence_1k'
  | 'essence_10k'
  | 'essence_100k'
  | 'stage_bloom'
  | 'living_world'
  | 'first_hut'
  | 'village'
  | 'milestone'
  | 'birdsong'
  | 'prestige_first'
  | 'prestige_3';

export type AchievementDef = {
  id: AchievementId;
  name: string;
  description: string;
  check: (state: GameState) => boolean;
};

export type GameState = {
  essence: number;
  /** essência gerada nesta "vida" do mundo (zera no prestígio; define o estágio) */
  totalEssence: number;
  /** essência gerada em todas as vidas (nunca zera) */
  lifetimeEssence: number;
  essencePerClick: number;
  essencePerSecond: number;
  hasClicked: boolean;
  totalClicks: number;
  /** moeda de prestígio: cada uma dá +5% de produção permanente */
  lightSeeds: number;
  prestigeCount: number;
  /** pilha do Pulso (cliques rápidos); campo transitório, não vai para o save */
  clickCombo: number;
  /** segundos restantes até o Pulso zerar; campo transitório, não vai para o save */
  clickComboTime: number;
  generators: Record<GeneratorId, number>;
  upgrades: Record<UpgradeId, boolean>;
  achievements: Record<AchievementId, boolean>;
};

export type FloatingText = {
  id: number;
  value: number;
  x: number;
  y: number;
};
