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
  | 'portal'
  | 'rocket'
  | 'station'
  | 'beacon'
  | 'forge'
  | 'dyson'
  | 'singularity';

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
  | 'sky_eyes'
  | 'heart'
  | 'pulse_max'
  | 'lens'
  | 'waters'
  | 'comet'
  | 'pulse_flow'
  | 'sky_echo'
  | 'cosmos'
  | 'fuel'
  | 'alignment'
  | 'constellation'
  | 'greenhouse'
  | 'prism'
  | 'bellows'
  | 'swarm'
  | 'awakening'
  | 'horizon'
  // formas das eras (transformam construções/animais antigos)
  | 'tree_radiant'
  | 'bird_spirits'
  | 'village_tents'
  | 'workshop_arcane'
  | 'temple_sanctuary'
  | 'tree_circuit'
  | 'bird_drones'
  | 'village_towers'
  | 'workshop_reactor'
  | 'temple_starlight'
  | 'village_spires'
  // upgrades do Toque automático do Mordomo Estelar (era 7)
  | 'steward_wind'
  | 'steward_hands'
  | 'steward_harmony';

export type UpgradeTarget =
  | 'click'
  | 'generator'
  | 'global'
  | 'combo'
  | 'offlineCap'
  | 'comboCap'
  | 'eventDuration'
  | 'eventPower'
  // Toque automático do Mordomo: velocidade (intervalo ÷), força (ganho ×) e flag de Pulso
  | 'autoClickRate'
  | 'autoClickPower'
  | 'autoClickPulso';

export type UpgradeDef = {
  id: UpgradeId;
  name: string;
  description: string;
  cost: number;
  target: UpgradeTarget;
  generatorId?: GeneratorId;
  /** multiplicador do efeito: produção/clique, janela do Pulso, limite offline... */
  multiplier: number;
  /** era mínima para o upgrade aparecer (padrão 0; upgrades de gerador herdam o minStage do gerador) */
  minStage?: number;
};

export type TrailTarget =
  | 'generator'
  | 'global'
  | 'click'
  | 'comboWindow'
  | 'comboMax'
  | 'eventPower'
  | 'eventDuration'
  | 'offlineCap';

export type TrailId = `gen_${GeneratorId}` | 'global' | 'click' | 'comboWindow' | 'comboMax' | 'eventPower' | 'eventDuration' | 'offlineCap';

/** Trilha de aprimoramento: upgrade repetível com vários níveis (o catálogo grande do jogo). */
export type TrailDef = {
  id: TrailId;
  name: string;
  description: string;
  target: TrailTarget;
  generatorId?: GeneratorId;
  /** custo do 1º nível */
  baseCost: number;
  /** custo do nível seguinte = anterior × costMultiplier */
  costMultiplier: number;
  /** efeito por nível (multiplicador, ou pilhas extras em comboMax) */
  multiplier: number;
  maxLevel: number;
  minStage: number;
};

export type AchievementGroupId =
  | 'era'
  | 'clicks'
  | 'lifetime'
  | 'seeds'
  | 'prestige'
  | 'events'
  | 'upgrades'
  | 'builder'
  | 'time'
  | `gen_${GeneratorId}`;

export type AchievementId = string;

export type AchievementDef = {
  id: AchievementId;
  name: string;
  description: string;
  group: AchievementGroupId;
  check: (state: GameState) => boolean;
};

export type ContractMetric = 'essence' | 'clicks' | 'events' | 'builders' | 'upgrades';

export type ContractView = {
  /** índice do contrato (0 = primeiro depois do 1º Renascer) */
  index: number;
  metric: ContractMetric;
  title: string;
  detail: string;
  current: number;
  target: number;
  progress: number;
  ready: boolean;
  rewardSeeds: number;
  rewardSeconds: number;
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
  /** níveis comprados de cada trilha de aprimoramento (zera no prestígio, como os geradores) */
  trails: Record<TrailId, number>;
  achievements: Record<AchievementId, boolean>;
  /** contratos cósmicos concluídos (progresso vitalício; desbloqueiam após o 1º Renascer) */
  contractsDone: number;
};

export type FloatingText = {
  id: number;
  value: number;
  x: number;
  y: number;
};
