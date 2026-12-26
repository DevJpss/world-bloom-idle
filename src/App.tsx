import { Fragment, useEffect, useRef, useState } from 'react';
import './App.css';
import {
  ACHIEVEMENTS,
  applySpaceEvent,
  buyGenerator,
  buySeedUpgrade,
  buyTrail,
  buyUpgrade,
  canBuySeedUpgrade,
  canBuyTrail,
  countTrailLevels,
  canBuyUpgrade,
  canPrestige,
  countUnlockedAchievements,
  devAddEssence,
  devAddGenerators,
  devAddSeeds,
  devJumpStage,
  devMaxTrails,
  devSimulate,
  devUnlockUpgrades,
  formatFullNumber,
  formatNumber,
  formatNumberName,
  formatRate,
  generateEssence,
  leaveChallenge,
  startChallenge,
  GENERATORS,
  getActiveBuffLabel,
  getActiveContract,
  getAutoClickStats,
  getClickComboMax,
  getClickComboMultiplier,
  getClickGain,
  getEraEchoMultiplier,
  getEraTheme,
  getGeneratorBulkCost,
  getGeneratorCost,
  getGeneratorForm,
  getGeneratorMultiplier,
  getLifetimeSeeds,
  getMaxAffordable,
  getMilestoneMultiplier,
  getNextMilestone,
  getNextSpaceEventDelay,
  getOfflineCapSeconds,
  getPrestigeGain,
  getPrestigeRequirement,
  getSeedUpgradeCost,
  getTrailCost,
  getTrailLevel,
  getUpgradeUnlockStage,
  getWorldStage,
  INITIAL_STATE,
  isAutoClickUnlocked,
  isContractsUnlocked,
  isGeneratorUnlocked,
  isStewardUnlocked,
  pickSpaceEventKind,
  PRESTIGE_SEED_BONUS,
  prestige,
  runAutoClickCycle,
  SEED_UPGRADES,
  SHOOTING_STAR_BONUS_SECONDS,
  SPACE_EVENT_FIRST_DELAY_MS,
  SUPERNOVA_BONUS_SECONDS,
  STAGE_NAMES,
  STAGE_UNLOCK_NOTES,
  tick,
  TRAIL_LEVELS_TOTAL,
  TRAILS,
  UPGRADE_CATALOG_SIZE,
  UPGRADES,
  type BuyAmount,
} from './game/logic';
import {
  COSMETIC_SELECTION_KEY,
  getUnlockedCosmetics,
  resolveEquippedCosmetic,
  sanitizeCosmeticId,
  type CosmeticId,
} from './game/cosmetics';
import {
  countNovelties,
  emptyNoveltySeen,
  getNewNoveltyIds,
  markNoveltySeen,
  NOVELTY_STORAGE_KEY,
  sanitizeNoveltySeen,
  type NoveltySeen,
} from './game/novelties';
import {
  AUTOSAVE_INTERVAL_MS,
  clearSave,
  loadGame,
  exportSaveCode,
  importSaveCode,
  saveGame,
  type LoadResult,
  type OfflineReport,
} from './game/save';
import { formatOfflineCap, getNextGoal } from './game/goals';
import {
  buildLeaderboardScore,
  LEADERBOARD_NAME_ERRORS,
  validatePlayerName,
  type LeaderboardView,
} from './game/leaderboard';
import { buildTelemetrySnapshot } from './game/telemetry';
import { initTelemetry, isTelemetryEnabled, setTelemetryEnabled, track } from './telemetry';
import {
  clearSavedPlayerName,
  clearSkippedNamePrompt,
  fetchLeaderboard,
  getLeaderboardPlayerId,
  hasSkippedNamePrompt,
  LEADERBOARD_POLL_MS,
  LEADERBOARD_RETRY_MS,
  loadLeaderboardCollapsed,
  loadPlayerName,
  saveLeaderboardCollapsed,
  savePlayerName,
  skipNamePrompt,
  submitLeaderboardScore,
} from './leaderboard';
import { APP_BUILD_ID, fetchRemoteBuildId, isUpdateAvailable, UPDATE_POLL_MS } from './updateCheck';
import type {
  AchievementId,
  FloatingText,
  GameState,
  GeneratorId,
  SpaceEventKind,
  ChallengeId,
  TrailDef,
  SeedUpgradeId,
  MissionMetric,
  TrailId,
  UpgradeId,
  WishKind,
} from './game/types';
import {
  canClaimMission,
  claimDailyMission,
  ensureDailyMissions,
  missionDayKey,
} from './game/missions';
import {
  collectWish,
  getNextWishDelay,
  getWishLifetimeMs,
  pickWishKind,
  WISH_FIRST_DELAY_MS,
} from './game/wishes';
import { Icon, type IconName } from './ui/icons';
import { SaveBackupModal } from './ui/SaveBackupModal';
import { AchievementsPanel } from './ui/AchievementsPanel';
import { MissionsModal } from './ui/MissionsModal';
import { DevPanel } from './ui/DevPanel';
import { Leaderboard } from './ui/Leaderboard';
import { NameModal } from './ui/NameModal';
import { PlanetInterior } from './ui/PlanetInterior';
import { PlanetVisual } from './ui/PlanetVisual';
import { PrestigeModal } from './ui/PrestigeModal';
import { SeedShopModal } from './ui/SeedShopModal';
import { SettingsMenu } from './ui/SettingsMenu';
import { StatsModal } from './ui/StatsModal';
import { getOrbSpawnInterval, getOrbTravelDuration } from './ui/orbPacing';
import { DAY_CYCLE_MS, getSkyState } from './ui/dayCycle';
import {
  getBirdCount,
  getFlowerCount,
  getForestLevel,
  getTreeBoost,
  getVillageTier,
  hasBoat,
  hasBridge,
} from './ui/planetProgression';
import { playSfx, setSfxMuted, setSfxVolume } from './ui/sfx';
import { setMusicEnabled, setMusicHidden, setMusicMood, setMusicVolume, unlockMusic } from './ui/music';
import { WardrobeModal } from './ui/WardrobeModal';
import sceneSky from './assets/art/scene-sky.jpg';
import sceneLoopWebm from './assets/art/scene-loop.webm';
import sceneLoopMp4 from './assets/art/scene-loop.mp4';
import orbLoopWebm from './assets/art/orb-loop.webm';
import orbLoopMp4 from './assets/art/orb-loop.mp4';
import orbPoster from './assets/art/orb-poster.jpg';
import mascotHappyWebm from './assets/art/mascot-happy.webm';
import mascotHappyMp4 from './assets/art/mascot-happy.mp4';
import mascotHappyPoster from './assets/art/mascot-happy-poster.jpg';
import brandOrb from './assets/art/brand-orb.png';
import { AboutModal } from './ui/AboutModal';
import { countUnlockedPostcards, clampMaxEraReached } from './game/postcards';
import {
  CHALLENGES,
  countCompletedChallenges,
  getChallengeDef,
  isChallengeUnlocked,
} from './game/challenges';
import { ChallengesModal } from './ui/ChallengesModal';
import { EraAlbumModal } from './ui/EraAlbumModal';
import { OfflineCard } from './ui/OfflineCard';
import { getPostcardImage } from './ui/eraPostcardImages';
import {
  applyMotionAttribute,
  loadMotionPref,
  nextMotionPref,
  resolveReducedMotion,
  SETTINGS_KEY,
  systemPrefersReducedMotion,
  type MotionPref,
} from './motion';

const DEV_ENABLED = import.meta.env.DEV || new URLSearchParams(window.location.search).has('dev');
const MUTED_KEY = 'world-bloom-idle:muted';
const STEWARD_KEY = 'world-bloom-idle:steward:v1';
const VOLUME_KEY = 'world-bloom-idle:volume';
const MUSIC_KEY = 'world-bloom-idle:music:v1';
const BUY_MODE_KEY = 'world-bloom-idle:buy-mode:v1';
/** Última era cujos postais do Álbum o jogador já abriu (controla o selo "novo" no HUD). */
const POSTCARDS_SEEN_KEY = 'world-bloom-idle:postcards-seen:v1';
/** Resolução do relógio do Toque automático (permite 1,5s, 1,0s e futuros upgrades mais rápidos). */
const AUTO_CLICK_TICK_MS = 100;
/** O HUD é repintado no máximo a cada 100ms; o estado lógico (stateRef) anda em todo frame do rAF. */
const TICK_FLUSH_MS = 100;

/** Evento não padronizado do Chromium para instalar o PWA (beforeinstallprompt). */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

/** O Mordomo Estelar cuida apenas do Toque automático; compras automáticas e Renascer automático não existem. */
type StewardPrefs = { autoClick: boolean };

function loadSteward(): StewardPrefs {
  try {
    const raw = localStorage.getItem(STEWARD_KEY);
    if (!raw) return { autoClick: false };
    // saves antigos podem ter generators/upgrades/autoPrestige: são ignorados (e somem na próxima gravação)
    const data = JSON.parse(raw) as Partial<StewardPrefs> & { autoPrestige?: unknown };
    return { autoClick: data.autoClick === true };
  } catch {
    return { autoClick: false };
  }
}

/** Música de fundo (padrão: ligada; começa no primeiro clique/toque por causa do autoplay). */
function loadMusicSetting(): boolean {
  try {
    return localStorage.getItem(MUSIC_KEY) !== '0';
  } catch {
    return true;
  }
}

/** Volume geral dos efeitos sonoros (0 a 1; padrão 100% quando nunca foi salvo). */
function loadVolume(): number {
  try {
    const stored = localStorage.getItem(VOLUME_KEY);
    if (stored == null || stored.trim() === '') return 1; // Number(null) seria 0: sem chave = 100%
    const raw = Number(stored);
    return Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 1;
  } catch {
    return 1;
  }
}

/** Quantidade de compra preferida (x1, x10 ou Máx), lembrada entre sessões. */
function loadBuyMode(): BuyAmount {
  try {
    const raw = localStorage.getItem(BUY_MODE_KEY);
    return raw === '10' ? 10 : raw === 'max' ? 'max' : 1;
  } catch {
    return 1;
  }
}

function loadCosmetic(): CosmeticId {
  try {
    return sanitizeCosmeticId(localStorage.getItem(COSMETIC_SELECTION_KEY));
  } catch {
    return 'none';
  }
}

/** "Novidades" já vistas por aba (selos numéricos que somem ao clicar na aba). */
function loadNoveltySeen(): NoveltySeen {
  try {
    const raw = localStorage.getItem(NOVELTY_STORAGE_KEY);
    if (!raw) return emptyNoveltySeen();
    return sanitizeNoveltySeen(JSON.parse(raw) as unknown);
  } catch {
    return emptyNoveltySeen();
  }
}

/** Maior era do Álbum de Eras já vista pelo jogador (para o selo de postais novos). */
function loadPostcardsSeen(): number {
  try {
    return clampMaxEraReached(localStorage.getItem(POSTCARDS_SEEN_KEY));
  } catch {
    return 0;
  }
}

/** Texto do efeito de uma trilha no nível dado (usado nos cards de Trilhas). */
function describeTrailEffect(def: TrailDef, level: number): string {
  const pow = Math.pow(def.multiplier, level);
  const genName = GENERATORS.find((g) => g.id === def.generatorId)?.name ?? 'gerador';
  switch (def.target) {
    case 'generator':
      return `${genName}: ×${formatNumber(pow)}`;
    case 'global':
      return `Produção automática ×${formatNumber(pow)}`;
    case 'click':
      return `Valor do clique ×${formatNumber(pow)}`;
    case 'comboWindow':
      return `Janela do Pulso ×${formatNumber(pow)}`;
    case 'comboMax':
      return `+${level} pilha${level === 1 ? '' : 's'} máxima${level === 1 ? '' : 's'} de Pulso`;
    case 'eventPower':
      return `Buffs de evento ×${formatRate(pow)}`;
    case 'eventDuration':
      return `Duração dos eventos ×${formatRate(pow)}`;
    case 'offlineCap':
      return `Limite offline ×${pow}`;
  }
}

function loadAbbreviateSetting(): boolean {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return true;
    const data = JSON.parse(raw) as { abbreviateNumbers?: boolean };
    return data.abbreviateNumbers !== false;
  } catch {
    return true;
  }
}

type ShopTab = 'generators' | 'upgrades' | 'trails' | 'achievements';

type BurstPart = { dx: number; dy: number; delay: number; size: number; color: string };
type Burst = { id: number; x: number; y: number; parts: BurstPart[] };

const BURST_COLORS = ['#ffe066', '#7be08f', '#bfe9ff', '#ffb3d9', '#ffffff'];

type EssenceOrb = { id: number; x: number; y: number; tx: number; ty: number; dur: number };

type SpaceEvent = { type: SpaceEventKind; id: number; dir: 'left' | 'right' };

type WishOrb = { id: number; kind: WishKind; x: number; y: number; collected: { pop: string } | null };
type PrestigeCelebration = { key: number; seeds: number; count: number };

type MeteorSpec = { sx: number; sy: number; ex: number; ey: number; dur: number; delay: number };

/** Faíscas do clique (7 partículas coloridas espalhadas em ângulos aleatórios). */
function createBurstParts(): BurstPart[] {
  return Array.from({ length: 7 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.5;
    const dist = 38 + Math.random() * 34;
    return {
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      delay: Math.round(Math.random() * 70),
      size: 6 + Math.round(Math.random() * 5),
      color: BURST_COLORS[i % BURST_COLORS.length],
    };
  });
}

const SPACE_EVENT_DURATION: Record<SpaceEventKind, number> = {
  meteor: 3000,
  shooting: 3400,
  eclipse: 6600,
  aurora: 5200,
  comet: 4400,
  supernova: 5200,
};

const METEOR_BIG: MeteorSpec = { sx: -12, sy: 2, ex: 108, ey: 68, dur: 2.6, delay: 0 };
const METEOR_SHOWER: MeteorSpec[] = [
  { sx: -10, sy: 6, ex: 64, ey: 52, dur: 1.9, delay: 0 },
  { sx: 18, sy: -6, ex: 96, ey: 44, dur: 2.1, delay: 0.25 },
  { sx: -14, sy: 24, ex: 58, ey: 78, dur: 2.0, delay: 0.5 },
  { sx: 30, sy: 0, ex: 110, ey: 58, dur: 2.2, delay: 0.7 },
  { sx: -8, sy: 12, ex: 72, ey: 66, dur: 1.8, delay: 0.95 },
];

function meteorStyle(dir: 'left' | 'right', spec: MeteorSpec): React.CSSProperties {
  const sx = dir === 'left' ? spec.sx : 100 - spec.sx;
  const ex = dir === 'left' ? spec.ex : 100 - spec.ex;
  return {
    '--sx': `${sx}%`,
    '--sy': `${spec.sy}%`,
    '--ex': `${ex}%`,
    '--ey': `${spec.ey}%`,
    '--dur': `${spec.dur}s`,
    '--delay': `${spec.delay}s`,
  } as React.CSSProperties;
}

// estrelas do fundo espacial (posições determinísticas)
const STARS = [
  { left: '4%', top: '8%', size: 3, delay: '0s' },
  { left: '11%', top: '22%', size: 2, delay: '1.2s' },
  { left: '18%', top: '6%', size: 2.5, delay: '0.6s' },
  { left: '26%', top: '16%', size: 2, delay: '2s' },
  { left: '33%', top: '30%', size: 2, delay: '0.4s' },
  { left: '41%', top: '9%', size: 3, delay: '1.6s' },
  { left: '48%', top: '21%', size: 2, delay: '2.4s' },
  { left: '56%', top: '5%', size: 2.5, delay: '0.9s' },
  { left: '63%', top: '17%', size: 2, delay: '1.9s' },
  { left: '71%', top: '8%', size: 3, delay: '0.2s' },
  { left: '78%', top: '24%', size: 2, delay: '1.4s' },
  { left: '86%', top: '10%', size: 2.5, delay: '2.8s' },
  { left: '93%', top: '20%', size: 2, delay: '0.7s' },
  { left: '6%', top: '40%', size: 2, delay: '1.1s' },
  { left: '14%', top: '54%', size: 2.5, delay: '2.2s' },
  { left: '9%', top: '70%', size: 2, delay: '0.5s' },
  { left: '5%', top: '86%', size: 2.5, delay: '1.7s' },
  { left: '20%', top: '90%', size: 2, delay: '0.3s' },
  { left: '34%', top: '78%', size: 2, delay: '2.6s' },
  { left: '46%', top: '92%', size: 2.5, delay: '1s' },
  { left: '58%', top: '80%', size: 2, delay: '0.8s' },
  { left: '70%', top: '90%', size: 3, delay: '2.1s' },
  { left: '82%', top: '76%', size: 2, delay: '1.3s' },
  { left: '92%', top: '86%', size: 2.5, delay: '0.1s' },
  { left: '96%', top: '58%', size: 2, delay: '2.5s' },
  { left: '88%', top: '44%', size: 2.5, delay: '1.5s' },
];

// Mapeamento UI: a lógica do jogo não conhece ícones, só ids.
const GENERATOR_ICONS: Record<GeneratorId, IconName> = {
  rain: 'drop',
  seed: 'seed',
  tree: 'tree',
  bird: 'bird',
  village: 'hut',
  workshop: 'workshop',
  temple: 'temple',
  observatory: 'observatory',
  fountain: 'fountain',
  portal: 'portal',
  rocket: 'rocket',
  station: 'station',
  beacon: 'beacon',
  forge: 'forge',
  dyson: 'dyson',
  singularity: 'singularity',
  quasar: 'quasar',
  nebula: 'nebula',
  infinity: 'infinity',
  dream: 'dream',
  starlight: 'starlight',
  heart: 'heart',
};
const TRAIL_ICONS: Record<TrailId, IconName> = {
  global: 'note',
  click: 'pointer',
  comboWindow: 'wave',
  comboMax: 'wave',
  eventPower: 'sparkle',
  eventDuration: 'eye',
  offlineCap: 'moon',
  gen_rain: 'drop',
  gen_seed: 'seed',
  gen_tree: 'tree',
  gen_bird: 'bird',
  gen_village: 'hut',
  gen_workshop: 'workshop',
  gen_temple: 'temple',
  gen_observatory: 'observatory',
  gen_fountain: 'fountain',
  gen_portal: 'portal',
  gen_rocket: 'rocket',
  gen_station: 'station',
  gen_beacon: 'beacon',
  gen_forge: 'forge',
  gen_dyson: 'dyson',
  gen_singularity: 'singularity',
  gen_quasar: 'quasar',
  gen_nebula: 'nebula',
  gen_infinity: 'infinity',
  gen_dream: 'dream',
  gen_starlight: 'starlight',
  gen_heart: 'heart',
};
/** Ícone do card do gerador quando ele está em uma forma de era (senão usa GENERATOR_ICONS). */
const FORM_ICONS: Record<string, IconName> = {
  village_tents: 'tent',
  village_towers: 'building',
  village_spires: 'spire',
  workshop_arcane: 'wand',
  workshop_reactor: 'gear',
  temple_sanctuary: 'temple',
  temple_starlight: 'temple',
  bird_spirits: 'bird',
  bird_drones: 'bird',
  tree_radiant: 'tree',
  tree_circuit: 'tree',
};

type EraGroup<T> = { era: number; items: T[] };

/** Agrupa itens (já em ordem de era) em blocos por era, preservando a ordem interna. */
function groupByEra<T>(items: T[], getEra: (item: T) => number): EraGroup<T>[] {
  const groups: EraGroup<T>[] = [];
  for (const item of items) {
    const era = getEra(item);
    const last = groups[groups.length - 1];
    if (last && last.era === era) last.items.push(item);
    else groups.push({ era, items: [item] });
  }
  return groups;
}

/** Rótulo dos divisores de era na loja: "Era 5 · Mundo Radiante · Mágica". */
function eraLabel(era: number): string {
  return `Era ${era} · ${STAGE_NAMES[era]} · ${getEraTheme(era)}`;
}

const UPGRADE_ICONS: Record<UpgradeId, IconName> = {
  touch: 'pointer',
  cloud: 'storm',
  fertilizer: 'flower',
  song: 'note',
  roots: 'tree',
  pulse: 'sparkle',
  melody: 'bird',
  symphony: 'note',
  hearth: 'hut',
  cup: 'moon',
  tools: 'workshop',
  faith: 'temple',
  heart: 'planet',
  lens: 'observatory',
  waters: 'drop',
  cosmos: 'planet',
  alignment: 'portal',
  sky_eyes: 'eye',
  pulse_max: 'wave',
  comet: 'comet',
  pulse_flow: 'wave',
  sky_echo: 'sparkle',
  fuel: 'rocket',
  constellation: 'planet',
  greenhouse: 'station',
  prism: 'beacon',
  bellows: 'forge',
  swarm: 'dyson',
  awakening: 'singularity',
  horizon: 'singularity',
  tree_radiant: 'tree',
  tree_circuit: 'tree',
  bird_spirits: 'bird',
  bird_drones: 'bird',
  village_tents: 'tent',
  village_towers: 'building',
  village_spires: 'spire',
  workshop_arcane: 'wand',
  workshop_reactor: 'gear',
  temple_sanctuary: 'temple',
  temple_starlight: 'temple',
  steward_wind: 'wind',
  steward_hands: 'hand',
  steward_harmony: 'harmony',
  steward_overclock: 'wind',
  steward_ascendant: 'harmony',
  quasar_jet: 'quasar',
  nebula_bloom: 'nebula',
  eternal_bloom: 'flower',
  infinity_spark: 'infinity',
  // Era 9 · Mundo dos Sonhos
  dream_spinner: 'dream',
  star_awakening: 'starlight',
  cosmic_dream: 'planet',
  heartbeat: 'heart',
  // Milagres do Jardim (upgrades novos das eras 1 a 9)
  mist: 'storm',
  warm_rain: 'drop',
  seed_song: 'seed',
  sap: 'sprout',
  grove: 'tree',
  forest_touch: 'pointer',
  bloom: 'flower',
  golden_flock: 'bird',
  village_bells: 'hut',
  masons: 'workshop',
  choir: 'temple',
  star_map: 'observatory',
  youth_spring: 'fountain',
  twin_portal: 'portal',
  star_fleet: 'rocket',
  sky_harvest: 'sparkle',
  cosmic_hand: 'hand',
  sky_calendar: 'hourglass',
  steward_eternal: 'butler',
  comet_rain: 'comet',
  dream_hand: 'hand',
  steward_dream: 'butler',
};

function App() {
  const [boot] = useState<LoadResult>(() => loadGame());
  const [state, setState] = useState<GameState>(boot.state);
  const [offline, setOffline] = useState<OfflineReport | null>(boot.offline);
  // avisos de recuperação do save: backup usado ou save de versão mais nova bloqueado
  const [saveNotice, setSaveNotice] = useState<'recovered' | 'blocked' | null>(
    boot.blockedByNewerVersion ? 'blocked' : boot.recovered ? 'recovered' : null,
  );
  // bloqueado: não salva por cima de um save de versão mais nova (até um reset explícito)
  const [saveBlocked, setSaveBlocked] = useState(boot.blockedByNewerVersion);
  const [shareStats, setShareStats] = useState(() => isTelemetryEnabled());
  // estado inicial para a telemetria (o provedor ao vivo lê stateRef/goalRef)
  const [bootTelemetry] = useState(() => ({
    goal: getNextGoal(boot.state),
    newPlayer:
      !boot.state.hasClicked && boot.state.totalClicks === 0 && boot.state.playTimeSeconds === 0,
  }));
  // Ranking de essência: identidade anônima local + nome escolhido pelo jogador
  const [lbPlayerId] = useState(() => getLeaderboardPlayerId());
  const [playerName, setPlayerName] = useState(() => loadPlayerName());
  const [nameModal, setNameModal] = useState<'first' | 'edit' | null>(() =>
    loadPlayerName() || hasSkippedNamePrompt() ? null : 'first',
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSubmitting, setNameSubmitting] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardView | null>(null);
  const [lbUnavailable, setLbUnavailable] = useState(false);
  const [lbCollapsed, setLbCollapsed] = useState(() => loadLeaderboardCollapsed());
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [floaters, setFloaters] = useState<FloatingText[]>([]);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [shopTab, setShopTab] = useState<ShopTab>('generators');
  const [buyMode, setBuyMode] = useState<BuyAmount>(loadBuyMode);
  const [orbs, setOrbs] = useState<EssenceOrb[]>([]);
  const [happy, setHappy] = useState(false);
  const [stageUp, setStageUp] = useState<{ level: number; key: number } | null>(null);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [abbreviate, setAbbreviate] = useState(loadAbbreviateSetting);
  const [music, setMusic] = useState(loadMusicSetting);
  const [achToasts, setAchToasts] = useState<{ id: AchievementId; key: number }[]>([]);
  const [prestigeOpen, setPrestigeOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [spaceEvent, setSpaceEvent] = useState<SpaceEvent | null>(null);
  const [wishOrb, setWishOrb] = useState<WishOrb | null>(null);
  const [prestigeCelebration, setPrestigeCelebration] = useState<PrestigeCelebration | null>(null);
  const [volume, setVolume] = useState(loadVolume);
  // guarda-roupa do planeta (cosmético escolhido fica no localStorage) + Mordomo Estelar + contratos
  const [cosmetic, setCosmetic] = useState<CosmeticId>(loadCosmetic);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [seedShopOpen, setSeedShopOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [backupCode, setBackupCode] = useState('');
  const [aboutOpen, setAboutOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  // Álbum de Eras (postais 3D): aberto/fechado, eras já vistas (selo "novo") e o postal recém-liberado
  const [albumOpen, setAlbumOpen] = useState(false);
  const [challengesOpen, setChallengesOpen] = useState(false);
  const [postcardsSeen, setPostcardsSeen] = useState(loadPostcardsSeen);
  const [albumNewStage, setAlbumNewStage] = useState(-1);
  // efeitos de clique (onda no planeta) e "pulo" do HUD quando entra um ganho grande
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [hudKick, setHudKick] = useState(() => (boot.offline ? 1 : 0));
  // Movimento: `systemReducedMotion` é o que o Windows/navegador pede; `motionPref` é a escolha do
  // jogador nas Configurações ('auto' segue o sistema, 'on' força animações/vídeos, 'off' força estático).
  const [systemReducedMotion, setSystemReducedMotion] = useState(systemPrefersReducedMotion);
  const [motionPref, setMotionPref] = useState<MotionPref>(loadMotionPref);
  const prefersReducedMotion = resolveReducedMotion(motionPref, systemReducedMotion);
  const [steward, setSteward] = useState<StewardPrefs>(loadSteward);
  const [contractFlash, setContractFlash] = useState<{ id: number; text: string } | null>(null);
  // "novidades" das abas: noveltySeen = o que já foi visto (persistido); noveltyHighlight = o que
  // ganhou o chip "Novo"/"Nova" ao clicar na aba agora (some ao trocar de aba ou clicar de novo)
  const [noveltySeen, setNoveltySeen] = useState<NoveltySeen>(loadNoveltySeen);
  const [noveltyHighlight, setNoveltyHighlight] = useState<NoveltySeen>(emptyNoveltySeen);
  // deslocamento (px) do centro da lua até o centro do sol + escala para cobri-lo no eclipse
  const [eclipseGeom, setEclipseGeom] = useState<{ dx: number; dy: number; scale: number } | null>(null);
  const [eventFlash, setEventFlash] = useState<{ id: number; text: string } | null>(null);
  // relógio do ciclo dia/noite (atualizado 4x/s; a fase é derivada em função pura)
  const [clock, setClock] = useState(() => Date.now());
  // deslocamento do relógio do céu (ferramenta dev para pular para dia/noite)
  const [skyOffset, setSkyOffset] = useState(0);

  const prevStageRef = useRef<number | null>(null);
  const prevAchievementsRef = useRef(boot.state.achievements);
  const nextId = useRef(0);
  const nextBurstId = useRef(0);
  const nextRippleId = useRef(0);
  const sceneRef = useRef<HTMLElement | null>(null);
  /** Último desafio ativo visto (para detectar a conclusão e celebrar com flash/som). */
  const prevChallengeRef = useRef<ChallengeId | null>(boot.state.activeChallenge);
  const orbId = useRef(0);
  const achToastKey = useRef(0);
  const lastTime = useRef<number | null>(null);
  const stateRef = useRef(state);
  const happyTimer = useRef<number | null>(null);
  const eventTimers = useRef<number[]>([]);
  const eventIdRef = useRef(0);
  const eventFlashId = useRef(0);
  const eventFlashTimer = useRef<number | null>(null);
  const goalRef = useRef({ id: bootTelemetry.goal.id, ready: bootTelemetry.goal.ready });
  const prevContractsRef = useRef(boot.state.contractsDone);
  const contractFlashTimer = useRef<number | null>(null);
  const wishIdRef = useRef(0);
  const wishExpireTimer = useRef<number | null>(null);
  const wishNextTimer = useRef<number | null>(null);
  const prestigeCelebrateTimer = useRef<number | null>(null);
  const sceneVideoRef = useRef<HTMLVideoElement | null>(null);
  const prestigeVideoRef = useRef<HTMLVideoElement | null>(null);
  const orbVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  /** Mostra uma mensagem no flash da cena (.event-flash), reiniciando o timer anterior. */
  const flashScene = (text: string, ms = 3200) => {
    if (eventFlashTimer.current != null) window.clearTimeout(eventFlashTimer.current);
    setEventFlash({ id: ++eventFlashId.current, text });
    eventFlashTimer.current = window.setTimeout(() => setEventFlash(null), ms);
  };

  // Desafios do Jardim: a conclusão acontece dentro do recalcDerived (lógica pura), que zera
  // activeChallenge e marca challengesDone[id]; aqui só celebramos (flash + som + pulso no HUD).
  useEffect(() => {
    const prev = prevChallengeRef.current;
    prevChallengeRef.current = state.activeChallenge;
    if (!prev || state.activeChallenge !== null || !state.challengesDone[prev]) return;
    const def = getChallengeDef(prev);
    if (!def) return;
    flashScene(`Desafio concluído: ${def.name}! ${def.reward}`, 4600);
    playSfx('achievement');
    setHudKick((k) => k + 1);
    track('challenge_complete', {
      id: prev,
      target: def.target,
      totalEssence: Math.round(stateRef.current.totalEssence),
      prestigeCount: stateRef.current.prestigeCount,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.activeChallenge, state.challengesDone]);

  // era atual do mundo (derivada do totalEssence da run; usada por efeitos, HUD e loja)
  const stage = getWorldStage(state.totalEssence);

  // Telemetria anônima de jogo: log local + envio em lote (desligável nas Configurações)
  useEffect(() => {
    initTelemetry({
      getSnapshot: () => ({
        ...buildTelemetrySnapshot(stateRef.current),
        goal: goalRef.current.id,
        goalReady: goalRef.current.ready,
      }),
      newPlayer: bootTelemetry.newPlayer,
      offline: boot.offline
        ? {
            seconds: Math.round(boot.offline.seconds),
            gained: Math.round(boot.offline.gained),
            capped: boot.offline.capped,
            capSeconds: boot.offline.capSeconds,
          }
        : null,
      recovered: boot.recovered,
      blockedByNewerVersion: boot.blockedByNewerVersion,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ranking: com nome, envia a pontuação a cada 3s (a resposta já traz o ranking atualizado);
  // sem nome, só consulta para exibir o painel. Falha de rede não interrompe o jogo.
  useEffect(() => {
    let cancelled = false;
    let timer = 0;

    const refresh = async () => {
      if (cancelled) return;
      let delay: number = LEADERBOARD_POLL_MS;
      try {
        if (playerName) {
          const result = await submitLeaderboardScore({
            playerId: lbPlayerId,
            name: playerName,
            ...buildLeaderboardScore(stateRef.current),
          });
          if (cancelled) return;
          if (result.ok) {
            setLeaderboard(result.view);
            setLbUnavailable(false);
          } else if (result.error === 'name_taken') {
            clearSavedPlayerName();
            setPlayerName('');
            setNameError('Esse nome já está em uso. Escolha outro.');
            setNameModal('edit');
            return;
          } else if (result.error === 'invalid_name' || result.error === 'name_too_short') {
            clearSavedPlayerName();
            setPlayerName('');
            setNameError('Esse nome não é válido. Escolha outro.');
            setNameModal('edit');
            return;
          } else {
            setLbUnavailable(true);
            delay = LEADERBOARD_RETRY_MS;
          }
        } else {
          const view = await fetchLeaderboard(lbPlayerId);
          if (cancelled) return;
          if (view) {
            setLeaderboard(view);
            setLbUnavailable(false);
          } else {
            setLbUnavailable(true);
            delay = LEADERBOARD_RETRY_MS;
          }
        }
      } catch {
        if (!cancelled) {
          setLbUnavailable(true);
          delay = LEADERBOARD_RETRY_MS;
        }
      }
      if (!cancelled) timer = window.setTimeout(refresh, delay);
    };

    void refresh();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [playerName, lbPlayerId]);

  // Aviso de nova versão: compara o build desta página com o /version.json do servidor
  // (a cada 20s e ao voltar para a aba). Ao detectar, mostra o botão "Atualizar (F5)".
  useEffect(() => {
    let cancelled = false;
    let found = false;
    let timer = 0;

    const check = async () => {
      if (cancelled || found) return;
      const remoteBuild = await fetchRemoteBuildId();
      if (cancelled || found) return;
      if (isUpdateAvailable(APP_BUILD_ID, remoteBuild)) {
        found = true;
        setUpdateAvailable(true);
        return;
      }
      timer = window.setTimeout(check, UPDATE_POLL_MS);
    };

    const onVisible = () => {
      if (document.visibilityState !== 'visible' || found || cancelled) return;
      window.clearTimeout(timer);
      void check();
    };

    timer = window.setTimeout(check, 6000);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Loop de produção automática.
  // O estado lógico (stateRef) anda a cada frame do rAF, mas o React (HUD, loja...) só é
  // repintado a cada TICK_FLUSH_MS (~10fps): antes cada frame disparava um re-render de 60fps
  // em toda a árvore, gastando CPU sem ganho visível. O delta aceita até o teto offline (8h):
  // quando a aba fica escondida o rAF para, e no primeiro frame ao voltar o tempo escondido é
  // creditado de uma vez (mesmo teto do ganho offline, para não estourar se ficar dias parada).
  useEffect(() => {
    let frame = 0;
    let lastFlush = 0;
    const loop = (time: number) => {
      if (lastTime.current != null) {
        // teto offline dinâmico (8h base; Cálice da Lua/trilha/Sonho Profundo ampliam)
        const delta = Math.min(
          Math.max(0, (time - lastTime.current) / 1000),
          getOfflineCapSeconds(
            stateRef.current.upgrades,
            stateRef.current.trails,
            stateRef.current.seedUpgrades,
          ),
        );
        if (delta > 0) {
          stateRef.current = tick(stateRef.current, delta);
          // delta > 1s = aba voltou de segundo plano: pinta na hora (sem esperar o flush)
          if (time - lastFlush >= TICK_FLUSH_MS || delta > 1) {
            lastFlush = time;
            setState(stateRef.current);
          }
        }
      }
      lastTime.current = time;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Movimento reduzido pedido pelo sistema: só atualiza `systemReducedMotion` (o override do
  // jogador em Configurações → Animações é aplicado por resolveReducedMotion).
  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => setSystemReducedMotion(mq.matches);
      onChange();
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    } catch {
      return;
    }
  }, []);

  // CSS estático: html[data-motion="reduced"] liga os blocos de movimento reduzido; "full" libera animações.
  useEffect(() => {
    applyMotionAttribute(prefersReducedMotion);
  }, [prefersReducedMotion]);

  // Vídeo do cenário (loop 3D do Blender): pausa com a aba escondida e retoma ao voltar.
  useEffect(() => {
    const v = sceneVideoRef.current;
    if (!v) return;
    const sync = () => {
      if (document.visibilityState === 'hidden') v.pause();
      else void v.play().catch(() => {});
    };
    // o <video> pode ser recriado (ex.: voltou do movimento reduzido): garante o play já no mount
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [prefersReducedMotion]);

  // Paralaxe de profundidade na cena: o ponteiro inclina levemente as camadas (vídeo, nebulosas,
  // planetas distantes e o palco do planeta). Só CSS vars + transform; desligado em movimento
  // reduzido e ignorado em toque. Escreve --par-x/--par-y direto no DOM (não re-renderiza o React).
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    const apply = () => {
      frame = 0;
      scene.style.setProperty('--par-x', tx.toFixed(3));
      scene.style.setProperty('--par-y', ty.toFixed(3));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (document.documentElement.dataset.motion === 'reduced') return;
      const r = scene.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      schedule();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      schedule();
    };
    scene.addEventListener('pointermove', onMove);
    scene.addEventListener('pointerleave', onLeave);
    return () => {
      scene.removeEventListener('pointermove', onMove);
      scene.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
      scene.style.removeProperty('--par-x');
      scene.style.removeProperty('--par-y');
    };
  }, []);

  // Orbe de Desejo 3D: o vídeo monta junto com o orbe; garante o play (alguns navegadores não iniciam o muted/autoplay sozinhos).
  useEffect(() => {
    if (!wishOrb || wishOrb.collected || prefersReducedMotion) return;
    void orbVideoRef.current?.play().catch(() => {});
  }, [wishOrb, prefersReducedMotion]);

  // Vídeo do mascote feliz na celebração do Renascer: garante o play assim que o cartão aparece.
  useEffect(() => {
    if (!prestigeCelebration || prefersReducedMotion) return;
    void prestigeVideoRef.current?.play().catch(() => {});
  }, [prestigeCelebration, prefersReducedMotion]);

  // Relógio do céu: alimenta o ciclo dia/noite sem chamar Date.now() no render.
  useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  // Save automático + save ao sair/ocultar a aba.
  // Escondida, a produção não avança em memória: o save do momento em que a aba
  // foi escondida é preservado (sem atualizar savedAt), para que ao voltar o loop
  // credite o tempo parado e, se a aba for fechada, o load credite o offline.
  useEffect(() => {
    if (saveBlocked) return;
    const persist = () => saveGame(stateRef.current);
    const persistIfVisible = () => {
      if (document.visibilityState !== 'hidden') persist();
    };
    const interval = window.setInterval(persistIfVisible, AUTOSAVE_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') persist();
    };
    window.addEventListener('beforeunload', persistIfVisible);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', persistIfVisible);
      document.removeEventListener('visibilitychange', onVisibility);
      persistIfVisible();
    };
  }, [saveBlocked]);

  // Missões do Dia: garante as 3 missões de hoje ao abrir e confere a virada do dia a cada 20s
  // (e ao voltar para a aba). ensureDailyMissions é idempotente: no mesmo dia devolve a mesma referência.
  useEffect(() => {
    const sync = () => {
      const prev = stateRef.current;
      const next = ensureDailyMissions(prev, missionDayKey(new Date()));
      if (next === prev) return;
      stateRef.current = next;
      setState(next);
    };
    sync();
    const id = window.setInterval(sync, 20000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Som: sincroniza mudo e persiste a preferência
  useEffect(() => {
    setSfxMuted(muted);
    try {
      localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
    } catch {
      // storage indisponível: ignora
    }
  }, [muted]);

  // Música (trilha do Ponto Cego): preferência persistida, volume geral compartilhado, pausa com
  // a aba oculta, destrave no primeiro gesto (autoplay) e crossfade calma ↔ pulso durante buffs.
  useEffect(() => {
    setMusicEnabled(music);
    try {
      localStorage.setItem(MUSIC_KEY, music ? '1' : '0');
    } catch {
      // storage indisponível: ignora
    }
  }, [music]);

  useEffect(() => {
    setMusicVolume(volume);
  }, [volume]);

  useEffect(() => {
    const syncVisibility = () => setMusicHidden(document.visibilityState === 'hidden');
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  useEffect(() => {
    const unlock = () => unlockMusic();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const musicPulse = state.buffTime > 0 && state.buffKind !== null;
  useEffect(() => {
    setMusicMood(musicPulse ? 'pulse' : 'calm');
  }, [musicPulse]);

  // PWA: o Chromium dispara `beforeinstallprompt` quando o app é instalável; guardamos o evento
  // para oferecer "Instalar aplicativo" nas Configurações (iOS não tem esse evento: por lá o
  // caminho é Compartilhar → Adicionar à Tela de Início).
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = () => {
    const prompt = installPrompt;
    if (!prompt) return;
    void prompt.prompt();
    void prompt.userChoice
      .then((choice) => {
        if (choice.outcome === 'accepted') setInstallPrompt(null);
      })
      .catch(() => {});
  };

  // Preferências de exibição (números abreviados) e de movimento (Animações e vídeos 3D):
  // mescla com o que já estiver salvo para nunca apagar a outra preferência.
  useEffect(() => {
    try {
      let prev: Record<string, unknown> = {};
      try {
        const parsed: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) prev = parsed as Record<string, unknown>;
      } catch {
        prev = {};
      }
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ...prev, abbreviateNumbers: abbreviate, motion: motionPref }),
      );
    } catch {
      // storage indisponível: ignora
    }
  }, [abbreviate, motionPref]);

  // Volume dos efeitos sonoros: aplica no sintetizador e persiste a preferência
  useEffect(() => {
    setSfxVolume(volume);
    try {
      localStorage.setItem(VOLUME_KEY, String(volume));
    } catch {
      // storage indisponível: ignora
    }
  }, [volume]);

  // Quantidade de compra preferida (x1 / x10 / Máx) sobrevive a recargas
  useEffect(() => {
    try {
      localStorage.setItem(BUY_MODE_KEY, String(buyMode));
    } catch {
      // storage indisponível: ignora
    }
  }, [buyMode]);

  // Essência visual: orbes saem dos elementos comprados e voam até o HUD.
  // Quanto maior a produção por segundo, mais rápido saem e mais rápido chegam.
  useEffect(() => {
    let timer = 0;
    let cancelled = false;

    const spawnOrb = (eps: number) => {
      const target = document.querySelector('.hud-resource');
      if (!target) return;
      const tr = target.getBoundingClientRect();

      const sources = Array.from(
        document.querySelectorAll(
          '.plant-sway.tree, .plant-sway.flower, .plant-sway.sprout, .birds svg, .rain-cloud, .win-sway, .win-village',
        ),
      );
      let x: number;
      let y: number;
      if (sources.length > 0) {
        const el = sources[Math.floor(Math.random() * sources.length)];
        const r = el.getBoundingClientRect();
        x = r.left + r.width / 2 + (Math.random() - 0.5) * 12;
        y = r.top + r.height * 0.4 + (Math.random() - 0.5) * 8;
      } else {
        const btn = document.querySelector('.world-button');
        if (!btn) return;
        const r = btn.getBoundingClientRect();
        x = r.left + r.width * (0.35 + Math.random() * 0.3);
        y = r.top + r.height * (0.35 + Math.random() * 0.3);
      }

      const id = orbId.current++;
      const dur = getOrbTravelDuration(eps, Math.random());
      setOrbs((prev) => [
        ...prev,
        { id, x, y, tx: tr.left + tr.width / 2 - x, ty: tr.top + tr.height / 2 - y, dur },
      ]);
      window.setTimeout(() => setOrbs((prev) => prev.filter((o) => o.id !== id)), dur + 90);
    };

    const scheduleNext = () => {
      const s = stateRef.current;
      const interval = getOrbSpawnInterval(s.essencePerSecond);
      timer = window.setTimeout(() => {
        if (cancelled) return;
        const current = stateRef.current;
        if (current.essencePerSecond > 0) spawnOrb(current.essencePerSecond);
        scheduleNext();
      }, interval);
    };

    scheduleNext();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Conquistas recém-desbloqueadas viram toast + som
  useEffect(() => {
    const prev = prevAchievementsRef.current;
    if (prev === state.achievements) return;
    const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id] && !prev[a.id]);
    prevAchievementsRef.current = state.achievements;
    if (unlocked.length === 0) return;

    const entries = unlocked.map((a) => ({ id: a.id, key: achToastKey.current++ }));
    const unlockedCount = countUnlockedAchievements(state.achievements);
    for (const a of unlocked) track('achievement', { id: a.id, total: unlockedCount });
    setAchToasts((list) => [...list, ...entries]);
    playSfx('achievement');
    const keys = new Set(entries.map((e) => e.key));
    window.setTimeout(() => {
      setAchToasts((list) => list.filter((t) => !keys.has(t.key)));
    }, 4000);
  }, [state.achievements]);

  // Contratos cósmicos: ao concluir um contrato, avisa na cena e registra na telemetria
  useEffect(() => {
    const prev = prevContractsRef.current;
    if (state.contractsDone <= prev) {
      prevContractsRef.current = state.contractsDone;
      return;
    }
    prevContractsRef.current = state.contractsDone;
    const delta = state.contractsDone - prev;
    const snap = stateRef.current;
    track('contract_done', {
      done: state.contractsDone,
      gained: delta,
      seeds: snap.lightSeeds,
      totalEssence: Math.round(snap.totalEssence),
    });
    setContractFlash({
      id: ++eventFlashId.current,
      text:
        delta > 1
          ? `${delta} contratos cósmicos cumpridos: sementes e essência!`
          : 'Contrato cósmico cumprido: semente de luz + essência!',
    });
    if (contractFlashTimer.current != null) window.clearTimeout(contractFlashTimer.current);
    contractFlashTimer.current = window.setTimeout(() => setContractFlash(null), 3400);
  }, [state.contractsDone]);

  // Cosmético escolhido no guarda-roupa e preferências do Mordomo Estelar
  useEffect(() => {
    try {
      localStorage.setItem(COSMETIC_SELECTION_KEY, cosmetic);
    } catch {
      // storage indisponível: ignora
    }
  }, [cosmetic]);

  useEffect(() => {
    try {
      localStorage.setItem(STEWARD_KEY, JSON.stringify(steward));
    } catch {
      // storage indisponível: ignora
    }
  }, [steward]);

  // "Novidades" vistas por aba (selos somem ao clicar; sobrevivem a recargas e ao Renascer)
  useEffect(() => {
    try {
      localStorage.setItem(NOVELTY_STORAGE_KEY, JSON.stringify(noveltySeen));
    } catch {
      // storage indisponível: ignora
    }
  }, [noveltySeen]);

  // Álbum de Eras: guarda a maior era cujos postais o jogador já abriu (selo "novo" do HUD)
  useEffect(() => {
    try {
      localStorage.setItem(POSTCARDS_SEEN_KEY, String(clampMaxEraReached(postcardsSeen)));
    } catch {
      // storage indisponível: ignora
    }
  }, [postcardsSeen]);

  /** "Pulo" do pod de essência no HUD quando entra um ganho grande (desejo, missão, Renascer, offline). */
  const kickHud = () => setHudKick((k) => k + 1);

  /**
   * Reação visual de um toque no mundo: expressão de felicidade por um instante, número
   * flutuante "+X" no ponto tocado, onda de choque no planeta, faíscas coloridas, squash &
   * stretch do planeta e som de clique. É usada tanto no clique manual quanto no Toque
   * automático do Mordomo Estelar — o automático reage exatamente como se o jogador tivesse
   * clicado (x/y em coordenadas relativas ao planeta).
   */
  const showClickFeedback = (amount: number, x: number, y: number) => {
    playSfx('click');
    setHappy(true);
    if (happyTimer.current != null) window.clearTimeout(happyTimer.current);
    happyTimer.current = window.setTimeout(() => setHappy(false), 460);

    // "Raízes Pacientes" (cliques valem 0): sem número flutuante "+0", só a onda e o som
    if (amount > 0) {
      const id = nextId.current++;
      setFloaters((prev) => [...prev, { id, value: amount, x, y }]);
      window.setTimeout(() => {
        setFloaters((prev) => prev.filter((f) => f.id !== id));
      }, 900);
    }

    // onda de choque no ponto do toque (anel que expande e some)
    const rippleId = nextRippleId.current++;
    setRipples((prev) => [...prev.slice(-5), { id: rippleId, x, y }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== rippleId));
    }, 560);

    const burstId = nextBurstId.current++;
    setBursts((prev) => [...prev, { id: burstId, x, y, parts: createBurstParts() }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== burstId));
    }, 700);

    // squash & stretch do planeta (Web Animations API: compõe com a flutuação e não briga com o React)
    if (document.documentElement.dataset.motion !== 'reduced') {
      const btn = document.querySelector<HTMLElement>('.world-button');
      if (btn && typeof btn.animate === 'function') {
        btn.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.03) translateY(-2px)', offset: 0.35 },
            { transform: 'scale(0.992)', offset: 0.72 },
            { transform: 'scale(1)' },
          ],
          { duration: 230, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
        );
      }
    }
  };

  // Mordomo Estelar: só o Toque automático (não compra geradores nem milagres sozinho).
  // No Mundo Singular, dispara um ciclo do Toque automático a cada getAutoClickStats().intervalMs
  // (1,5s base; 1,0s com "Mordomo Ágil"), com a mesma reação visual do clique manual. Cada ciclo
  // aplica `toques` toques (Mordomo base + Mordomos Extras da Loja das Sementes + Infatigável).
  useEffect(() => {
    const autoClick = isAutoClickUnlocked(stage.level) && steward.autoClick;
    if (!autoClick) return;

    let lastAutoClick = 0;
    // Relógio próprio do Toque automático (resolução de 100ms): o intervalo efetivo vem dos
    // upgrades comprados (getAutoClickStats) e é lido do estado mais recente a cada batida.
    const timer = window.setInterval(() => {
      const now = performance.now();
      const prev = stateRef.current;
      const stats = getAutoClickStats(prev.upgrades, prev.seedUpgrades);
      if (now - lastAutoClick < stats.intervalMs) return;
      lastAutoClick = now;
      // runAutoClickCycle aplica um toque por Mordomo e devolve o ganho nominal somado do ciclo:
      // em estados com essência muito acima do clique, `depois.essence - antes.essence` poderia
      // arredondar para 0 no float — o "+valor" e as faíscas usam o ganho nominal.
      const cycle = runAutoClickCycle(prev);
      if (cycle.clicks === 0) return;
      const gained = cycle.gained;
      stateRef.current = cycle.state;
      setState(cycle.state);
      // o Toque automático parece um clique manual: o planeta reage (feliz), solta o
      // "+valor" flutuante e as faíscas num ponto aleatório do mundo, com som de clique
      const rect = document.querySelector('.world-button')?.getBoundingClientRect();
      if (gained > 0 && rect && rect.width > 0) {
        showClickFeedback(
          gained,
          rect.width * (0.3 + Math.random() * 0.4),
          rect.height * (0.28 + Math.random() * 0.36),
        );
      }
    }, AUTO_CLICK_TICK_MS);
    return () => window.clearInterval(timer);
    // o intervalo lê o estado mais recente por stateRef; só reinicia quando a opção ou a era mudam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steward, stage.level]);

  /** Abre o modal de backup já com o código gerado a partir do estado mais recente em memória. */
  const openBackup = () => {
    setBackupCode(exportSaveCode(stateRef.current));
    setBackupOpen(true);
  };

  /**
   * Importa um backup em texto: substitui o estado atual, fecha modais/efeitos pendentes, grava
   * na hora (principal + backup automático) e zera os destaques de novidades. Devolve null em
   * sucesso ou a mensagem de erro para o modal mostrar.
   */
  const handleImportBackup = (raw: string): string | null => {
    const result = importSaveCode(raw);
    if (!result.ok) return result.error;
    const next = result.state;
    const prev = stateRef.current;
    stateRef.current = next;
    setState(next);
    setOffline(null);
    setSaveBlocked(false);
    setSaveNotice(null);
    setPrestigeOpen(false);
    setStatsOpen(false);
    setSeedShopOpen(false);
    setMissionsOpen(false);
    setAlbumOpen(false);
    setChallengesOpen(false);
    setBackupOpen(false);
    setFloaters([]);
    setBursts([]);
    setOrbs([]);
    setAchToasts([]);
    setSpaceEvent(null);
    setEventFlash(null);
    setContractFlash(null);
    setWishOrb(null);
    setPrestigeCelebration(null);
    if (eventFlashTimer.current != null) window.clearTimeout(eventFlashTimer.current);
    if (contractFlashTimer.current != null) window.clearTimeout(contractFlashTimer.current);
    if (wishExpireTimer.current != null) window.clearTimeout(wishExpireTimer.current);
    if (prestigeCelebrateTimer.current != null) window.clearTimeout(prestigeCelebrateTimer.current);
    prevAchievementsRef.current = next.achievements;
    prevContractsRef.current = next.contractsDone;
    prevStageRef.current = getWorldStage(next.totalEssence).level;
    prevChallengeRef.current = next.activeChallenge;
    setNoveltyHighlight(emptyNoveltySeen());
    saveGame(next);
    track('save_import', {
      totalEssence: Math.round(next.totalEssence),
      lifetimeEssence: Math.round(next.lifetimeEssence),
      prestigeCount: next.prestigeCount,
      fromLevel: getWorldStage(prev.totalEssence).level,
      toLevel: prevStageRef.current,
    });
    return null;
  };

  const handleGenerate = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Usa o estado mais recente de forma síncrona: cliques muito rápidos no mesmo
    // frame precisam acumular o Pulso sem perder cliques.
    const prev = stateRef.current;
    const amount = getClickGain(prev);
    const next = generateEssence(prev);
    stateRef.current = next;
    setState(next);

    const rect = e.currentTarget.getBoundingClientRect();
    // fallback pro centro quando o clique vem do teclado (Enter/Espaço)
    const fromKeyboard = e.clientX === 0 && e.clientY === 0;
    const x = fromKeyboard ? rect.width / 2 : e.clientX - rect.left;
    const y = fromKeyboard ? rect.height / 2 : e.clientY - rect.top;
    showClickFeedback(amount, x, y);
  };

  const handleBuyGenerator = (id: GeneratorId) => {
    const prev = stateRef.current;
    const next = buyGenerator(prev, id, buyMode);
    if (next === prev) return;
    stateRef.current = next;
    setState(next);
    const boughtCount = (next.generators[id] ?? 0) - (prev.generators[id] ?? 0);
    track('buy_generator', {
      id,
      count: boughtCount,
      cost: Math.round(prev.essence - next.essence),
      owned: next.generators[id] ?? 0,
      buyMode,
      totalEssence: Math.round(next.totalEssence),
      eps: Math.round(next.essencePerSecond * 100) / 100,
    });
    const before = getMilestoneMultiplier(prev.generators[id] ?? 0);
    const after = getMilestoneMultiplier(next.generators[id] ?? 0);
    if (after > before) {
      track('generator_milestone', {
        id,
        owned: next.generators[id] ?? 0,
        multiplier: after,
      });
      // "level-up burst": pulo dourado no card que cruzou o marco (x2, x2.5, x4...), além do som
      const card = document.querySelector<HTMLElement>(`.generator-card[data-gen="${id}"]`);
      if (card && typeof card.animate === 'function' && document.documentElement.dataset.motion !== 'reduced') {
        card.animate(
          [
            { transform: 'scale(1)', filter: 'brightness(1)' },
            { transform: 'scale(1.035)', filter: 'brightness(1.35)', offset: 0.3 },
            { transform: 'scale(1)', filter: 'brightness(1)' },
          ],
          { duration: 520, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
        );
      }
    }
    playSfx(after > before ? 'milestone' : 'buy');
  };

  const handleBuyUpgrade = (id: UpgradeId) => {
    const prev = stateRef.current;
    const next = buyUpgrade(prev, id);
    if (next === prev) return;
    stateRef.current = next;
    setState(next);
    track('buy_upgrade', {
      id,
      cost: Math.round(prev.essence - next.essence),
      totalEssence: Math.round(next.totalEssence),
      eps: Math.round(next.essencePerSecond * 100) / 100,
    });
    playSfx('upgrade');
  };

  const handleBuyTrail = (id: TrailId) => {
    const prev = stateRef.current;
    const next = buyTrail(prev, id);
    if (next === prev) return;
    stateRef.current = next;
    setState(next);
    track('buy_trail', {
      id,
      level: next.trails[id] ?? 0,
      cost: Math.round(prev.essence - next.essence),
      totalEssence: Math.round(next.totalEssence),
      eps: Math.round(next.essencePerSecond * 100) / 100,
    });
    playSfx('upgrade');
  };

  const autoClickStats = getAutoClickStats(state.upgrades, state.seedUpgrades);

  const toggleSteward = (key: keyof StewardPrefs) => {
    setSteward((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      track('steward_toggle', { option: key, on: next[key] });
      return next;
    });
  };

  const handleSelectCosmetic = (id: CosmeticId) => {
    setCosmetic(sanitizeCosmeticId(id));
  };

  /** Compra uma relíquia permanente com o saldo de Sementes de Luz (não mexe no total/bônus passivo). */
  const handleBuySeedUpgrade = (id: SeedUpgradeId) => {
    const prev = stateRef.current;
    const def = SEED_UPGRADES.find((d) => d.id === id);
    const next = buySeedUpgrade(prev, id);
    if (!def || next === prev) return;
    const cost = getSeedUpgradeCost(def, prev.seedUpgrades[id] ?? 0);
    stateRef.current = next;
    setState(next);
    track('buy_seed_upgrade', {
      id,
      level: next.seedUpgrades[id],
      cost,
      seeds: next.lightSeeds,
      totalSeeds: next.totalLightSeeds,
    });
    playSfx('upgrade');
  };

  /** Resgata uma missão diária concluída (paga sementes; a 3ª do dia paga bônus e rende sequência). */
  const handleClaimMission = (id: MissionMetric) => {
    const prev = stateRef.current;
    const next = claimDailyMission(prev, id, missionDayKey(new Date()));
    if (next === prev) return;
    stateRef.current = next;
    setState(next);
    kickHud();
    track('mission_claim', {
      id,
      reward: next.lightSeeds - prev.lightSeeds,
      streak: next.missionStreak,
      claimedTotal: next.missionsClaimedTotal,
    });
    if (next.missionLastCompleteDay !== prev.missionLastCompleteDay) {
      // completou as 3 missões do dia: bônus + sequência (flash na cena)
      flashScene(
        `Missões do dia completas! +${next.lightSeeds - prev.lightSeeds} Sementes de Luz · sequência de ${next.missionStreak} ${next.missionStreak === 1 ? 'dia' : 'dias'}`,
        3600,
      );
    }
    playSfx('upgrade');
  };

  /** Abre o modal já sincronizado com o dia local (se virou o dia, gera as missões novas antes). */
  const openMissions = () => {
    const prev = stateRef.current;
    const next = ensureDailyMissions(prev, missionDayKey(new Date()));
    if (next !== prev) {
      stateRef.current = next;
      setState(next);
    }
    setMissionsOpen(true);
  };

  /** Executa o Renascer: zera a run, soma sementes, celebra na cena, toca o som e registra telemetria. */
  const performPrestige = () => {
    const prev = stateRef.current;
    const next = prestige(prev);
    if (next === prev) return;
    stateRef.current = next;
    setState(next);
    kickHud();
    track('prestige', {
      gain: next.lightSeeds - prev.lightSeeds,
      seeds: next.lightSeeds,
      count: next.prestigeCount,
      totalBefore: Math.round(prev.totalEssence),
      runTimeSeconds: Math.round(prev.runTimeSeconds),
      playTimeSeconds: Math.round(prev.playTimeSeconds),
    });
    setPrestigeOpen(false);
    setFloaters([]);
    setBursts([]);
    // um orbe ativo não sobrevive ao Renascer (a run é outra; o próximo orbe vem no ritmo normal)
    setWishOrb(null);
    if (wishExpireTimer.current != null) {
      window.clearTimeout(wishExpireTimer.current);
      wishExpireTimer.current = null;
    }
    setHappy(true);
    if (happyTimer.current != null) window.clearTimeout(happyTimer.current);
    happyTimer.current = window.setTimeout(() => setHappy(false), 700);
    // celebração na cena: anéis dourados + "O mundo renasceu!" com as sementes ganhas
    const gainedSeeds = next.lightSeeds - prev.lightSeeds;
    setPrestigeCelebration({ key: Date.now(), seeds: gainedSeeds, count: next.prestigeCount });
    if (prestigeCelebrateTimer.current != null) window.clearTimeout(prestigeCelebrateTimer.current);
    prestigeCelebrateTimer.current = window.setTimeout(() => setPrestigeCelebration(null), 2800);
    playSfx('prestige');
  };

  const handlePrestige = () => performPrestige();

  // Interruptor "Animações e vídeos 3D" (Configurações) e aviso da cena: escolhas explícitas
  // 'on'/'off' vencem o prefers-reduced-motion do sistema; 'auto' (padrão) segue o sistema.
  const handleToggleMotion = () => setMotionPref(nextMotionPref(motionPref, systemReducedMotion));
  const handleEnableMotion = () => setMotionPref('on');

  /** Abre o Álbum de Eras; se há eras novas desde a última visita, marca o postal mais recente como "Novo". */
  const openAlbum = () => {
    const maxEra = clampMaxEraReached(stateRef.current.maxEraReached);
    if (maxEra > clampMaxEraReached(postcardsSeen)) {
      setAlbumNewStage(maxEra);
      setPostcardsSeen(maxEra);
    } else {
      setAlbumNewStage(-1);
    }
    setAlbumOpen(true);
  };


  /** Abre o modal dos Desafios do Jardim. */
  const openChallenges = () => setChallengesOpen(true);

  /** Começa um Desafio do Jardim: reinicia a run atual sem Sementes de Luz (sementes, relíquias e postais ficam). */
  const handleStartChallenge = (id: ChallengeId) => {
    const prev = stateRef.current;
    const next = startChallenge(prev, id);
    if (next === prev) return;
    const def = getChallengeDef(id);
    stateRef.current = next;
    setState(next);
    // limpa efeitos da run anterior (orbe, buffs, flashes, celebração)
    if (wishExpireTimer.current != null) {
      window.clearTimeout(wishExpireTimer.current);
      wishExpireTimer.current = null;
    }
    if (prestigeCelebrateTimer.current != null) {
      window.clearTimeout(prestigeCelebrateTimer.current);
      prestigeCelebrateTimer.current = null;
    }
    setWishOrb(null);
    setPrestigeCelebration(null);
    setSpaceEvent(null);
    setEventFlash(null);
    setEclipseGeom(null);
    setFloaters([]);
    setBursts([]);
    setRipples([]);
    setChallengesOpen(false);
    prevChallengeRef.current = id;
    track('challenge_start', { id, prestigeCount: next.prestigeCount, target: def?.target ?? 0 });
    playSfx('stage');
    flashScene(`Desafio iniciado: ${def?.name ?? id}. ${def?.rule ?? ''}`, 4600);
  };

  /** Abandona o desafio ativo mantendo a run atual (sem bônus). */
  const handleLeaveChallenge = () => {
    const prev = stateRef.current;
    if (!prev.activeChallenge) return;
    const id = prev.activeChallenge;
    const next = leaveChallenge(prev);
    if (next === prev) return;
    stateRef.current = next;
    setState(next);
    prevChallengeRef.current = null;
    track('challenge_abandon', { id, totalEssence: Math.round(next.totalEssence) });
    playSfx('buy');
    flashScene(`Desafio abandonado: ${getChallengeDef(id)?.name ?? id}`, 2800);
  };

  /**
   * Cria um Orbe de Desejo na cena (tipo forçado ou sorteado). Devolve false sem produção ou com
   * a aba escondida — nesses casos o agendador tenta de novo em 15s, sem gastar o orbe.
   */
  const spawnWish = (forced?: WishKind): boolean => {
    if (document.visibilityState === 'hidden') return false;
    // durante um Desafio do Jardim nenhum orbe aparece (o agendador tenta de novo em 15s)
    if (stateRef.current.activeChallenge) return false;
    if (stateRef.current.essencePerSecond <= 0) return false;
    const id = ++wishIdRef.current;
    const kind = forced ?? pickWishKind(Math.random());
    // posição em % da cena: longe do topo (avisos/ranking) e das bordas
    const x = Math.round((12 + Math.random() * 76) * 10) / 10;
    const y = Math.round((27 + Math.random() * 48) * 10) / 10;
    if (wishExpireTimer.current != null) window.clearTimeout(wishExpireTimer.current);
    setWishOrb({ id, kind, x, y, collected: null });
    playSfx('orb');
    const expire = () => {
      // aba escondida: o orbe espera o jogador voltar em vez de escapar sem ninguém ver
      if (document.visibilityState === 'hidden') {
        wishExpireTimer.current = window.setTimeout(expire, 2000);
        return;
      }
      setWishOrb((cur) => (cur && cur.id === id && !cur.collected ? null : cur));
    };
    // vida do orbe: 12s + 2s por nível da Bússola dos Desejos (o estado mais recente manda)
    wishExpireTimer.current = window.setTimeout(expire, getWishLifetimeMs(stateRef.current.seedUpgrades));
    return true;
  };

  /** Coleta o orbe ativo: aplica o desejo, registra telemetria, mostra o "+valor" no local e o flash. */
  const handleCollectWish = () => {
    const orb = wishOrb;
    if (!orb || orb.collected) return;
    const res = collectWish(stateRef.current, orb.kind);
    stateRef.current = res.state;
    setState(res.state);
    kickHud();
    track('wish_collect', {
      kind: res.kind,
      amount: Math.round(res.amount * 100) / 100,
      wish: res.wishesCaught,
      totalEssence: Math.round(res.state.totalEssence),
    });
    if (wishExpireTimer.current != null) {
      window.clearTimeout(wishExpireTimer.current);
      wishExpireTimer.current = null;
    }
    setWishOrb({ ...orb, collected: { pop: res.pop } });
    window.setTimeout(() => setWishOrb((cur) => (cur && cur.id === orb.id ? null : cur)), 650);
    flashScene(res.text, 3400);
    playSfx('wish');
  };

  // Orbes de Desejo: o primeiro por volta de 70s, depois a cada 95–185s. Sem produção (ou com a
  // aba escondida) tenta de novo em 15s, para não gastar o orbe de quem nem começou a produzir.
  useEffect(() => {
    let cancelled = false;
    const schedule = (delay: number) => {
      wishNextTimer.current = window.setTimeout(() => {
        if (cancelled) return;
        const spawned = spawnWish();
        schedule(
          spawned ? getNextWishDelay(Math.random(), stateRef.current.seedUpgrades) : 15_000,
        );
      }, delay);
    };
    schedule(WISH_FIRST_DELAY_MS);
    return () => {
      cancelled = true;
      if (wishNextTimer.current != null) window.clearTimeout(wishNextTimer.current);
    };
    // o agendador lê o estado mais recente por stateRef; roda uma vez ao montar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleJumpSky = (phase: number) => {
    setSkyOffset((prev) => {
      const current = clock + prev;
      const target = phase * DAY_CYCLE_MS;
      const delta = (((target - (current % DAY_CYCLE_MS)) % DAY_CYCLE_MS) + DAY_CYCLE_MS) % DAY_CYCLE_MS;
      return prev + delta;
    });
  };

  const handleReset = () => {
    if (!window.confirm('Apagar todo o progresso e recomeçar o mundo do zero?')) return;
    const prev = stateRef.current;
    track('save_reset', {
      totalBefore: Math.round(prev.totalEssence),
      prestigeCount: prev.prestigeCount,
      lightSeeds: prev.lightSeeds,
    });
    clearSave();
    setSaveBlocked(false);
    setSaveNotice(null);
    const fresh = INITIAL_STATE;
    stateRef.current = fresh;
    setState(fresh);
    setOffline(null);
    setFloaters([]);
    setBursts([]);
    setOrbs([]);
    setAchToasts([]);
    setPrestigeOpen(false);
    setStatsOpen(false);
    setSeedShopOpen(false);
    setMissionsOpen(false);
    setAlbumOpen(false);
    setChallengesOpen(false);
    setAboutOpen(false);
    setSpaceEvent(null);
    setEventFlash(null);
    setContractFlash(null);
    setWishOrb(null);
    setPrestigeCelebration(null);
    if (eventFlashTimer.current != null) window.clearTimeout(eventFlashTimer.current);
    if (contractFlashTimer.current != null) window.clearTimeout(contractFlashTimer.current);
    if (wishExpireTimer.current != null) window.clearTimeout(wishExpireTimer.current);
    if (prestigeCelebrateTimer.current != null) window.clearTimeout(prestigeCelebrateTimer.current);
    prevAchievementsRef.current = fresh.achievements;
    prevContractsRef.current = fresh.contractsDone;
    prevChallengeRef.current = null;
    setNoveltySeen(emptyNoveltySeen());
    setNoveltyHighlight(emptyNoveltySeen());
    setPostcardsSeen(0);
    setAlbumNewStage(-1);
    setRipples([]);
    saveGame(fresh);
  };

  const handleNameSubmit = async (rawName: string) => {
    if (nameSubmitting) return;
    const validation = validatePlayerName(rawName);
    if (!validation.ok) {
      setNameError(LEADERBOARD_NAME_ERRORS[validation.error]);
      return;
    }
    setNameSubmitting(true);
    setNameError(null);
    const result = await submitLeaderboardScore({
      playerId: lbPlayerId,
      name: validation.name,
      ...buildLeaderboardScore(stateRef.current),
    });
    setNameSubmitting(false);

    if (result.ok) {
      savePlayerName(validation.name);
      clearSkippedNamePrompt();
      setPlayerName(validation.name);
      setLeaderboard(result.view);
      setLbUnavailable(false);
      setNameModal(null);
      setNameError(null);
      return;
    }
    if (result.error === 'name_taken') {
      setNameError('Esse nome já está em uso. Escolha outro.');
      return;
    }
    if (result.error === 'invalid_name' || result.error === 'name_too_short') {
      setNameError(
        result.error === 'name_too_short'
          ? LEADERBOARD_NAME_ERRORS.too_short
          : LEADERBOARD_NAME_ERRORS.empty,
      );
      return;
    }
    if (result.error === 'invalid_player' || result.error === 'invalid_payload') {
      setNameError('Não foi possível entrar no ranking agora. Tente de novo.');
      return;
    }
    // rede/servidor fora: guarda o nome localmente; a pontuação sobe quando o servidor responder
    savePlayerName(validation.name);
    clearSkippedNamePrompt();
    setPlayerName(validation.name);
    setLbUnavailable(true);
    setNameModal(null);
    setNameError(null);
  };

  const handleNameSkip = () => {
    if (nameModal === 'first' && !playerName) skipNamePrompt();
    setNameModal(null);
    setNameError(null);
  };

  const openNameModal = () => {
    setNameError(null);
    setNameModal(playerName ? 'edit' : 'first');
  };

  const toggleLeaderboard = () => {
    setLbCollapsed((prev) => {
      const next = !prev;
      saveLeaderboardCollapsed(next);
      return next;
    });
  };

  const triggerSpaceEvent = (type?: SpaceEventKind, dir?: 'left' | 'right') => {
    // Durante um Desafio do Jardim nenhum evento cósmico acontece (regra do "Céu Limpo" e foco geral):
    // re-agenda a checagem para 30s e volta ao normal assim que o desafio terminar.
    if (stateRef.current.activeChallenge) {
      eventTimers.current.push(window.setTimeout(() => triggerSpaceEvent(), 30_000));
      return;
    }
    const eraLevelNow = getWorldStage(stateRef.current.totalEssence).level;
    const kind = type ?? pickSpaceEventKind(Math.random(), eraLevelNow);
    const direction: 'left' | 'right' = dir ?? (Math.random() < 0.5 ? 'left' : 'right');

    // Efeito mecânico do evento (buff de produção ou ganho imediato) + estatística.
    const prev = stateRef.current;
    const next = applySpaceEvent(prev, kind);
    stateRef.current = next;
    setState(next);
    track('space_event', {
      kind,
      totalEssence: Math.round(next.totalEssence),
      eventsSeen: next.eventsSeen,
    });
    if (kind === 'shooting') {
      const bonus = prev.essencePerSecond * SHOOTING_STAR_BONUS_SECONDS;
      flashScene(`Desejo realizado: +${formatNumber(bonus)} essência`);
    }
    if (kind === 'comet') {
      const seeds = Math.max(0, next.lightSeeds - prev.lightSeeds);
      flashScene(`Cometa de sementes: +${seeds} ${seeds === 1 ? 'Semente de Luz' : 'Sementes de Luz'}`);
    }
    if (kind === 'supernova') {
      const bonus = prev.essencePerSecond * SUPERNOVA_BONUS_SECONDS;
      flashScene(`Supernova: +${formatNumber(bonus)} de essência`);
    }

    eventTimers.current.forEach((t) => window.clearTimeout(t));
    eventTimers.current = [];

    // Eclipse: a PRÓPRIA lua que orbita o planeta vai na frente do sol.
    // Medimos onde ela está agora e onde o sol está para animar o voo (e o quanto crescer para cobri-lo).
    if (kind === 'eclipse') {
      const sunRect = document.querySelector('.scene-sun')?.getBoundingClientRect();
      const moonRect = document.querySelector('.orbit-moon')?.getBoundingClientRect();
      if (sunRect && moonRect && moonRect.width > 0) {
        setEclipseGeom({
          dx: Math.round(sunRect.left + sunRect.width / 2 - (moonRect.left + moonRect.width / 2)),
          dy: Math.round(sunRect.top + sunRect.height / 2 - (moonRect.top + moonRect.height / 2)),
          scale: Math.round((sunRect.width / moonRect.width) * 1.06 * 100) / 100,
        });
      } else {
        setEclipseGeom(null);
      }
    }

    const id = ++eventIdRef.current;
    setSpaceEvent({ type: kind, id, dir: direction });
    eventTimers.current.push(
      window.setTimeout(() => setSpaceEvent(null), SPACE_EVENT_DURATION[kind]),
    );
    eventTimers.current.push(
      window.setTimeout(() => triggerSpaceEvent(), getNextSpaceEventDelay(Math.random())),
    );
  };

  // Eventos espaciais ocasionais: primeiro por volta de 45s, depois a cada 2–4 min.
  useEffect(() => {
    eventTimers.current.push(
      window.setTimeout(() => triggerSpaceEvent(), SPACE_EVENT_FIRST_DELAY_MS),
    );
    return () => {
      eventTimers.current.forEach((t) => window.clearTimeout(t));
      eventTimers.current = [];
      if (eventFlashTimer.current != null) window.clearTimeout(eventFlashTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ciclo dia/noite: a cena usa a fase contínua (terminador do planeta) e a
  // janela de close-up recebe a fase em passos de ~0,7s para não re-renderizar o SVG a 60fps.
  const sky = getSkyState(clock + skyOffset);
  const skyPhaseStep = Math.round(sky.phase * 180) / 180;
  const comboStacks = state.clickComboTime > 0 ? state.clickCombo : 0;
  const comboMax = getClickComboMax(state.upgrades, state.trails, state.seedUpgrades);
  const clickGain = getClickGain(state);
  const comboMultiplier = getClickComboMultiplier(state);
  // cosméticos: o escolhido só vale se estiver desbloqueado pelo progresso vitalício
  const equippedCosmetic = resolveEquippedCosmetic(cosmetic, state);
  const unlockedCosmeticIds = getUnlockedCosmetics(state).map((c) => c.id);

  // Transição de estágio: dispara a "onda de vida" + aviso quando o mundo evolui
  useEffect(() => {
    const prev = prevStageRef.current;
    if (prev != null && stage.level > prev) {
      setStageUp({ level: stage.level, key: Date.now() });
      prevStageRef.current = stage.level;
      track('stage_up', {
        level: stage.level,
        name: stage.name,
        totalEssence: Math.round(stateRef.current.totalEssence),
        playTimeSeconds: Math.round(stateRef.current.playTimeSeconds),
      });
      playSfx('stage');
      const timer = window.setTimeout(() => setStageUp(null), 3400);
      return () => window.clearTimeout(timer);
    }
    prevStageRef.current = stage.level;
  }, [stage.level, stage.name]);

  const reactionClass = spaceEvent
    ? spaceEvent.type === 'eclipse' || spaceEvent.type === 'aurora' || spaceEvent.type === 'supernova'
      ? 'look-up'
      : spaceEvent.dir === 'left'
        ? 'look-right'
        : 'look-left'
    : '';

  const affordableGenerators = GENERATORS.filter(
    (def) =>
      isGeneratorUnlocked(state.totalEssence, def) &&
      state.essence >= getGeneratorCost(def, state.generators[def.id] ?? 0),
  ).length;
  const affordableUpgrades = UPGRADES.filter((def) => canBuyUpgrade(state, def)).length;
  const affordableTrails = TRAILS.filter((def) => canBuyTrail(state, def)).length;
  // ---- organização por eras ----
  const eraTheme = getEraTheme(stage.level);
  // formas ativas das construções/animais (vila, oficina, templo, pássaros, árvores)
  const villageForm = getGeneratorForm(state.upgrades, 'village');
  const workshopForm = getGeneratorForm(state.upgrades, 'workshop');
  const templeForm = getGeneratorForm(state.upgrades, 'temple');
  const birdForm = getGeneratorForm(state.upgrades, 'bird');
  const treeForm = getGeneratorForm(state.upgrades, 'tree');
  // a loja só mostra o que a era atual já liberou: geradores, upgrades e trilhas de eras futuras
  // ficam invisíveis (nada de "Desbloqueia em") até a era deles chegar — aí entram como "Novo".
  const visibleGenerators = GENERATORS.filter((def) => def.minStage <= stage.level);
  // ordena por era e, dentro dela, por custo (a ordem de UPGRADES intercala eras: fertilizante 750 é era 1
  // no meio de upgrades da era 0) — assim os grupos por era são únicos e contíguos na aba
  const visibleUpgrades = UPGRADES.filter((def) => getUpgradeUnlockStage(def) <= stage.level)
    .map((def, index) => ({ def, index, era: getUpgradeUnlockStage(def) }))
    .sort((a, b) => a.era - b.era || a.def.cost - b.def.cost || a.index - b.index)
    .map((entry) => entry.def);
  const visibleTrails = TRAILS.filter((def) => def.minStage <= stage.level)
    .map((def, index) => ({ def, index }))
    .sort((a, b) => a.def.minStage - b.def.minStage || a.index - b.index)
    .map((entry) => entry.def);
  const generatorGroups = groupByEra(visibleGenerators, (def) => def.minStage);
  const upgradeGroups = groupByEra(visibleUpgrades, getUpgradeUnlockStage);
  const trailGroups = groupByEra(visibleTrails, (def) => def.minStage);
  // Novidades por aba: o que já está liberado/desbloqueado e ainda não foi visto desde o último clique.
  // O selo numérico da aba mostra essa contagem e some quando o jogador clica na aba.
  const newNovelties = getNewNoveltyIds(state, noveltySeen);
  const newCounts = countNovelties(newNovelties);
  const highlight = noveltyHighlight;
  const openShopTab = (tab: ShopTab) => {
    setShopTab(tab);
    const fresh = newNovelties[tab];
    setNoveltyHighlight((prev) => ({ ...prev, [tab]: [...fresh] }));
    if (fresh.length > 0) {
      setNoveltySeen((prev) => markNoveltySeen(prev, tab, fresh));
    }
  };
  const nextGoal = getNextGoal(state);
  const offlineCapLabel = formatOfflineCap(
    getOfflineCapSeconds(state.upgrades, state.trails, state.seedUpgrades),
  );
  const trailLevelsOwned = countTrailLevels(state.trails);
  const prestigeGain = getPrestigeGain(state.totalEssence, state.prestigeCount, state.seedUpgrades);
  const prestigeRequirement = getPrestigeRequirement(state.prestigeCount, state.seedUpgrades);
  const canPrestigeNow = canPrestige(state);
  // Loja das Sementes: botão no HUD (contador de sementes) aparece depois do 1º Renascer ou
  // assim que houver qualquer semente; o destaque conta relíquias que dá para comprar agora.
  const lifetimeSeeds = getLifetimeSeeds(state);
  const seedsWalletUnlocked =
    state.prestigeCount > 0 || state.lightSeeds > 0 || state.totalLightSeeds > 0;
  const affordableSeedUpgrades = SEED_UPGRADES.filter((def) => canBuySeedUpgrade(state, def)).length;
  const missionsReady = state.missions.filter((m) => canClaimMission(state, m)).length;
  const missionsClaimedToday = state.missions.filter((m) => m.claimed).length;
  // mecânicas novas: Contratos Cósmicos (após o 1º Renascer), Mordomo Estelar (era 6) e Toque automático (era 7)
  const contractsUnlocked = isContractsUnlocked(state);
  const activeContract = getActiveContract(state);
  const stewardUnlocked = isStewardUnlocked(stage.level);
  const autoClickUnlocked = isAutoClickUnlocked(stage.level);

  // Objetivo mudou (compra, estágio, Renascer...): registra a transição para o funil de telemetria
  useEffect(() => {
    const previous = goalRef.current;
    const current = { id: nextGoal.id, ready: nextGoal.ready };
    goalRef.current = current;
    if (previous.id !== current.id) {
      track('goal_change', {
        from: previous.id,
        fromReady: previous.ready,
        to: current.id,
        toReady: current.ready,
        totalEssence: Math.round(stateRef.current.totalEssence),
        playTimeSeconds: Math.round(stateRef.current.playTimeSeconds),
      });
    }
  }, [nextGoal.id, nextGoal.ready]);

  // tudo que aparece no planeta vem do que o jogador já conquistou
  const ownedRain = state.generators.rain ?? 0;
  const ownedSeed = state.generators.seed ?? 0;
  const ownedTree = state.generators.tree ?? 0;
  const ownedBird = state.generators.bird ?? 0;
  const ownedVillage = state.generators.village ?? 0;
  const ownedWorkshop = state.generators.workshop ?? 0;
  const ownedTemple = state.generators.temple ?? 0;
  const ownedObservatory = state.generators.observatory ?? 0;
  const ownedFountain = state.generators.fountain ?? 0;
  const ownedPortal = state.generators.portal ?? 0;
  const ownedRocket = state.generators.rocket ?? 0;
  const ownedStation = state.generators.station ?? 0;
  const ownedBeacon = state.generators.beacon ?? 0;
  const ownedForge = state.generators.forge ?? 0;
  const ownedDyson = state.generators.dyson ?? 0;
  const ownedSingularity = state.generators.singularity ?? 0;
  const ownedQuasar = state.generators.quasar ?? 0;
  const ownedNebula = state.generators.nebula ?? 0;
  const ownedInfinity = state.generators.infinity ?? 0;
  const ownedDream = state.generators.dream ?? 0;
  const ownedStarlight = state.generators.starlight ?? 0;
  const ownedHeart = state.generators.heart ?? 0;
  const hutCount = Math.min(3, ownedVillage);
  const villageTier = getVillageTier(ownedVillage);
  const forestLevel = getForestLevel(ownedTree);
  const bridgeBuilt = hasBridge(ownedVillage);
  const boatBuilt = hasBoat(ownedVillage);
  const hasRain = ownedRain > 0;
  const raindrops = Math.min(8, ownedRain + (state.upgrades.cloud ? 3 : 0));
  const sproutCount = Math.min(4, ownedSeed);
  const treeCount = Math.min(4, ownedTree);
  const treeBoost = getTreeBoost(ownedTree);
  const flowerCount = getFlowerCount(ownedSeed, state.upgrades.fertilizer, stage.level);
  const birdCount = getBirdCount(ownedBird);
  const unlockedPostcards = countUnlockedPostcards(state.maxEraReached);
  const newPostcards = Math.max(
    0,
    clampMaxEraReached(state.maxEraReached) - clampMaxEraReached(postcardsSeen),
  );
  const challengesUnlocked = isChallengeUnlocked(state.prestigeCount);
  const activeChallengeDef = state.activeChallenge ? getChallengeDef(state.activeChallenge) : undefined;
  const challengesDoneCount = countCompletedChallenges(state.challengesDone);
  const essenceText = abbreviate ? formatNumber(state.essence) : formatFullNumber(state.essence);
  const essenceFontSize =
    !abbreviate && essenceText.length > 9
      ? `min(${Math.max(16, 40 - (essenceText.length - 9) * 2)}px, 7.2vw)`
      : undefined;

  return (
    <div className="game">
      <header className="hud">
        <button
          type="button"
          className="hud-brand"
          onClick={() => setAboutOpen(true)}
          title="Sobre o World Bloom Idle (mascote 3D e créditos)"
          aria-label="Sobre o World Bloom Idle"
        >
          <span className="brand-orb" aria-hidden="true">
            <img src={brandOrb} alt="" draggable={false} />
          </span>
          <span className="brand-text">
            <span className="brand-name">World Bloom</span>
            <span className="brand-sub">Idle</span>
          </span>
        </button>

        <div className="hud-resource hud-kick" key={`hud-${hudKick}`}>
          <span className="resource-icon" aria-hidden="true"><Icon name="leaf" size={26} /></span>
          <span
            className="resource-value"
            style={essenceFontSize ? { fontSize: essenceFontSize } : undefined}
            title={`${formatNumberName(state.essence)} de essência (taxa: ${formatNumberName(state.essencePerSecond)}/s)`}
          >
            {essenceText}
          </span>
          <span className="resource-rate">+{formatRate(state.essencePerSecond)}/s</span>
        </div>

        <div className="hud-side">
          {challengesUnlocked && (
            <button
              type="button"
              className={`hud-icon-btn challenges-btn${state.activeChallenge ? ' has-active' : ''}`}
              onClick={openChallenges}
              aria-label={`Desafios do Jardim: ${challengesDoneCount} de ${CHALLENGES.length} concluídos${activeChallengeDef ? ` — em andamento: ${activeChallengeDef.name}` : ''}`}
              title={`Desafios do Jardim — ${challengesDoneCount}/${CHALLENGES.length} concluídos${activeChallengeDef ? ` · em andamento: ${activeChallengeDef.name}` : ''}`}
            >
              <Icon name="challenge" size={18} />
              {!state.activeChallenge && challengesDoneCount < CHALLENGES.length && (
                <span className="hud-dot" aria-hidden="true">
                  {CHALLENGES.length - challengesDoneCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            className={`hud-icon-btn album-btn${newPostcards > 0 ? ' has-new' : ''}`}
            onClick={openAlbum}
            aria-label={`Álbum de Eras: ${unlockedPostcards} de 10 postais registrados${newPostcards > 0 ? `, ${newPostcards} novo${newPostcards === 1 ? '' : 's'}` : ''}`}
            title={`Álbum de Eras — ${unlockedPostcards}/10 postais 3D das eras que você alcançou${newPostcards > 0 ? ` · ${newPostcards} novo${newPostcards === 1 ? '' : 's'}` : ''}`}
          >
            <Icon name="album" size={18} />
            {newPostcards > 0 && (
              <span className="hud-dot" aria-hidden="true">
                {newPostcards}
              </span>
            )}
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setWardrobeOpen(true)}
            aria-label="Guarda-roupa do mundo"
            title="Guarda-roupa: cosméticos do planeta (chapéu, coroa, óculos...)"
          >
            <Icon name="hanger" size={18} />
          </button>
          <SettingsMenu
            abbreviate={abbreviate}
            onToggleAbbreviate={() => setAbbreviate((v) => !v)}
            reducedMotion={prefersReducedMotion}
            systemReducedMotion={systemReducedMotion}
            onToggleMotion={handleToggleMotion}
            muted={muted}
            onToggleMuted={() => setMuted((m) => !m)}
            music={music}
            onToggleMusic={() => setMusic((m) => !m)}
            canInstall={installPrompt !== null}
            onInstall={handleInstall}
            volume={volume}
            onVolumeChange={setVolume}
            shareStats={shareStats}
            onToggleShareStats={() => {
              const next = !shareStats;
              setShareStats(next);
              setTelemetryEnabled(next);
            }}
          />
          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setStatsOpen(true)}
            aria-label="Estatísticas do mundo"
            title="Estatísticas do mundo"
          >
            <Icon name="chart" size={18} />
          </button>
          <button
            type="button"
            className={`hud-icon-btn missions-btn${missionsReady > 0 ? ' has-reward' : ''}`}
            onClick={openMissions}
            aria-label={`Missões do dia: ${missionsClaimedToday}/3 resgatadas hoje${missionsReady > 0 ? `, ${missionsReady} para resgatar` : ''}`}
            title={`Missões do Dia — ${missionsClaimedToday}/3 resgatadas hoje${missionsReady > 0 ? ` · ${missionsReady} ${missionsReady === 1 ? 'recompensa esperando' : 'recompensas esperando'}` : ''}${state.missionStreak > 0 ? ` · sequência de ${state.missionStreak} ${state.missionStreak === 1 ? 'dia' : 'dias'}` : ''}`}
          >
            <Icon name="calendar" size={18} />
            {missionsReady > 0 && (
              <span className="hud-dot" aria-hidden="true">
                {missionsReady}
              </span>
            )}
          </button>
          {seedsWalletUnlocked && (
            <button
              type="button"
              className={`hud-chip seeds-chip${affordableSeedUpgrades > 0 ? ' has-offer' : ''}`}
              onClick={() => setSeedShopOpen(true)}
              aria-label={`Sementes de Luz: ${state.lightSeeds} disponíveis. Abrir a Loja das Sementes`}
              title={`${state.lightSeeds} Sementes de Luz disponíveis · ${lifetimeSeeds} ganhas no total (+${lifetimeSeeds * Math.round(PRESTIGE_SEED_BONUS * 100)}% de produção para sempre). Abrir a Loja das Sementes${
                affordableSeedUpgrades > 0
                  ? ` — ${affordableSeedUpgrades} ${affordableSeedUpgrades === 1 ? 'relíquia disponível' : 'relíquias disponíveis'} agora`
                  : ''
              }`}
            >
              <Icon name="seed" size={16} /> {state.lightSeeds}
              {affordableSeedUpgrades > 0 && (
                <span className="seeds-dot" aria-hidden="true">
                  {affordableSeedUpgrades}
                </span>
              )}
            </button>
          )}
          {canPrestigeNow && (
            <button
              type="button"
              className="hud-chip prestige-btn"
              onClick={() => setPrestigeOpen(true)}
              title={`Renascer o mundo e ganhar ${prestigeGain} semente(s) de luz`}
            >
              <Icon name="moon" size={16} /> Renascer
            </button>
          )}
          <span
            className={`hud-chip stage-chip stage-chip-${stage.level}`}
            title={`Era ${stage.level} · ${stage.name} · ${eraTheme}`}
          >
            <Icon name="planet" size={16} /> {stage.name}
          </span>
        </div>
      </header>

      <main className="stage">
        <section
          className="world-scene"
          ref={sceneRef}
          aria-label="Mundo"
          style={
            {
              '--sky-night': sky.night.toFixed(3),
              '--sky-daylight': sky.daylight.toFixed(3),
              '--eclipse-dx': `${eclipseGeom?.dx ?? 0}px`,
              '--eclipse-dy': `${eclipseGeom?.dy ?? 0}px`,
              '--eclipse-moon-scale': eclipseGeom ? String(eclipseGeom.scale) : '2.2',
            } as React.CSSProperties
          }
        >
          {prefersReducedMotion ? (
            <img className="scene-art" src={sceneSky} alt="" aria-hidden="true" draggable={false} />
          ) : (
            <video
              ref={sceneVideoRef}
              className="scene-art"
              poster={sceneSky}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              tabIndex={-1}
              aria-hidden="true"
            >
              <source src={sceneLoopWebm} type="video/webm" />
              <source src={sceneLoopMp4} type="video/mp4" />
            </video>
          )}
          <span className="scene-climate" aria-hidden="true" />
          <span className="scene-wisp w1" aria-hidden="true" />
          <span className="scene-wisp w2" aria-hidden="true" />
          <span className="scene-wisp w3" aria-hidden="true" />
          <span className="space-nebula neb-a" aria-hidden="true" />
          <span className="space-nebula neb-b" aria-hidden="true" />
          <span className="space-swirl" aria-hidden="true" />
          <span className="space-nebula neb-c" aria-hidden="true" />
          <span className="scene-sun" aria-hidden="true" />
          <span className="scene-mini-planet mp-a" aria-hidden="true" />
          <span className="scene-mini-planet mp-b" aria-hidden="true" />
          <span className="scene-stars" aria-hidden="true">
            {STARS.map((s, i) => (
              <i
                key={i}
                style={{
                  left: s.left,
                  top: s.top,
                  width: s.size,
                  height: s.size,
                  animationDelay: s.delay,
                }}
              />
            ))}
          </span>
          <span className="bg-shooting bg-shoot-a" aria-hidden="true" />
          <span className="bg-shooting bg-shoot-b" aria-hidden="true" />
          <span className="bg-shooting bg-shoot-c" aria-hidden="true" />

          <div className="scene-notices">
            {updateAvailable && (
              <button
                type="button"
                className="update-notice"
                onClick={() => window.location.reload()}
                title="Recarregar com a versão nova (F5) — seu progresso é salvo antes"
              >
                <span className="update-icon" aria-hidden="true">
                  <Icon name="refresh" size={15} />
                </span>
                <span>Nova versão disponível</span>
                <strong>Atualizar (F5)</strong>
              </button>
            )}

            {prefersReducedMotion && systemReducedMotion && motionPref === 'auto' && (
              <button
                type="button"
                className="motion-notice"
                onClick={handleEnableMotion}
                title="Seu sistema pede menos movimento, então o jogo pausou as animações e vídeos 3D. Clique para ativar só no jogo."
              >
                <span className="motion-notice-icon" aria-hidden="true">
                  <Icon name="sparkle" size={15} />
                </span>
                <span>Animações desligadas pelo sistema</span>
                <strong>Ativar animações</strong>
              </button>
            )}

            {offline && (
              <OfflineCard
                key={`${offline.seconds}:${offline.gained}`}
                seconds={offline.seconds}
                gained={offline.gained}
                capped={offline.capped}
                capLabel={formatOfflineCap(offline.capSeconds)}
                reducedMotion={prefersReducedMotion}
                onClose={() => setOffline(null)}
              />
            )}

            {saveNotice && (
              <div
                className={`offline-card save-notice${saveNotice === 'blocked' ? ' is-blocked' : ''}`}
                role={saveNotice === 'blocked' ? 'alert' : 'status'}
              >
                <span className="offline-icon" aria-hidden="true">
                  <Icon name={saveNotice === 'blocked' ? 'moon' : 'sparkle'} size={24} />
                </span>
                <div className="offline-text">
                  <strong>{saveNotice === 'blocked' ? 'Save de uma versão mais nova' : 'Backup recuperado'}</strong>
                  <p>
                    {saveNotice === 'blocked'
                      ? 'Este save foi criado por uma versão mais nova do jogo. Nada foi carregado nem sobrescrito — abra o jogo atualizado para continuar de onde parou.'
                      : 'O save principal estava corrompido. Recuperamos o backup automático mais recente e seu progresso foi preservado.'}
                  </p>
                </div>
                <button
                  type="button"
                  className="offline-close"
                  onClick={() => setSaveNotice(null)}
                  aria-label="Fechar aviso do save"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          <Leaderboard
            view={leaderboard}
            playerId={lbPlayerId}
            playerName={playerName}
            collapsed={lbCollapsed}
            unavailable={lbUnavailable}
            onToggleCollapse={toggleLeaderboard}
            onJoin={openNameModal}
          />

          {stageUp && (
            <div className="stage-toast" key={stageUp.key} role="status">
              {getPostcardImage(stageUp.level) ? (
                <img
                  className="stage-toast-card"
                  src={getPostcardImage(stageUp.level)}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                />
              ) : (
                <Icon name="sparkle" size={18} />
              )}
              <span className="stage-toast-text">
                O mundo evoluiu: <strong>{stage.name}</strong>
                {STAGE_UNLOCK_NOTES[stageUp.level] && (
                  <small>{STAGE_UNLOCK_NOTES[stageUp.level]}</small>
                )}
              </span>
            </div>
          )}

          {/* eventos espaciais ocasionais + avisos de contrato cósmico */}
          {(state.buffTime > 0 && state.buffKind) || eventFlash || contractFlash ? (
            <div className="scene-badges" aria-live="polite">
              {state.buffTime > 0 && state.buffKind && (
                <span className={`buff-badge buff-${state.buffKind}`}>
                  <Icon name={state.buffKind === 'eclipse' ? 'moon' : 'sparkle'} size={16} />
                  <span>
                    <strong>{getActiveBuffLabel(state.buffKind)}</strong> x{formatRate(state.buffMult)} ·{' '}
                    {Math.ceil(state.buffTime)}s
                  </span>
                </span>
              )}
              {eventFlash && (
                <span className="event-flash" key={eventFlash.id}>
                  <Icon name="sparkle" size={16} /> {eventFlash.text}
                </span>
              )}
              {contractFlash && (
                <span className="event-flash contract-flash" key={`contract-${contractFlash.id}`}>
                  <Icon name="trophy" size={16} /> {contractFlash.text}
                </span>
              )}
            </div>
          ) : null}

          {spaceEvent?.type === 'eclipse' && (
            <span className="sky-eclipse" key={`dim-${spaceEvent.id}`} aria-hidden="true" />
          )}
          {spaceEvent?.type === 'eclipse' && (
            <span className="eclipse" key={`eclipse-${spaceEvent.id}`} aria-hidden="true">
              {/* sem sol/lua duplicados: a coroa aparece em volta da lua que orbita o planeta */}
              <span className="eclipse-corona" />
            </span>
          )}
          {spaceEvent?.type === 'aurora' && (
            <span className="sky-aurora" key={`aurora-${spaceEvent.id}`} aria-hidden="true">
              <i /><i /><i />
            </span>
          )}
          {spaceEvent?.type === 'comet' && (
            <span className="sky-comet-layer" key={`comet-${spaceEvent.id}`} aria-hidden="true">
              <span className={`sky-comet ${spaceEvent.dir === 'right' ? 'rev' : ''}`} />
            </span>
          )}
          {spaceEvent?.type === 'supernova' && (
            <span className="sky-supernova" key={`supernova-${spaceEvent.id}`} aria-hidden="true">
              <i className="sn-core" /><i className="sn-ring r1" /><i className="sn-ring r2" /><i className="sn-ring r3" />
            </span>
          )}
          {(spaceEvent?.type === 'meteor' || spaceEvent?.type === 'shooting') && (
            <span className="meteor-layer" key={`meteor-${spaceEvent.id}`} aria-hidden="true">
              {spaceEvent.type === 'meteor' ? (
                <span
                  className={`meteor big ${spaceEvent.dir === 'right' ? 'rev' : ''}`}
                  style={meteorStyle(spaceEvent.dir, METEOR_BIG)}
                />
              ) : (
                METEOR_SHOWER.map((m, i) => (
                  <span
                    key={i}
                    className={`meteor small ${spaceEvent.dir === 'right' ? 'rev' : ''}`}
                    style={meteorStyle(spaceEvent.dir, m)}
                  />
                ))
              )}
            </span>
          )}

          <div className="scene-stage">
            <button
              className={`world-button ${!state.hasClicked ? 'is-new' : ''}`}
              onClick={handleGenerate}
              aria-label="Gerar essência"
            >
              <span
                className={`planet planet-stage-${stage.level} ${happy ? 'is-happy' : ''} ${reactionClass} ${comboStacks > 0 ? 'has-pulse' : ''}`}
                style={{ '--night-angle': `${(sky.phase * 360).toFixed(1)}deg` } as React.CSSProperties}
              >
                <PlanetVisual
                  stageLevel={stage.level}
                  showTapRing={!state.hasClicked}
                  hasRain={hasRain}
                  heavyRain={state.upgrades.cloud}
                  raindrops={raindrops}
                  sproutCount={sproutCount}
                  treeCount={treeCount}
                  treeBoost={treeBoost}
                  flowerCount={flowerCount}
                  birdCount={birdCount}
                  song={state.upgrades.song}
                  touch={state.upgrades.touch}
                  bloomKey={stageUp?.key ?? 0}
                  hutCount={hutCount}
                  villageTier={villageTier}
                  forestLevel={forestLevel}
                  cosmetic={equippedCosmetic}
                  hasObservatory={ownedObservatory > 0}
                  hasFountain={ownedFountain > 0}
                  hasPortal={ownedPortal > 0}
                  hasBeacon={ownedBeacon > 0}
                  hasRocket={ownedRocket > 0}
                  hasStation={ownedStation > 0}
                  hasForge={ownedForge > 0}
                  hasDyson={ownedDyson > 0}
                  hasSingularity={ownedSingularity > 0}
                  hasQuasar={ownedQuasar > 0}
                  hasNebula={ownedNebula > 0}
                  hasInfinity={ownedInfinity > 0}
                  hasDream={ownedDream > 0}
                  hasStarlight={ownedStarlight > 0}
                  hasHeart={ownedHeart > 0}
                  villageForm={villageForm.form}
                  birdForm={birdForm.form}
                  treeForm={treeForm.form}
                />

                {ripples.map((r) => (
                  <span key={r.id} className="tap-ripple" style={{ left: r.x, top: r.y }} aria-hidden="true" />
                ))}

                {floaters.map((f) => (
                  <span key={f.id} className="floater" style={{ left: f.x, top: f.y }}>
                    +{formatNumber(f.value)}
                  </span>
                ))}

                {bursts.map((b) => (
                  <span key={b.id} className="burst" style={{ left: b.x, top: b.y }}>
                    {b.parts.map((p, i) => (
                      <span
                        key={i}
                        className="burst-dot"
                        style={
                          {
                            width: p.size,
                            height: p.size,
                            background: p.color,
                            animationDelay: `${p.delay}ms`,
                            '--dx': `${p.dx}px`,
                            '--dy': `${p.dy}px`,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </span>
                ))}
              </span>
              {/* a mesma lua que orbita o planeta (e que sai da órbita no eclipse) */}
              <span
                className={`moon-flight${spaceEvent?.type === 'eclipse' ? ' is-eclipsing' : ''}`}
                aria-hidden="true"
              >
                <span className="moon-orbit">
                  <span className="orbit-moon">
                    <i className="moon-face" />
                  </span>
                </span>
              </span>
            </button>

            <div className="tip-slot">
              {!state.hasClicked ? (
                <p className="world-tip">
                  <span className="tip-hand" aria-hidden="true"><Icon name="pointer" size={18} /></span>
                  Clique no mundo para gerar essência
                </p>
              ) : (
                <div className={`click-meter ${comboStacks > 0 ? 'is-hot' : ''}`}>
                  <span className="click-meter-value">
                    <Icon name="pointer" size={13} /> +{formatRate(clickGain)} por clique
                  </span>
                  <span className="pulse-pips" aria-hidden="true">
                    {Array.from({ length: comboMax }, (_, i) => (
                      <i key={i} className={i < comboStacks ? 'on' : ''} />
                    ))}
                  </span>
                  <span className="pulse-label">
                    {comboStacks > 0 ? `Pulso x${formatRate(comboMultiplier)}` : 'Clique rápido = Pulso'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {wishOrb && (
            <Fragment key={wishOrb.id}>
              <span
                className={`wish-fx${wishOrb.collected ? ' is-collected' : ''}`}
                style={{ left: `${wishOrb.x}%`, top: `${wishOrb.y}%` }}
                aria-hidden="true"
              >
                {prefersReducedMotion ? (
                  <img className="wish-media" src={orbPoster} alt="" draggable={false} />
                ) : (
                  <video
                    ref={orbVideoRef}
                    className="wish-media"
                    poster={orbPoster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    tabIndex={-1}
                  >
                    <source src={orbLoopWebm} type="video/webm" />
                    <source src={orbLoopMp4} type="video/mp4" />
                  </video>
                )}
              </span>
              <button
                type="button"
                className={`wish-orb${wishOrb.collected ? ' is-collected' : ''}`}
                style={{ left: `${wishOrb.x}%`, top: `${wishOrb.y}%` }}
                onClick={handleCollectWish}
                disabled={wishOrb.collected != null}
                aria-label="Orbe de Desejo — clique para realizar um desejo!"
                title="Orbe de Desejo: clique rápido! Pode dar essência, Frenesi de produção ou Sementes de Luz."
              >
                <span className="wish-halo" aria-hidden="true" />
                {wishOrb.collected && (
                  <span className="wish-pop" aria-hidden="true">
                    {wishOrb.collected.pop}
                  </span>
                )}
              </button>
            </Fragment>
          )}

          {prestigeCelebration && (
            <div className="prestige-celebrate" key={prestigeCelebration.key} role="status" aria-live="polite">
              <span className="pc-ring r1" aria-hidden="true" />
              <span className="pc-ring r2" aria-hidden="true" />
              <span className="pc-ring r3" aria-hidden="true" />
              <span className="pc-core" aria-hidden="true">
                {prefersReducedMotion ? (
                  <img className="pc-media" src={mascotHappyPoster} alt="" draggable={false} />
                ) : (
                  <video
                    ref={prestigeVideoRef}
                    className="pc-media"
                    poster={mascotHappyPoster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    tabIndex={-1}
                  >
                    <source src={mascotHappyWebm} type="video/webm" />
                    <source src={mascotHappyMp4} type="video/mp4" />
                  </video>
                )}
              </span>
              <strong className="pc-title">O mundo renasceu!</strong>
              <span className="pc-seeds">
                +{prestigeCelebration.seeds} {prestigeCelebration.seeds === 1 ? 'Semente de Luz' : 'Sementes de Luz'}
              </span>
              <span className="pc-sub">
                {prestigeCelebration.count}º Renascer · produção permanente renovada
              </span>
            </div>
          )}

          <PlanetInterior
            stageLevel={stage.level}
            hasRain={hasRain}
            sproutCount={sproutCount}
            treeCount={treeCount}
            treeBoost={treeBoost}
            flowerCount={flowerCount}
            birdCount={birdCount}
            hutCount={hutCount}
            villageTier={villageTier}
            forestLevel={forestLevel}
            hasBridge={bridgeBuilt}
            hasBoat={boatBuilt}
            hasWorkshop={ownedWorkshop > 0}
            hasTemple={ownedTemple > 0}
            hasObservatory={ownedObservatory > 0}
            hasFountain={ownedFountain > 0}
            hasPortal={ownedPortal > 0}
            hasRocket={ownedRocket > 0}
            hasStation={ownedStation > 0}
            hasBeacon={ownedBeacon > 0}
            hasForge={ownedForge > 0}
            hasDyson={ownedDyson > 0}
            hasSingularity={ownedSingularity > 0}
            hasQuasar={ownedQuasar > 0}
            hasNebula={ownedNebula > 0}
            hasInfinity={ownedInfinity > 0}
            hasDream={ownedDream > 0}
            hasStarlight={ownedStarlight > 0}
            hasHeart={ownedHeart > 0}
            villageForm={villageForm.form}
            workshopForm={workshopForm.form}
            templeForm={templeForm.form}
            birdForm={birdForm.form}
            treeForm={treeForm.form}
            skyPhase={skyPhaseStep}
            eventType={spaceEvent?.type ?? null}
            eventId={spaceEvent?.id ?? 0}
            eventDir={spaceEvent?.dir ?? 'left'}
          />
        </section>

        <aside className="shop" aria-label="Loja do mundo">
          {activeChallengeDef && state.activeChallenge && (
            <section
              className={`challenge-strip challenge-strip-${activeChallengeDef.id}`}
              aria-label="Desafio do Jardim em andamento"
            >
              <div className="challenge-strip-top">
                <span className="challenge-strip-title">
                  <Icon name={activeChallengeDef.icon} size={14} /> Desafio:{' '}
                  <strong>{activeChallengeDef.name}</strong>
                </span>
                <button type="button" className="challenge-strip-leave" onClick={handleLeaveChallenge}>
                  Abandonar
                </button>
              </div>
              <p className="challenge-strip-rule">{activeChallengeDef.rule}</p>
              <div
                className="challenge-strip-bar"
                role="img"
                aria-label={`Progresso do desafio: ${Math.min(100, Math.floor((state.totalEssence / activeChallengeDef.target) * 100))}%`}
              >
                <i style={{ width: `${Math.min(100, (state.totalEssence / activeChallengeDef.target) * 100)}%` }} />
              </div>
              <span className="challenge-strip-progress">
                {formatNumber(state.totalEssence)} / {activeChallengeDef.targetLabel} de essência
              </span>
            </section>
          )}
          <section className={`goal-strip${nextGoal.ready ? ' is-ready' : ''}`} aria-label="Próximo objetivo">
            <span className="goal-icon" aria-hidden="true">
              <Icon name={nextGoal.ready ? 'trophy' : 'sparkle'} size={18} />
            </span>
            <div className="goal-body">
              <span className="goal-label">Próximo objetivo</span>
              <strong className="goal-title">{nextGoal.title}</strong>
              <span className="goal-detail">{nextGoal.detail}</span>
              <span className="goal-bar" aria-hidden="true">
                <i style={{ width: `${Math.round(nextGoal.progress * 100)}%` }} />
              </span>
            </div>
            <span className="goal-pct" aria-hidden="true">
              {Math.round(nextGoal.progress * 100)}%
            </span>
          </section>

          {contractsUnlocked && (
            <section
              className={`contract-strip${activeContract.ready ? ' is-ready' : ''}`}
              aria-label="Contrato cósmico"
            >
              <span className="contract-icon" aria-hidden="true">
                <Icon name="trophy" size={18} />
              </span>
              <div className="contract-body">
                <span className="contract-label">
                  Contrato cósmico #{activeContract.index + 1}
                  <em>{state.contractsDone} cumpridos</em>
                </span>
                <strong className="contract-title">{activeContract.title}</strong>
                <span className="contract-detail">
                  {activeContract.detail}: {formatNumber(activeContract.current)} /{' '}
                  {formatNumber(activeContract.target)}
                </span>
                <span className="contract-bar" aria-hidden="true">
                  <i style={{ width: `${Math.round(activeContract.progress * 100)}%` }} />
                </span>
              </div>
              <span
                className="contract-reward"
                title={`Recompensa ao cumprir: ${activeContract.rewardSeeds} semente(s) de luz + ${activeContract.rewardSeconds}s de produção`}
              >
                <span>
                  <Icon name="seed" size={12} /> +{activeContract.rewardSeeds}
                </span>
                <small>+{activeContract.rewardSeconds}s</small>
              </span>
            </section>
          )}

          {stewardUnlocked && (
            <section className="steward-strip" aria-label="Mordomo Estelar">
              <span className="steward-icon" aria-hidden="true">
                <Icon name="butler" size={22} />
              </span>
              <div className="steward-body">
                <span className="steward-title">Mordomo Estelar</span>
                <span className="steward-sub">
                  {autoClickUnlocked
                    ? 'Dá toques automáticos no mundo por você'
                    : `O Toque automático chega no ${STAGE_NAMES[7]}`}
                </span>
              </div>
              <div className="steward-toggles" role="group" aria-label="Toque automático do Mordomo Estelar">
                <button
                  type="button"
                  className={`steward-toggle${steward.autoClick ? ' is-on' : ''}`}
                  onClick={() => toggleSteward('autoClick')}
                  aria-pressed={steward.autoClick}
                  disabled={!autoClickUnlocked}
                  title={
                    autoClickUnlocked
                      ? `Toque automático a cada ${formatRate(autoClickStats.intervalMs / 1000)}s · ${autoClickStats.toques} ${autoClickStats.toques === 1 ? 'toque' : 'toques'} por ciclo · ${formatRate(autoClickStats.power)}× essência por toque · ${autoClickStats.pulso ? 'acumula e usa o Pulso como um clique manual' : 'sem acumular Pulso'}`
                      : `Desbloqueia em: ${STAGE_NAMES[7]}`
                  }
                >
                  Toque automático
                </button>
              </div>
            </section>
          )}

          <div className="shop-tabs" role="tablist" aria-label="Categorias da loja">
            <button
              role="tab"
              aria-selected={shopTab === 'generators'}
              className={`shop-tab ${shopTab === 'generators' ? 'active' : ''}`}
              onClick={() => openShopTab('generators')}
            >
              <Icon name="sprout" size={18} />
              Geradores
              {newCounts.generators > 0 && (
                <span
                  className="tab-badge is-new"
                  aria-label={`${newCounts.generators} ${newCounts.generators === 1 ? 'novidade' : 'novidades'} — Geradores`}
                  title="O que há de novo aqui — clique na aba para marcar como visto"
                >
                  {newCounts.generators}
                </span>
              )}
            </button>
            <button
              role="tab"
              aria-selected={shopTab === 'upgrades'}
              className={`shop-tab ${shopTab === 'upgrades' ? 'active' : ''}`}
              onClick={() => openShopTab('upgrades')}
            >
              <Icon name="sparkle" size={18} />
              Upgrades
              {newCounts.upgrades > 0 && (
                <span
                  className="tab-badge is-new"
                  aria-label={`${newCounts.upgrades} ${newCounts.upgrades === 1 ? 'novidade' : 'novidades'} — Upgrades`}
                  title="O que há de novo aqui — clique na aba para marcar como visto"
                >
                  {newCounts.upgrades}
                </span>
              )}
            </button>
            <button
              role="tab"
              aria-selected={shopTab === 'trails'}
              className={`shop-tab ${shopTab === 'trails' ? 'active' : ''}`}
              onClick={() => openShopTab('trails')}
            >
              <Icon name="wave" size={18} />
              Trilhas
              {newCounts.trails > 0 && (
                <span
                  className="tab-badge is-new"
                  aria-label={`${newCounts.trails} ${newCounts.trails === 1 ? 'novidade' : 'novidades'} — Trilhas`}
                  title="O que há de novo aqui — clique na aba para marcar como visto"
                >
                  {newCounts.trails}
                </span>
              )}
            </button>
            <button
              role="tab"
              aria-selected={shopTab === 'achievements'}
              className={`shop-tab ${shopTab === 'achievements' ? 'active' : ''}`}
              onClick={() => openShopTab('achievements')}
            >
              <Icon name="trophy" size={18} />
              Conquistas
              {newCounts.achievements > 0 && (
                <span
                  className="tab-badge is-new"
                  aria-label={`${newCounts.achievements} ${newCounts.achievements === 1 ? 'novidade' : 'novidades'} — Conquistas`}
                  title="O que há de novo aqui — clique na aba para marcar como visto"
                >
                  {newCounts.achievements}
                </span>
              )}
            </button>
          </div>

          {shopTab === 'generators' && (
            <div className="buy-mode" role="group" aria-label="Quantidade de compra">
              {([1, 10, 'max'] as const).map((mode) => (
                <button
                  key={String(mode)}
                  className={`buy-mode-btn ${buyMode === mode ? 'active' : ''}`}
                  onClick={() => setBuyMode(mode)}
                  aria-pressed={buyMode === mode}
                >
                  {mode === 1 ? 'x1' : mode === 10 ? 'x10' : 'Máx'}
                </button>
              ))}
            </div>
          )}

          <div className="shop-list">
            {shopTab === 'generators' ? (
              <>
                {affordableGenerators > 0 && (
                  <p className="afford-note">
                    <strong>{affordableGenerators}</strong>{' '}
                    {affordableGenerators === 1 ? 'gerador disponível' : 'geradores disponíveis'} para
                    comprar agora
                  </p>
                )}
                {generatorGroups.map((group) => (
                  <Fragment key={`gens-era-${group.era}`}>
                    <div className="gen-era-divider">
                      <span>{eraLabel(group.era)}</span>
                    </div>
                    {group.items.map((def) => {
                      const owned = state.generators[def.id] ?? 0;
                      const form = getGeneratorForm(state.upgrades, def.id);
                      const formClass = form.theme !== 'base' ? ` gen-form-${form.theme}` : '';
                      const icon = FORM_ICONS[form.form] ?? GENERATOR_ICONS[def.id];
                      const isNewGen = highlight.generators.includes(def.id);
                      const each = def.baseProduction * getGeneratorMultiplier(state, def.id, owned);
                      const echo = getEraEchoMultiplier(def.minStage, stage.level, state.seedUpgrades);
                      const msMult = getMilestoneMultiplier(owned);
                      const nextMs = getNextMilestone(owned);
                      let amount = 1;
                      let cost = getGeneratorCost(def, owned);
                      if (buyMode === 10) {
                        amount = 10;
                        cost = getGeneratorBulkCost(def, owned, 10);
                      } else if (buyMode === 'max') {
                        const maxInfo = getMaxAffordable(def, owned, state.essence);
                        amount = maxInfo.count > 0 ? maxInfo.count : 1;
                        cost = maxInfo.count > 0 ? maxInfo.cost : getGeneratorCost(def, owned);
                      }
                      const canBuy = state.essence >= cost;
                      const progress = Math.min(100, (state.essence / cost) * 100);
                      const barTitle = `Barra de compra: ${Math.floor(progress)}% — ${formatNumber(state.essence)} de essência ÷ custo de ${formatNumber(cost)}. A barra sobe enquanto você junta essência e desce na hora em que você gasta (comprar outro gerador/upgrade reduz a essência; comprar este gerador encarece o próximo em ${Math.round((def.costMultiplier - 1) * 100)}%).`;
                      const costLabel =
                        buyMode === 1
                          ? `Custo: ${formatNumber(cost)}`
                          : buyMode === 10
                            ? `Custo x10: ${formatNumber(cost)}`
                            : canBuy
                              ? `Máx x${amount}: ${formatNumber(cost)}`
                              : `Máx: ${formatNumber(cost)}`;
                      return (
                        <button
                          key={def.id}
                          className={`generator-card ${canBuy ? 'can-buy' : 'locked'}${formClass}`}
                          onClick={() => handleBuyGenerator(def.id)}
                          disabled={!canBuy}
                          data-gen={def.id}
                          data-form={form.form}
                          title={
                            form.theme !== 'base'
                              ? `${def.name} na forma ${form.name} (Era ${getEraTheme(form.era)})`
                              : undefined
                          }
                        >
                          <span className={`gen-icon gen-icon-${def.id}${formClass}`} aria-hidden="true">
                            <Icon name={icon} size={32} />
                          </span>
                          <span className="gen-body">
                            <span className="gen-top">
                              <span className="gen-name">{form.name}</span>
                              <span className="gen-tags">
                                {isNewGen && (
                                  <span className="novo-chip" title="Gerador recém-desbloqueado na sua era">
                                    Novo
                                  </span>
                                )}
                                {form.theme !== 'base' && (
                                  <span
                                    className={`gen-form-chip form-${form.theme}`}
                                    title={`Forma da Era ${getEraTheme(form.era)} (${STAGE_NAMES[form.era]})`}
                                  >
                                    {getEraTheme(form.era)}
                                  </span>
                                )}
                                {echo > 1 && (
                                  <span
                                    className="gen-eco"
                                    title="Eco da Época: +25% de produção por era passada desde a era em que este gerador surgiu"
                                  >
                                    eco x{formatRate(echo)}
                                  </span>
                                )}
                                {msMult > 1 && (
                                  <span className="gen-ms" title={`Multiplicador de marco x${msMult}`}>
                                    marco x{msMult}
                                  </span>
                                )}
                                <span className="gen-owned">x{owned}</span>
                              </span>
                            </span>
                            <span className="gen-desc">{form.description}</span>
                            <span className="gen-meta">
                              <span className="gen-prod">+{formatRate(each)}/s cada</span>
                              <span className="gen-cost">{costLabel}</span>
                            </span>
                            <span className="buy-bar" role="img" aria-label={barTitle} title={barTitle}>
                              <span
                                className={`buy-fill ${canBuy ? 'ready' : ''}`}
                                style={{ width: `${progress}%` }}
                              />
                            </span>
                            {/* a linha "Faltam X" fica SEMPRE presente (vira "Pode comprar agora" quando dá):
                                antes ela sumia ao ficar comprável e o card encolhia 18px, empurrando todos os
                                cards de baixo a cada compra — a lista inteira ficava pulando */}
                            <span className={`buy-missing${canBuy ? ' is-ready' : ''}`}>
                              {canBuy
                                ? 'Pode comprar agora'
                                : `Faltam ${formatNumber(cost - state.essence)} de essência`}
                            </span>
                            {nextMs && (
                              <span className="gen-next-ms">
                                Próximo marco: x{nextMs.multiplier} com {nextMs.threshold} un. (faltam{' '}
                                {nextMs.threshold - owned})
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </Fragment>
                ))}
              </>
            ) : shopTab === 'upgrades' ? (
              <>
                <p className="catalog-note">
                  Catálogo: <strong>{UPGRADES.length}</strong> milagres únicos +{' '}
                  <strong>{TRAIL_LEVELS_TOTAL}</strong> níveis de trilha ={' '}
                  <strong>{UPGRADE_CATALOG_SIZE}</strong> upgrades · sua era mostra{' '}
                  <strong>{visibleUpgrades.length}</strong> milagres e <strong>{visibleTrails.length}</strong>{' '}
                  trilhas
                  {affordableUpgrades > 0 && (
                    <>
                      {' '}
                      ·{' '}
                      <span className="afford-inline">
                        {affordableUpgrades} {affordableUpgrades === 1 ? 'disponível' : 'disponíveis'}{' '}
                        agora
                      </span>
                    </>
                  )}
                </p>
                {upgradeGroups.map((group) => (
                  <Fragment key={`ups-era-${group.era}`}>
                    <div className="gen-era-divider">
                      <span>{eraLabel(group.era)}</span>
                    </div>
                    {group.items.map((def) => {
                      const bought = state.upgrades[def.id];
                      const canBuy = canBuyUpgrade(state, def);
                      const isNewUpgrade = highlight.upgrades.includes(def.id);
                      return (
                        <button
                          key={def.id}
                          className={`upgrade-card ${bought ? 'bought' : canBuy ? 'can-buy' : 'locked'}`}
                          onClick={() => handleBuyUpgrade(def.id)}
                          disabled={bought || !canBuy}
                        >
                          <span className="up-emoji" aria-hidden="true">
                            <Icon name={UPGRADE_ICONS[def.id]} size={28} />
                          </span>
                          <span className="up-body">
                            <span className="gen-top">
                              <span className="gen-title">
                                <span className="gen-name">{def.name}</span>
                                {isNewUpgrade && (
                                  <span className="novo-chip" title="Milagre recém-liberado pela sua era">
                                    Novo
                                  </span>
                                )}
                              </span>
                              <span className="gen-owned">
                                {bought ? 'Comprado' : formatNumber(def.cost)}
                              </span>
                            </span>
                            <span className="gen-desc">{def.description}</span>
                          </span>
                        </button>
                      );
                    })}
                  </Fragment>
                ))}
              </>
            ) : shopTab === 'trails' ? (
              <>
                <p className="catalog-note">
                  Trilhas são upgrades repetíveis: cada nível fica mais caro e zeram no Renascer. Níveis
                  comprados nesta run: <strong>{trailLevelsOwned}</strong>/{TRAIL_LEVELS_TOTAL} · sua era
                  mostra <strong>{visibleTrails.length}</strong> de {TRAILS.length} trilhas
                  {affordableTrails > 0 && (
                    <>
                      {' '}
                      ·{' '}
                      <span className="afford-inline">
                        {affordableTrails} {affordableTrails === 1 ? 'disponível' : 'disponíveis'} agora
                      </span>
                    </>
                  )}
                </p>
                {trailGroups.map((group) => (
                  <Fragment key={`trails-era-${group.era}`}>
                    <div className="gen-era-divider">
                      <span>{eraLabel(group.era)}</span>
                    </div>
                    {group.items.map((def) => {
                      const level = getTrailLevel(state.trails, def.id);
                      const maxed = level >= def.maxLevel;
                      const cost = getTrailCost(def, level);
                      const canBuy = canBuyTrail(state, def);
                      const nextLevel = Math.min(def.maxLevel, level + 1);
                      const isNewTrail = highlight.trails.includes(def.id);
                      return (
                        <button
                          key={def.id}
                          className={`trail-card ${maxed ? 'bought' : canBuy ? 'can-buy' : 'locked'}`}
                          onClick={() => handleBuyTrail(def.id)}
                          disabled={maxed || !canBuy}
                        >
                          <span className="up-emoji trail-icon" aria-hidden="true">
                            <Icon name={TRAIL_ICONS[def.id]} size={24} />
                          </span>
                          <span className="up-body">
                            <span className="gen-top">
                              <span className="gen-title">
                                <span className="gen-name">{def.name}</span>
                                {isNewTrail && (
                                  <span className="novo-chip" title="Trilha recém-liberada pela sua era">
                                    Novo
                                  </span>
                                )}
                              </span>
                              <span className="gen-owned">
                                {maxed ? 'Máxima' : `Nv ${level}/${def.maxLevel}`}
                              </span>
                            </span>
                            <span className="gen-desc">{def.description}</span>
                            <span className="trail-meta">
                              <span className="trail-now">
                                Agora: {level > 0 ? describeTrailEffect(def, level) : 'sem níveis'}
                              </span>
                              {!maxed && (
                                <span className="trail-next">
                                  Próximo: {describeTrailEffect(def, nextLevel)} ·{' '}
                                  <strong>{formatNumber(cost)}</strong>
                                </span>
                              )}
                            </span>
                            <span className="trail-pips" aria-hidden="true">
                              {Array.from({ length: def.maxLevel }, (_, i) => (
                                <i key={i} className={i < level ? 'on' : ''} />
                              ))}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </Fragment>
                ))}
              </>
            ) : (
              <AchievementsPanel achievements={state.achievements} newIds={highlight.achievements} />
            )}
          </div>

          <footer className="shop-foot">
            <div className="foot-info">
              <span className="foot-total">
                Total gerado: <strong>{formatNumber(state.lifetimeEssence)}</strong>
              </span>
              <span className="foot-save" title={`Offline: 100% da produção por até ${offlineCapLabel}`}>
                <Icon name="save" size={13} /> salvo automaticamente
              </span>
            </div>
            <div className="foot-actions">
              <button
                type="button"
                className="reset-btn backup-btn"
                onClick={openBackup}
                title="Exportar ou importar um backup do progresso em texto"
              >
                Backup
              </button>
              <button className="reset-btn" onClick={handleReset}>Apagar progresso</button>
            </div>
          </footer>
        </aside>
      </main>

      <div className="essence-fx" aria-hidden="true">
        {orbs.map((o) => (
          <span
            key={o.id}
            className="essence-orb"
            style={
              {
                left: o.x,
                top: o.y,
                '--tx': `${o.tx}px`,
                '--ty': `${o.ty}px`,
                animationDuration: `${o.dur}ms`,
              } as React.CSSProperties
            }
          >
            <Icon name="leaf" size={18} />
          </span>
        ))}
      </div>

      <div className="ach-toasts" aria-live="polite">
        {achToasts.map((t) => {
          const def = ACHIEVEMENTS.find((a) => a.id === t.id);
          if (!def) return null;
          return (
            <div key={t.key} className="ach-toast">
              <Icon name="trophy" size={22} />
              <div className="ach-toast-text">
                <strong>Conquista: {def.name}</strong>
                <span>{def.description}</span>
              </div>
            </div>
          );
        })}
      </div>

      {prestigeOpen && (
        <PrestigeModal
          gain={prestigeGain}
          currentSeeds={state.lightSeeds}
          totalSeeds={lifetimeSeeds}
          prestigeCount={state.prestigeCount}
          requirement={prestigeRequirement}
          onConfirm={handlePrestige}
          onClose={() => setPrestigeOpen(false)}
        />
      )}

      {seedShopOpen && (
        <SeedShopModal
          seeds={state.lightSeeds}
          totalSeeds={lifetimeSeeds}
          seedUpgrades={state.seedUpgrades}
          onBuy={handleBuySeedUpgrade}
          onClose={() => setSeedShopOpen(false)}
        />
      )}

      {missionsOpen && (
        <MissionsModal
          state={state}
          onClaim={handleClaimMission}
          onClose={() => setMissionsOpen(false)}
        />
      )}

      {statsOpen && <StatsModal state={state} onClose={() => setStatsOpen(false)} />}

      {wardrobeOpen && (
        <WardrobeModal
          unlockedIds={unlockedCosmeticIds}
          selected={cosmetic}
          effective={equippedCosmetic}
          onSelect={handleSelectCosmetic}
          onClose={() => setWardrobeOpen(false)}
        />
      )}

      {backupOpen && (
        <SaveBackupModal
          exportCode={backupCode}
          onImport={handleImportBackup}
          onImported={() => setBackupOpen(false)}
          onClose={() => setBackupOpen(false)}
        />
      )}

      {aboutOpen && (
        <AboutModal reducedMotion={prefersReducedMotion} onClose={() => setAboutOpen(false)} />
      )}

      {albumOpen && (
        <EraAlbumModal
          maxEraReached={state.maxEraReached}
          highlightStage={albumNewStage}
          onClose={() => setAlbumOpen(false)}
        />
      )}

      {challengesOpen && (
        <ChallengesModal
          prestigeCount={state.prestigeCount}
          challengesDone={state.challengesDone}
          activeChallenge={state.activeChallenge}
          totalEssence={state.totalEssence}
          onStart={handleStartChallenge}
          onLeave={handleLeaveChallenge}
          onClose={() => setChallengesOpen(false)}
        />
      )}

      {nameModal && (
        <NameModal
          mode={nameModal}
          initialName={playerName}
          error={nameError}
          submitting={nameSubmitting}
          onSubmit={handleNameSubmit}
          onSkip={handleNameSkip}
        />
      )}

      {DEV_ENABLED && (
        <DevPanel
          onAddEssence={(amount) => setState((prev) => devAddEssence(prev, amount))}
          onAddGenerators={(count) => setState((prev) => devAddGenerators(prev, count))}
          onUnlockUpgrades={() => setState((prev) => devMaxTrails(devUnlockUpgrades(prev)))}
          onJumpStage={(level) => setState((prev) => devJumpStage(prev, level))}
          onSimulate={(seconds) => setState((prev) => devSimulate(prev, seconds))}
          onAddSeeds={(count) => setState((prev) => devAddSeeds(prev, count))}
          onTriggerEvent={(type) => triggerSpaceEvent(type)}
          onSpawnWish={() => {
            spawnWish();
          }}
          onJumpSky={handleJumpSky}
          onReset={handleReset}
        />
      )}
    </div>
  );
}

export default App;
