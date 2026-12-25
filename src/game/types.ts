export type GeneratorId =
  | 'rain'
  | 'seed'
  | 'tree'
  | 'bird'
  | 'village'
  | 'workshop'
  | 'temple'
  | 'observatory'
  | 'fountain'
  | 'portal';

export type SpaceEventKind = 'meteor' | 'shooting' | 'eclipse';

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

export type UpgradeId =
  | 'touch'
  | 'cloud'
  | 'fertilizer'
  | 'song'
  | 'roots'
  | 'pulse'
  | 'melody'
  | 'symphony'
  | 'hearth'
  | 'cup'
  | 'tools'
  | 'faith'
  | 'heart'
  | 'lens'
  | 'waters'
  | 'cosmos'
  | 'alignment';

export type UpgradeTarget = 'click' | 'generator' | 'global' | 'combo' | 'offlineCap';

export type UpgradeDef = {
  id: UpgradeId;
  name: string;
  description: string;
  cost: number;
  target: UpgradeTarget;
  generatorId?: GeneratorId;
  /** multiplicador do efeito: produção/clique, janela do Pulso ou limite offline */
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
  | 'first_workshop'
  | 'first_temple'
  | 'milestone'
  | 'birdsong'
  | 'prestige_first'
  | 'prestige_3'
  | 'essence_1m'
  | 'essence_100m'
  | 'essence_10b'
  | 'light_50'
  | 'light_250'
  | 'prestige_5'
  | 'prestige_10'
  | 'radiant_world'
  | 'first_observatory'
  | 'first_fountain'
  | 'first_portal'
  | 'stargazer';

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
  /** segundos de jogo ativos (acumula em tick; não zera no prestígio) */
  playTimeSeconds: number;
  /** segundos desta run (zera no prestígio) */
  runTimeSeconds: number;
  /** total de eventos espaciais presenciados (estatística vitalícia) */
  eventsSeen: number;
  /** buff mecânico de evento cósmico ativo (transitório, não vai para o save) */
  buffKind: SpaceEventKind | null;
  buffMult: number;
  buffTime: number;
  /** moeda de prestígio: cada uma dá +2% de produção permanente; o custo das sementes dobra a cada Renascer */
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
