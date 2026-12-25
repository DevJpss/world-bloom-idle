import type {
  AchievementDef,
  AchievementId,
  GameState,
  GeneratorDef,
  GeneratorId,
  SpaceEventKind,
  UpgradeDef,
  UpgradeId,
} from './types.ts';

export const GENERATORS: GeneratorDef[] = [
  {
    id: 'rain',
    name: 'Gota de Chuva',
    description: 'Uma chuva suave que desperta a terra.',
    baseCost: 10,
    costMultiplier: 1.15,
    baseProduction: 0.1,
    minStage: 0,
  },
  {
    id: 'seed',
    name: 'Semente Mágica',
    description: 'Brotam sozinhas e espalham vida.',
    baseCost: 50,
    costMultiplier: 1.15,
    baseProduction: 0.5,
    minStage: 1,
  },
  {
    id: 'tree',
    name: 'Árvore Anciã',
    description: 'Raízes profundas geram essência constante.',
    baseCost: 250,
    costMultiplier: 1.15,
    baseProduction: 2,
    minStage: 2,
  },
  {
    id: 'bird',
    name: 'Ninho de Pássaros',
    description: 'Vida em movimento espalha energia pelo mundo.',
    baseCost: 1200,
    costMultiplier: 1.15,
    baseProduction: 8,
    minStage: 3,
  },
  {
    id: 'village',
    name: 'Cabana',
    description: 'O primeiro abrigo da civilização. Três cabanas formam uma vila.',
    baseCost: 6000,
    costMultiplier: 1.15,
    baseProduction: 30,
    minStage: 4,
  },
  {
    id: 'workshop',
    name: 'Oficina',
    description: 'Martelos, rodas-d\'água e criação: a vila vira oficina.',
    baseCost: 30_000,
    costMultiplier: 1.15,
    baseProduction: 180,
    minStage: 4,
  },
  {
    id: 'temple',
    name: 'Templo',
    description: 'O coração da civilização: inspira o mundo inteiro a florescer.',
    baseCost: 180_000,
    costMultiplier: 1.15,
    baseProduction: 1400,
    minStage: 4,
  },
  // ---- Era 5: Mundo Radiante (10M de essência na run) ----
  {
    id: 'observatory',
    name: 'Observatório',
    description: 'Telescópios e domos mirando o céu: a vila vira um observatório.',
    baseCost: 1_600_000,
    costMultiplier: 1.15,
    baseProduction: 26_000,
    minStage: 5,
  },
  {
    id: 'fountain',
    name: 'Fonte dos Desejos',
    description: 'Águas luminosas realizam desejos e espalham essência pela praça.',
    baseCost: 30_000_000,
    costMultiplier: 1.15,
    baseProduction: 320_000,
    minStage: 5,
  },
  {
    id: 'portal',
    name: 'Portal Estelar',
    description: 'Uma passagem para as estrelas: o mundo radiante toca o cosmos.',
    baseCost: 300_000_000,
    costMultiplier: 1.15,
    baseProduction: 3_200_000,
    minStage: 5,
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
  {
    id: 'roots',
    name: 'Raízes Profundas',
    description: 'Árvores Anciãs produzem o dobro.',
    cost: 2500,
    target: 'generator',
    generatorId: 'tree',
    multiplier: 2,
  },
  {
    id: 'pulse',
    name: 'Pulso Firme',
    description: 'O Pulso demora mais para esfriar: 1,3s → 2,2s entre cliques.',
    cost: 3000,
    target: 'combo',
    multiplier: 1.7,
  },
  {
    id: 'melody',
    name: 'Canto em Coro',
    description: 'Ninhos de Pássaros produzem o dobro.',
    cost: 12_000,
    target: 'generator',
    generatorId: 'bird',
    multiplier: 2,
  },
  {
    id: 'symphony',
    name: 'Sinfonia do Mundo',
    description: 'Toda produção automática aumenta em 50%.',
    cost: 30_000,
    target: 'global',
    multiplier: 1.5,
  },
  {
    id: 'hearth',
    name: 'Lar Acolhedor',
    description: 'Cabanas produzem o dobro.',
    cost: 60_000,
    target: 'generator',
    generatorId: 'village',
    multiplier: 2,
  },
  {
    id: 'cup',
    name: 'Cálice da Lua',
    description: 'Seu mundo floresce por até 24h enquanto você está fora (antes: 8h).',
    cost: 250_000,
    target: 'offlineCap',
    multiplier: 3,
  },
  {
    id: 'tools',
    name: 'Ferramentas Finas',
    description: 'Oficinas produzem o dobro.',
    cost: 800_000,
    target: 'generator',
    generatorId: 'workshop',
    multiplier: 2,
  },
  {
    id: 'faith',
    name: 'Fé Renovada',
    description: 'Templos produzem o dobro.',
    cost: 4_000_000,
    target: 'generator',
    generatorId: 'temple',
    multiplier: 2,
  },
  {
    id: 'heart',
    name: 'Coração do Mundo',
    description: 'Toda produção automática aumenta em 50%.',
    cost: 12_000_000,
    target: 'global',
    multiplier: 1.5,
  },
  // ---- Upgrades do Mundo Radiante ----
  {
    id: 'lens',
    name: 'Lentes de Cristal',
    description: 'Observatórios produzem o dobro.',
    cost: 35_000_000,
    target: 'generator',
    generatorId: 'observatory',
    multiplier: 2,
  },
  {
    id: 'waters',
    name: 'Águas Sagradas',
    description: 'Fontes dos Desejos produzem o dobro.',
    cost: 350_000_000,
    target: 'generator',
    generatorId: 'fountain',
    multiplier: 2,
  },
  {
    id: 'cosmos',
    name: 'Coração do Cosmos',
    description: 'Toda produção automática aumenta em 50%.',
    cost: 1_500_000_000,
    target: 'global',
    multiplier: 1.5,
  },
  {
    id: 'alignment',
    name: 'Alinhamento Estelar',
    description: 'Portais Estelares produzem o dobro.',
    cost: 6_000_000_000,
    target: 'generator',
    generatorId: 'portal',
    multiplier: 2,
  },
];

// ---- Conquistas (cada uma dá +1% de produção permanente) ----

export const ACHIEVEMENT_BONUS = 0.01;
export const PRESTIGE_SEED_BONUS = 0.02;
/** base da curva de prestígio: ganho = floor(sqrt(total / (PRESTIGE_BASE × custo do ciclo))) */
export const PRESTIGE_BASE = 500;
/** só dá para renascer a partir de Mundo Vivo (5.000) */
export const PRESTIGE_MIN_TOTAL = 5000;
/** cada Renascer multiplica por 2 o custo das sementes do ciclo seguinte */
export const PRESTIGE_COST_GROWTH = 2;

// ---- Clique híbrido (clicker + idle) ----
// O clique acompanha a produção (8% da produção/s por toque, x2 com Toque de Vida)
// e cliques rápidos acumulam Pulso (até +100% no valor do clique, sem tocar na produção passiva).

export const CLICK_EPS_SHARE = 0.08;
export const CLICK_COMBO_STEP = 0.2;
export const CLICK_COMBO_MAX = 5;
export const CLICK_COMBO_WINDOW = 1.3;

// ---- Efeitos mecânicos dos eventos espaciais ----
// Meteoro: poeira estelar (+30% de produção por 20s).
// Eclipse: alinhamento cósmico (x2 de produção por 15s).
// Chuva de estrelas: desejo realizado (ganho imediato de 30s de produção).

export const METEOR_BUFF_MULT = 1.3;
export const METEOR_BUFF_SECONDS = 20;
export const ECLIPSE_BUFF_MULT = 2;
export const ECLIPSE_BUFF_SECONDS = 15;
export const SHOOTING_STAR_BONUS_SECONDS = 30;

// ---- Ritmo dos eventos espaciais (ocasionais, não o tempo todo) ----
// Primeiro evento ~45s após abrir o jogo; depois, um a cada 2–4 minutos.
export const SPACE_EVENT_FIRST_DELAY_MS = 45_000;
export const SPACE_EVENT_GAP_MIN_MS = 120_000;
export const SPACE_EVENT_GAP_MAX_MS = 240_000;

/** Intervalo até o próximo evento (random 0..1), entre 2 e 4 minutos. */
export function getNextSpaceEventDelay(random: number): number {
  const r = Math.min(1, Math.max(0, random));
  return Math.round(SPACE_EVENT_GAP_MIN_MS + r * (SPACE_EVENT_GAP_MAX_MS - SPACE_EVENT_GAP_MIN_MS));
}

/** Sorteio ponderado: meteoro 45%, chuva de estrelas 35%, eclipse 20% (mais raro). */
export function pickSpaceEventKind(random: number): SpaceEventKind {
  const r = Math.min(0.999999, Math.max(0, random));
  if (r < 0.45) return 'meteor';
  if (r < 0.8) return 'shooting';
  return 'eclipse';
}

const totalGeneratorsOwned = (state: GameState): number =>
  GENERATORS.reduce((sum, def) => sum + (state.generators[def.id] ?? 0), 0);

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_touch',
    name: 'Primeiro toque',
    description: 'Clique no mundo pela primeira vez.',
    check: (s) => s.totalClicks >= 1,
  },
  {
    id: 'clicker_50',
    name: 'Mãos de jardineiro',
    description: 'Gere essência com 50 cliques.',
    check: (s) => s.totalClicks >= 50,
  },
  {
    id: 'first_rain',
    name: 'Primeira chuva',
    description: 'Compre uma Gota de Chuva.',
    check: (s) => (s.generators.rain ?? 0) >= 1,
  },
  {
    id: 'garden',
    name: 'Jardim começando',
    description: 'Tenha 10 geradores no total.',
    check: (s) => totalGeneratorsOwned(s) >= 10,
  },
  {
    id: 'tree_friend',
    name: 'Amigo das árvores',
    description: 'Tenha 10 Árvores Anciãs.',
    check: (s) => (s.generators.tree ?? 0) >= 10,
  },
  {
    id: 'first_upgrade',
    name: 'Primeiro milagre',
    description: 'Compre um upgrade.',
    check: (s) => UPGRADES.some((u) => s.upgrades[u.id]),
  },
  {
    id: 'all_upgrades',
    name: 'Mundo em harmonia',
    description: 'Compre todos os upgrades.',
    check: (s) => UPGRADES.every((u) => s.upgrades[u.id]),
  },
  {
    id: 'milestone',
    name: 'Marco alcançado',
    description: 'Atinja 25 unidades de um gerador.',
    check: (s) => GENERATORS.some((g) => (s.generators[g.id] ?? 0) >= MILESTONE_BASE),
  },
  {
    id: 'essence_1k',
    name: 'Mil de essência',
    description: 'Gere 1K de essência no total.',
    check: (s) => s.lifetimeEssence >= 1000,
  },
  {
    id: 'essence_10k',
    name: 'Dez mil de essência',
    description: 'Gere 10K de essência no total.',
    check: (s) => s.lifetimeEssence >= 10_000,
  },
  {
    id: 'essence_100k',
    name: 'Cem mil de essência',
    description: 'Gere 100K de essência no total.',
    check: (s) => s.lifetimeEssence >= 100_000,
  },
  {
    id: 'stage_bloom',
    name: 'Florescendo',
    description: 'Alcance o estágio Florescendo.',
    check: (s) => s.totalEssence >= STAGE_THRESHOLDS[3],
  },
  {
    id: 'living_world',
    name: 'Mundo Vivo',
    description: 'Alcance o estágio Mundo Vivo.',
    check: (s) => s.totalEssence >= STAGE_THRESHOLDS[4],
  },
  {
    id: 'first_hut',
    name: 'Primeiro abrigo',
    description: 'Construa uma Cabana.',
    check: (s) => (s.generators.village ?? 0) >= 1,
  },
  {
    id: 'village',
    name: 'Vila formada',
    description: 'Tenha 3 Cabanas.',
    check: (s) => (s.generators.village ?? 0) >= 3,
  },
  {
    id: 'first_workshop',
    name: 'Mãos à obra',
    description: 'Construa uma Oficina.',
    check: (s) => (s.generators.workshop ?? 0) >= 1,
  },
  {
    id: 'first_temple',
    name: 'Fé no mundo',
    description: 'Construa um Templo.',
    check: (s) => (s.generators.temple ?? 0) >= 1,
  },
  {
    id: 'birdsong',
    name: 'Canto dos pássaros',
    description: 'Tenha 10 Ninho de Pássaros.',
    check: (s) => (s.generators.bird ?? 0) >= 10,
  },
  {
    id: 'prestige_first',
    name: 'Renascer',
    description: 'Renasça o mundo uma vez.',
    check: (s) => s.prestigeCount >= 1,
  },
  {
    id: 'prestige_3',
    name: 'Ciclo eterno',
    description: 'Renasça o mundo 3 vezes.',
    check: (s) => s.prestigeCount >= 3,
  },
  // Conquistas de longo prazo (pós-platina): dão novos objetivos depois das 20 primeiras
  {
    id: 'essence_1m',
    name: 'Um milhão de essência',
    description: 'Gere 1M de essência no total.',
    check: (s) => s.lifetimeEssence >= 1_000_000,
  },
  {
    id: 'essence_100m',
    name: 'Cem milhões de essência',
    description: 'Gere 100M de essência no total.',
    check: (s) => s.lifetimeEssence >= 100_000_000,
  },
  {
    id: 'essence_10b',
    name: 'Dez bilhões de essência',
    description: 'Gere 10B de essência no total.',
    check: (s) => s.lifetimeEssence >= 10_000_000_000,
  },
  {
    id: 'light_50',
    name: 'Colheita de Luz',
    description: 'Tenha 50 Sementes de Luz.',
    check: (s) => s.lightSeeds >= 50,
  },
  {
    id: 'light_250',
    name: 'Jardim de Estrelas',
    description: 'Tenha 250 Sementes de Luz.',
    check: (s) => s.lightSeeds >= 250,
  },
  {
    id: 'prestige_5',
    name: 'Ciclo sem fim',
    description: 'Renasça o mundo 5 vezes.',
    check: (s) => s.prestigeCount >= 5,
  },
  {
    id: 'prestige_10',
    name: 'Lenda do mundo',
    description: 'Renasça o mundo 10 vezes.',
    check: (s) => s.prestigeCount >= 10,
  },
  // Conquistas do Mundo Radiante (era 5)
  {
    id: 'radiant_world',
    name: 'Mundo Radiante',
    description: 'Alcance o estágio Mundo Radiante.',
    check: (s) => s.totalEssence >= STAGE_THRESHOLDS[5],
  },
  {
    id: 'first_observatory',
    name: 'Olhos no céu',
    description: 'Construa um Observatório.',
    check: (s) => (s.generators.observatory ?? 0) >= 1,
  },
  {
    id: 'first_fountain',
    name: 'Desejos realizados',
    description: 'Inaugure uma Fonte dos Desejos.',
    check: (s) => (s.generators.fountain ?? 0) >= 1,
  },
  {
    id: 'first_portal',
    name: 'Passagem estelar',
    description: 'Abra um Portal Estelar.',
    check: (s) => (s.generators.portal ?? 0) >= 1,
  },
  {
    id: 'stargazer',
    name: 'Astrônomo do mundo',
    description: 'Tenha 10 Observatórios.',
    check: (s) => (s.generators.observatory ?? 0) >= 10,
  },
];

export const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.id);

function emptyAchievements(): Record<AchievementId, boolean> {
  return ACHIEVEMENTS.reduce(
    (acc, def) => {
      acc[def.id] = false;
      return acc;
    },
    {} as Record<AchievementId, boolean>,
  );
}

export const INITIAL_STATE: GameState = {
  essence: 0,
  totalEssence: 0,
  lifetimeEssence: 0,
  essencePerClick: 1,
  essencePerSecond: 0,
  hasClicked: false,
  totalClicks: 0,
  playTimeSeconds: 0,
  runTimeSeconds: 0,
  eventsSeen: 0,
  buffKind: null,
  buffMult: 1,
  buffTime: 0,
  lightSeeds: 0,
  prestigeCount: 0,
  clickCombo: 0,
  clickComboTime: 0,
  generators: {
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
  },
  upgrades: {
    touch: false,
    cloud: false,
    fertilizer: false,
    song: false,
    roots: false,
    pulse: false,
    melody: false,
    symphony: false,
    hearth: false,
    cup: false,
    tools: false,
    faith: false,
    heart: false,
    lens: false,
    waters: false,
    cosmos: false,
    alignment: false,
  },
  achievements: emptyAchievements(),
};

export function getGeneratorCost(def: GeneratorDef, owned: number): number {
  return Math.ceil(def.baseCost * Math.pow(def.costMultiplier, owned));
}

/** Valor base de um clique: 1 + 8% da produção/s, vezes os upgrades de clique (ex.: Toque de Vida x2). */
export function getClickValue(state: Pick<GameState, 'upgrades' | 'essencePerSecond'>): number {
  let value = 1 + CLICK_EPS_SHARE * Math.max(0, state.essencePerSecond);
  for (const def of UPGRADES) {
    if (def.target === 'click' && state.upgrades[def.id]) value *= def.multiplier;
  }
  return value;
}

/** Janela (em segundos) para o próximo clique continuar o Pulso; "Pulso Firme" amplia. */
export function getClickComboWindow(upgrades: GameState['upgrades']): number {
  let window = CLICK_COMBO_WINDOW;
  for (const def of UPGRADES) {
    if (def.target === 'combo' && upgrades[def.id]) window *= def.multiplier;
  }
  return window;
}

/** Limite de ganho offline em segundos: 8h base, x3 com o Cálice da Lua (24h). */
export const OFFLINE_CAP_BASE_SECONDS = 8 * 60 * 60;

export function getOfflineCapSeconds(upgrades: GameState['upgrades']): number {
  let cap = OFFLINE_CAP_BASE_SECONDS;
  for (const def of UPGRADES) {
    if (def.target === 'offlineCap' && upgrades[def.id]) cap *= def.multiplier;
  }
  return cap;
}

/** Multiplicador do Pulso: cada clique rápido na sequência soma +20%, até x2. */
export function getClickComboMultiplier(
  state: Pick<GameState, 'clickCombo' | 'clickComboTime'>,
): number {
  const stacks = state.clickComboTime > 0 ? Math.max(0, Math.min(CLICK_COMBO_MAX, state.clickCombo)) : 0;
  return 1 + CLICK_COMBO_STEP * stacks;
}

/** Quanto o próximo clique realmente rende agora (base × Pulso atual). */
export function getClickGain(state: GameState): number {
  return getClickValue(state) * getClickComboMultiplier(state);
}

export function countUnlockedAchievements(achievements: Record<AchievementId, boolean>): number {
  let count = 0;
  for (const id of ACHIEVEMENT_IDS) {
    if (achievements[id]) count++;
  }
  return count;
}

/** Multiplicador global: bônus das conquistas (+1% cada) x sementes de luz (+5% cada) */
export function getGlobalMultiplier(state: Pick<GameState, 'achievements' | 'lightSeeds'>): number {
  const ach = 1 + ACHIEVEMENT_BONUS * countUnlockedAchievements(state.achievements);
  const seeds = 1 + PRESTIGE_SEED_BONUS * state.lightSeeds;
  return ach * seeds;
}

export function getGeneratorMultiplier(
  state: Pick<GameState, 'upgrades'>,
  generatorId: GeneratorId,
  owned = 0,
): number {
  let mult = 1;
  for (const def of UPGRADES) {
    if (!state.upgrades[def.id]) continue;
    if (def.target === 'global') mult *= def.multiplier;
    else if (def.target === 'generator' && def.generatorId === generatorId) mult *= def.multiplier;
  }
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

/** Multiplicador do buff de evento cósmico ativo (1 quando não há buff). */
export function getEventBuffMultiplier(
  state: Pick<GameState, 'buffKind' | 'buffMult' | 'buffTime'>,
): number {
  return state.buffTime > 0 && state.buffKind ? Math.max(1, state.buffMult) : 1;
}

export function getTotalEssencePerSecond(
  state: Pick<
    GameState,
    'generators' | 'upgrades' | 'achievements' | 'lightSeeds' | 'buffKind' | 'buffMult' | 'buffTime'
  >,
): number {
  let total = 0;
  for (const def of GENERATORS) {
    const owned = state.generators[def.id] ?? 0;
    total += def.baseProduction * owned * getGeneratorMultiplier(state, def.id, owned);
  }
  return total * getGlobalMultiplier(state) * getEventBuffMultiplier(state);
}

export type ProductionShare = {
  id: GeneratorId;
  name: string;
  owned: number;
  /** produção/s efetiva deste gerador (com multiplicadores, conquistas, sementes e buff) */
  perSecond: number;
  /** fração 0..1 do total produzido no momento */
  share: number;
};

/** Quebra da produção por gerador, para a tela de estatísticas. */
export function getProductionBreakdown(state: GameState): ProductionShare[] {
  const total = getTotalEssencePerSecond(state);
  const global = getGlobalMultiplier(state) * getEventBuffMultiplier(state);
  return GENERATORS.map((def) => {
    const owned = state.generators[def.id] ?? 0;
    const perSecond =
      owned > 0 ? def.baseProduction * owned * getGeneratorMultiplier(state, def.id, owned) * global : 0;
    return {
      id: def.id,
      name: def.name,
      owned,
      perSecond,
      share: total > 0 ? perSecond / total : 0,
    };
  });
}

export function getActiveBuffLabel(kind: SpaceEventKind | null): string {
  if (kind === 'eclipse') return 'Alinhamento cósmico';
  if (kind === 'meteor') return 'Poeira estelar';
  return 'Desejo realizado';
}

/**
 * Aplica o efeito mecânico de um evento espacial assim que ele começa:
 * - meteoro: buff de +30% por 20s;
 * - eclipse: buff de x2 por 15s;
 * - chuva de estrelas: ganho imediato de 30s de produção.
 * Sempre conta em `eventsSeen` (estatística vitalícia).
 */
export function applySpaceEvent(state: GameState, kind: SpaceEventKind): GameState {
  const eventsSeen = state.eventsSeen + 1;
  if (kind === 'shooting') {
    const bonus = state.essencePerSecond * SHOOTING_STAR_BONUS_SECONDS;
    return applyAchievements({
      ...state,
      essence: state.essence + bonus,
      totalEssence: state.totalEssence + bonus,
      lifetimeEssence: state.lifetimeEssence + bonus,
      eventsSeen,
    });
  }
  const buffMult = kind === 'eclipse' ? ECLIPSE_BUFF_MULT : METEOR_BUFF_MULT;
  const buffTime = kind === 'eclipse' ? ECLIPSE_BUFF_SECONDS : METEOR_BUFF_SECONDS;
  return applyAchievements(
    recalcDerived({ ...state, eventsSeen, buffKind: kind, buffMult, buffTime }),
  );
}

export function recalcDerived(state: GameState): GameState {
  // Produção primeiro: o valor do clique acompanha a produção/s atual.
  const essencePerSecond = getTotalEssencePerSecond(state);
  return {
    ...state,
    essencePerSecond,
    essencePerClick: getClickValue({ upgrades: state.upgrades, essencePerSecond }),
  };
}

/** Desbloqueia conquistas cujas condições já foram satisfeitas (recalcula derivados se mudar). */
export function applyAchievements(state: GameState): GameState {
  let nextAchievements: Record<AchievementId, boolean> | null = null;
  for (const def of ACHIEVEMENTS) {
    if (!state.achievements[def.id] && def.check(state)) {
      if (!nextAchievements) nextAchievements = { ...state.achievements };
      nextAchievements[def.id] = true;
    }
  }
  if (!nextAchievements) return state;
  return recalcDerived({ ...state, achievements: nextAchievements });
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
  if (getWorldStage(state.totalEssence).level < def.minStage) return state;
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
  return applyAchievements(recalcDerived(next));
}

/** Estágio mínimo do mundo para um upgrade aparecer (upgrades de gerador seguem o gerador). */
export function getUpgradeUnlockStage(def: UpgradeDef): number {
  if (def.target !== 'generator' || !def.generatorId) return 0;
  return GENERATORS.find((g) => g.id === def.generatorId)?.minStage ?? 0;
}

export function isUpgradeUnlocked(state: Pick<GameState, 'totalEssence'>, def: UpgradeDef): boolean {
  return getWorldStage(state.totalEssence).level >= getUpgradeUnlockStage(def);
}

export function canBuyUpgrade(state: GameState, def: UpgradeDef): boolean {
  return !state.upgrades[def.id] && isUpgradeUnlocked(state, def) && state.essence >= def.cost;
}

export function buyUpgrade(state: GameState, id: UpgradeId): GameState {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def || state.upgrades[id] || !isUpgradeUnlocked(state, def) || state.essence < def.cost) {
    return state;
  }
  const next: GameState = {
    ...state,
    essence: state.essence - def.cost,
    upgrades: { ...state.upgrades, [id]: true },
  };
  return applyAchievements(recalcDerived(next));
}

export function generateEssence(state: GameState): GameState {
  const stackBefore = state.clickComboTime > 0 ? Math.min(CLICK_COMBO_MAX, state.clickCombo) : 0;
  const amount = getClickValue(state) * (1 + CLICK_COMBO_STEP * stackBefore);
  const next: GameState = {
    ...state,
    essence: state.essence + amount,
    totalEssence: state.totalEssence + amount,
    lifetimeEssence: state.lifetimeEssence + amount,
    totalClicks: state.totalClicks + 1,
    hasClicked: true,
    clickCombo: Math.min(CLICK_COMBO_MAX, stackBefore + 1),
    clickComboTime: getClickComboWindow(state.upgrades),
  };
  return applyAchievements(next);
}

export function tick(state: GameState, deltaSeconds: number): GameState {
  if (deltaSeconds <= 0) return state;

  // Pulso esfria mesmo sem produção.
  const comboTime = state.clickComboTime > 0 ? Math.max(0, state.clickComboTime - deltaSeconds) : state.clickComboTime;
  const combo = comboTime <= 0 ? 0 : state.clickCombo;

  // Buff de evento cósmico (meteoro/eclipse): consome segundos e expira.
  const buffWasActive = state.buffTime > 0 && state.buffKind != null;
  const buffSecondsUsed = buffWasActive ? Math.min(deltaSeconds, state.buffTime) : 0;
  const buffTime = buffWasActive ? Math.max(0, state.buffTime - deltaSeconds) : state.buffTime;
  const buffExpired = buffWasActive && buffTime <= 0;
  const buffKind = buffExpired ? null : state.buffKind;
  const buffMult = buffExpired ? 1 : state.buffMult;

  // Tempo de jogo (só depois do primeiro clique; inclui catch-up de aba escondida).
  const timeDelta = state.hasClicked ? deltaSeconds : 0;
  const playTimeSeconds = state.playTimeSeconds + timeDelta;
  const runTimeSeconds = state.runTimeSeconds + timeDelta;
  const timeChanged = timeDelta > 0;

  const comboChanged = comboTime !== state.clickComboTime || combo !== state.clickCombo;
  const buffChanged = buffTime !== state.buffTime || buffKind !== state.buffKind || buffMult !== state.buffMult;

  // Produção: se o buff expirar no meio do intervalo, o resto roda na taxa base.
  const baseEps = buffWasActive
    ? getTotalEssencePerSecond({ ...state, buffKind: null, buffMult: 1, buffTime: 0 })
    : state.essencePerSecond;
  const amount = buffWasActive
    ? baseEps * state.buffMult * buffSecondsUsed + baseEps * (deltaSeconds - buffSecondsUsed)
    : baseEps * deltaSeconds;
  const produces = amount > 0;

  if (!produces && !comboChanged && !buffChanged && !timeChanged) return state;

  let next: GameState = {
    ...state,
    essence: state.essence + amount,
    totalEssence: state.totalEssence + amount,
    lifetimeEssence: state.lifetimeEssence + amount,
    clickCombo: combo,
    clickComboTime: comboTime,
    buffKind,
    buffMult,
    buffTime,
    playTimeSeconds,
    runTimeSeconds,
  };
  if (buffWasActive) next = recalcDerived(next);
  return applyAchievements(next);
}

// ---- Estágios ----

export const STAGE_THRESHOLDS = [0, 30, 200, 1000, 5000, 10_000_000] as const;
export const STAGE_NAMES = [
  'Em formação',
  'Esfriando',
  'Brotando',
  'Florescendo',
  'Mundo Vivo',
  'Mundo Radiante',
] as const;

export function getWorldStage(totalEssence: number): { name: string; level: number } {
  if (totalEssence >= STAGE_THRESHOLDS[5]) return { name: STAGE_NAMES[5], level: 5 };
  if (totalEssence >= STAGE_THRESHOLDS[4]) return { name: STAGE_NAMES[4], level: 4 };
  if (totalEssence >= STAGE_THRESHOLDS[3]) return { name: STAGE_NAMES[3], level: 3 };
  if (totalEssence >= STAGE_THRESHOLDS[2]) return { name: STAGE_NAMES[2], level: 2 };
  if (totalEssence >= STAGE_THRESHOLDS[1]) return { name: STAGE_NAMES[1], level: 1 };
  return { name: STAGE_NAMES[0], level: 0 };
}

export function isGeneratorUnlocked(totalEssence: number, def: GeneratorDef): boolean {
  return getWorldStage(totalEssence).level >= def.minStage;
}

// ---- Prestígio: Renascer ----

/** Multiplicador de custo das sementes neste ciclo (2^prestigeCount; 1 no primeiro Renascer). */
export function getPrestigeCostMultiplier(prestigeCount: number): number {
  const count = Math.max(0, Math.floor(Number.isFinite(prestigeCount) ? prestigeCount : 0));
  return Math.pow(PRESTIGE_COST_GROWTH, count);
}

/** Total mínimo na run para o próximo Renascer render pelo menos 1 semente. */
export function getPrestigeRequirement(prestigeCount: number): number {
  return Math.max(PRESTIGE_MIN_TOTAL, PRESTIGE_BASE * getPrestigeCostMultiplier(prestigeCount));
}

/**
 * Quantas Sementes de Luz o jogador ganharia ao renascer agora.
 * A partir de 5.000 de essência na run; o custo das sementes dobra a cada Renascer:
 * `floor(sqrt(total / (500 × 2^prestigeCount)))`. O primeiro Renascer (5.000) rende 3 sementes.
 */
export function getPrestigeGain(totalEssence: number, prestigeCount = 0): number {
  if (!Number.isFinite(totalEssence) || totalEssence < PRESTIGE_MIN_TOTAL) return 0;
  const cost = PRESTIGE_BASE * getPrestigeCostMultiplier(prestigeCount);
  if (totalEssence < cost) return 0;
  return Math.floor(Math.sqrt(totalEssence / cost));
}

export function canPrestige(state: GameState): boolean {
  return getPrestigeGain(state.totalEssence, state.prestigeCount) >= 1;
}

export function prestige(state: GameState): GameState {
  const gain = getPrestigeGain(state.totalEssence, state.prestigeCount);
  if (gain < 1) return state;
  const next: GameState = {
    ...state,
    essence: 0,
    totalEssence: 0,
    hasClicked: true,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    clickCombo: 0,
    clickComboTime: 0,
    runTimeSeconds: 0,
    buffKind: null,
    buffMult: 1,
    buffTime: 0,
    lightSeeds: state.lightSeeds + gain,
    prestigeCount: state.prestigeCount + 1,
  };
  return applyAchievements(recalcDerived(next));
}

// ---- Ferramentas de desenvolvimento (painel de teste no jogo) ----

export function devAddEssence(state: GameState, amount: number): GameState {
  return applyAchievements({ ...state, essence: state.essence + amount });
}

export function devAddGenerators(state: GameState, count: number): GameState {
  const generators = { ...state.generators };
  for (const def of GENERATORS) {
    generators[def.id] = Math.max(0, (generators[def.id] ?? 0) + count);
  }
  return applyAchievements(recalcDerived({ ...state, generators }));
}

export function devUnlockUpgrades(state: GameState): GameState {
  const upgrades = { ...state.upgrades };
  for (const def of UPGRADES) upgrades[def.id] = true;
  return applyAchievements(recalcDerived({ ...state, upgrades }));
}

export function devAddSeeds(state: GameState, count: number): GameState {
  return applyAchievements(recalcDerived({ ...state, lightSeeds: Math.max(0, state.lightSeeds + count) }));
}

export function devJumpStage(state: GameState, level: number): GameState {
  const clamped = Math.max(0, Math.min(STAGE_THRESHOLDS.length - 1, level));
  return applyAchievements({ ...state, totalEssence: STAGE_THRESHOLDS[clamped] });
}

export function devSimulate(state: GameState, seconds: number): GameState {
  const gain = state.essencePerSecond * seconds;
  return applyAchievements({
    ...state,
    essence: state.essence + gain,
    totalEssence: state.totalEssence + gain,
    lifetimeEssence: state.lifetimeEssence + gain,
  });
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

/** Número completo com separador de milhar (pt-BR), para quem desliga a abreviação. */
export function formatFullNumber(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  if (value < 0) return `-${formatFullNumber(-value)}`;
  return Math.floor(value).toLocaleString('pt-BR');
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
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}
