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
  | 'singularity'
  | 'quasar'
  | 'nebula'
  | 'infinity'
  | 'dream'
  | 'starlight'
  | 'heart';

export type SpaceEventKind = 'meteor' | 'shooting' | 'eclipse' | 'aurora' | 'comet' | 'supernova';

/** Recompensas dos Orbes de Desejo (orbe dourado clicável que aparece de tempos em tempos). */
export type WishKind = 'windfall' | 'frenzy' | 'seeds';

/** Origem do buff de produção ativo: um evento espacial ou o Frenesi de um Orbe de Desejo. */
export type BuffKind = SpaceEventKind | 'wish';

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
  | 'steward_harmony'
  | 'steward_overclock'
  | 'steward_ascendant'
  // upgrades da era infinita (Mundo Infinito — era 8)
  | 'quasar_jet'
  | 'nebula_bloom'
  | 'eternal_bloom'
  | 'infinity_spark'
  // upgrades da era onírica (Mundo dos Sonhos — era 9)
  | 'dream_spinner'
  | 'star_awakening'
  | 'cosmic_dream'
  | 'heartbeat'
  // Milagres do Jardim: upgrades novos espalhados por todas as eras (1 a 9)
  | 'mist'
  | 'warm_rain'
  | 'seed_song'
  | 'sap'
  | 'grove'
  | 'forest_touch'
  | 'bloom'
  | 'golden_flock'
  | 'village_bells'
  | 'masons'
  | 'choir'
  | 'star_map'
  | 'youth_spring'
  | 'twin_portal'
  | 'star_fleet'
  | 'sky_harvest'
  | 'cosmic_hand'
  | 'sky_calendar'
  | 'steward_eternal'
  | 'comet_rain'
  | 'dream_hand'
  | 'steward_dream';

export type UpgradeTarget =
  | 'click'
  | 'generator'
  | 'global'
  | 'combo'
  | 'offlineCap'
  | 'comboCap'
  | 'eventDuration'
  | 'eventPower'
  // Toque automático do Mordomo: velocidade (intervalo ÷), força (ganho ×), flag de Pulso e +1 toque por ciclo
  | 'autoClickRate'
  | 'autoClickPower'
  | 'autoClickPulso'
  | 'autoClickExtra';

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

/** Relíquias de Luz: melhorias permanentes compradas com Sementes de Luz (não zeram no Renascer). */
export type SeedUpgradeId =
  | 'steward_extra'
  | 'titan_touch'
  | 'eternal_root'
  | 'light_harvest'
  | 'deep_dream'
  | 'steward_mastery'
  | 'echo_eternal'
  | 'event_dominion'
  | 'pulse_fountain'
  | 'contract_star'
  | 'mission_bloom'
  | 'wish_luck'
  | 'wish_compass';

export type SeedUpgradeDef = {
  id: SeedUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  /** custo em Sementes de Luz de cada nível (índice = nível atual antes da compra) */
  costs: number[];
  /** efeito por nível: +1 toque (steward_extra), +0,5 clique (titan_touch), +0,1 produção (eternal_root), +0,1 sementes (light_harvest), +4 horas offline (deep_dream) */
  effectPerLevel: number;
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
  | 'missions'
  | 'wishes'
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

/** Identificadores dos Desafios do Jardim (regras especiais com bônus permanente). */
export type ChallengeId = 'touch' | 'roots' | 'calm';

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
  /** contagem vitalícia por tipo de evento cósmico (meteoro, chuva, eclipse, aurora, cometa, supernova) */
  eventFlags: Record<SpaceEventKind, number>;
  /** total de Orbes de Desejo coletados (vitalício; nunca zera no Renascer) */
  wishesCaught: number;
  /** maior era já alcançada (0..9; nunca diminui, sobrevive ao Renascer; destrava os postais do Álbum de Eras) */
  maxEraReached: number;
  /** Desafios do Jardim concluídos (bônus permanentes; nunca zeram no Renascer) */
  challengesDone: Record<ChallengeId, boolean>;
  /** Desafio do Jardim em andamento (null fora de desafio; persistido para sobreviver a recargas) */
  activeChallenge: ChallengeId | null;
  /** buff mecânico ativo (transitório, não vai para o save) */
  buffKind: BuffKind | null;
  buffMult: number;
  buffTime: number;
  /** moeda de prestígio (saldo): cada semente já ganha dá +2% de produção permanente; o custo das sementes dobra a cada Renascer */
  lightSeeds: number;
  /** total de Sementes de Luz já ganhas (o bônus passivo de +2% usa este total; gastar sementes não reduz o bônus) */
  totalLightSeeds: number;
  /** níveis das relíquias permanentes compradas com Sementes de Luz (nunca zeram no Renascer) */
  seedUpgrades: Record<SeedUpgradeId, number>;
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
  /** dia local (YYYY-MM-DD) das missões diárias atuais ('' = nunca geradas) */
  missionsDay: string;
  /** as 3 missões do dia (progresso = valor atual da métrica − baseline) */
  missions: MissionState[];
  /** dias seguidos completando as 3 missões do dia */
  missionStreak: number;
  /** último dia (YYYY-MM-DD) em que as 3 missões foram resgatadas */
  missionLastCompleteDay: string;
  /** total de missões diárias resgatadas (vitalício; para conquistas) */
  missionsClaimedTotal: number;
};

/** Métricas das missões diárias (todas usam contadores vitalícios/monotônicos + baseline do dia). */
export type MissionMetric = 'clicks' | 'essence' | 'events' | 'playTime' | 'contracts' | 'prestige';

export type MissionState = {
  id: MissionMetric;
  /** valor que a métrica precisa atingir (alvo absoluto, não delta) */
  target: number;
  /** valor da métrica quando a missão nasceu (o progresso é atual − baseline) */
  baseline: number;
  claimed: boolean;
};

export type FloatingText = {
  id: number;
  value: number;
  x: number;
  y: number;
};
