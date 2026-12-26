import type {
  AchievementDef,
  AchievementGroupId,
  AchievementId,
  BuffKind,
  ChallengeId,
  ContractMetric,
  ContractView,
  GameState,
  GeneratorDef,
  GeneratorId,
  SeedUpgradeDef,
  SeedUpgradeId,
  SpaceEventKind,
  TrailDef,
  TrailId,
  TrailTarget,
  UpgradeDef,
  UpgradeId,
} from './types.ts';
import {
  getChallengeClickBonus,
  getChallengeClickFactor,
  getChallengeProductionBonus,
  getChallengeProductionFactor,
  getChallengeDef,
  CHALLENGE_START_ESSENCE,
  isChallengeComplete,
  isChallengeUnlocked,
} from './challenges.ts';

// ---- Números gigantes: teto absoluto e escala longa brasileira ----

/** Teto absoluto dos números do jogo: acima disso tudo fica em 1e300 (nunca vira Infinity/NaN no save). */
export const MAX_GAME_NUMBER = 1e300;

/** Mantém o número em [0, MAX_GAME_NUMBER]: NaN → 0, +Infinity → teto, -Infinity/negativo → 0. */
export function clampGameNumber(value: number): number {
  if (Number.isNaN(value)) return 0;
  if (value === Number.POSITIVE_INFINITY) return MAX_GAME_NUMBER;
  if (!(value > 0)) return 0;
  return value > MAX_GAME_NUMBER ? MAX_GAME_NUMBER : value;
}

/**
 * Escala longa brasileira (cada degrau = 1000× o anterior a partir do milhão):
 * milhão 10^6, bilhão 10^9, trilhão 10^12, quatrilhão 10^15, quintilhão 10^18, sextilhão 10^21,
 * septilhão 10^24, octilhão 10^27, nonilhão 10^30, decilhão 10^33, undecilhão 10^36, duodecilhão 10^39,
 * tredecilhão 10^42, quatordecilhão 10^45 … vigintilhão 10^63. Acima disso: notação científica.
 * É a ÚNICA fonte dos nomes (conquistas usam "one/many"; `formatNumber` usa o sufixo).
 */
export const LARGE_SCALE: { exponent: number; one: string; many: string; suffix: string }[] = [
  { exponent: 6, one: 'milhão', many: 'milhões', suffix: 'M' },
  { exponent: 9, one: 'bilhão', many: 'bilhões', suffix: 'B' },
  { exponent: 12, one: 'trilhão', many: 'trilhões', suffix: 'T' },
  { exponent: 15, one: 'quatrilhão', many: 'quatrilhões', suffix: 'Qa' },
  { exponent: 18, one: 'quintilhão', many: 'quintilhões', suffix: 'Qi' },
  { exponent: 21, one: 'sextilhão', many: 'sextilhões', suffix: 'Sx' },
  { exponent: 24, one: 'septilhão', many: 'septilhões', suffix: 'Sp' },
  { exponent: 27, one: 'octilhão', many: 'octilhões', suffix: 'Oc' },
  { exponent: 30, one: 'nonilhão', many: 'nonilhões', suffix: 'No' },
  { exponent: 33, one: 'decilhão', many: 'decilhões', suffix: 'Dc' },
  { exponent: 36, one: 'undecilhão', many: 'undecilhões', suffix: 'Ud' },
  { exponent: 39, one: 'duodecilhão', many: 'duodecilhões', suffix: 'Dd' },
  { exponent: 42, one: 'tredecilhão', many: 'tredecilhões', suffix: 'Td' },
  { exponent: 45, one: 'quatordecilhão', many: 'quatordecilhões', suffix: 'Qad' },
  { exponent: 48, one: 'quindecilhão', many: 'quindecilhões', suffix: 'Qid' },
  { exponent: 51, one: 'sexdecilhão', many: 'sexdecilhões', suffix: 'Sxd' },
  { exponent: 54, one: 'septendecilhão', many: 'septendecilhões', suffix: 'Spd' },
  { exponent: 57, one: 'octodecilhão', many: 'octodecilhões', suffix: 'Ocd' },
  { exponent: 60, one: 'novendecilhão', many: 'novendecilhões', suffix: 'Nod' },
  { exponent: 63, one: 'vigintilhão', many: 'vigintilhões', suffix: 'Vg' },
];

/** Maior degrau nomeado da escala longa (tier 21 = 10^63, vigintilhão). */
const MAX_NAMED_TIER = LARGE_SCALE.length + 1;

// ---- Eras do mundo ----

export const STAGE_THRESHOLDS = [
  0, 30, 200, 1000, 5000, 10_000_000, 100_000_000_000, 1_000_000_000_000_000_000_000_000,
  1_000_000_000_000_000_000_000_000_000_000_000_000,
  100_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000_000,
] as const;
export const STAGE_NAMES = [
  'Em formação',
  'Esfriando',
  'Brotando',
  'Florescendo',
  'Mundo Vivo',
  'Mundo Radiante',
  'Mundo Estelar',
  'Mundo Singular',
  'Mundo Infinito',
  'Mundo dos Sonhos',
] as const;
export const MAX_STAGE_LEVEL = STAGE_THRESHOLDS.length - 1;

/**
 * Identidade temática de cada era (a progressão é dividida por eras com "caras" distintas):
 * 0–1 Origem (magma/cosmos primordial) → 2–3 Natureza → 4 Primitiva (tribal) → 5 Mágica →
 * 6 Tecnológica (espacial) → 7 Cósmica (singular). Usada nos divisores da loja, no HUD e nos avisos.
 */
export const STAGE_THEME_NAMES = [
  'Origem',
  'Origem',
  'Natureza',
  'Natureza',
  'Primitiva',
  'Mágica',
  'Tecnológica',
  'Cósmica',
  'Infinito',
  'Onírica',
] as const;

export function getEraTheme(level: number): string {
  const i = Math.max(0, Math.min(STAGE_THEME_NAMES.length - 1, Math.floor(Number.isFinite(level) ? level : 0)));
  return STAGE_THEME_NAMES[i];
}

/** Frase curta mostrada no aviso de evolução de cada era (o que acabou de abrir). */
export const STAGE_UNLOCK_NOTES: Record<number, string> = {
  1: 'Novo gerador: Semente Mágica',
  2: 'Novo gerador: Árvore Anciã',
  3: 'Novo gerador: Ninho de Pássaros',
  4: 'Era Primitiva: Cabana, Oficina, Templo e trilhas da vila',
  5: 'Era Mágica: tendas, ateliê e santuário encantados + Observatório, Fonte, Portal e trilhas',
  6: 'Era Tecnológica: prédios, fábrica e catedral + Foguete, Estação Orbital, Farol e Mordomo Estelar',
  7: 'Era Cósmica: torres quânticas + Forja Estelar, Manto Solar, Singularidade e Toque automático',
  8: 'Era Infinito: Quasar, Berçário Estelar e Semente do Infinito + espaço profundo',
  9: 'Era Onírica: Nuvens de Sonhos, Estrelas Adormecidas e o Coração do Cosmos',
};

/** Cada gerador desbloqueado numa era lista aqui o nome/plural usado em conquistas e textos. */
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
  // ---- Era 6: Mundo Estelar (100B de essência na run) — tecnologia espacial ----
  {
    id: 'rocket',
    name: 'Foguete Semente',
    description: 'Foguetes levam sementes e essência para a órbita do mundo.',
    baseCost: 8_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 70_000_000,
    minStage: 6,
  },
  {
    id: 'station',
    name: 'Estação Orbital',
    description: 'Uma estufa-domo em órbita cultiva o mundo visto de cima.',
    baseCost: 150_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 1_250_000_000,
    minStage: 6,
  },
  {
    id: 'beacon',
    name: 'Farol Estelar',
    description: 'Um farol que guia as sementes viajantes entre as estrelas.',
    baseCost: 2_000_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 16_000_000_000,
    minStage: 6,
  },
  // ---- Era 7: Mundo Singular (5T de essência na run) — tecnologia + magia cósmica ----
  {
    id: 'forge',
    name: 'Forja Estelar',
    description: 'Forja estrelas inteiras e colhe a essência de cada uma.',
    baseCost: 100_000_000_000_000_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 250_000_000_000_000_000,
    minStage: 7,
  },
  {
    id: 'dyson',
    name: 'Manto Solar',
    description: 'Um enxame de painéis dourados envolve o céu e colhe a luz da estrela.',
    baseCost: 2_000_000_000_000_000_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 5_000_000_000_000_000_000,
    minStage: 7,
  },
  {
    id: 'singularity',
    name: 'Singularidade',
    description: 'Um buraco negro domesticado: dobra o cosmos e devolve essência.',
    baseCost: 40_000_000_000_000_000_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 100_000_000_000_000_000_000,
    minStage: 7,
  },
  // ---- Era Infinito (8) ----
  {
    id: 'quasar',
    name: 'Núcleo de Quasar',
    description: 'Um coração galáctico que jorra energia em jatos colossais.',
    baseCost: 200_000_000_000_000_000_000_000_000_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 500_000_000_000_000_000_000_000_000_000,
    minStage: 8,
  },
  {
    id: 'nebula',
    name: 'Berçário Estelar',
    description: 'Nuvens gigantes onde estrelas nascem a cada instante.',
    baseCost: 15_000_000_000_000_000_000_000_000_000_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 3_000_000_000_000_000_000_000_000_000_000_0,
    minStage: 8,
  },
  {
    id: 'infinity',
    name: 'Semente do Infinito',
    description: 'Um universo inteiro dobrado dentro de uma semente.',
    baseCost: 800_000_000_000_000_000_000_000_000_000_000_000_000,
    costMultiplier: 1.15,
    baseProduction: 160_000_000_000_000_000_000_000_000_000_000_0,
    minStage: 8,
  },
  // ---- Era 9: Mundo dos Sonhos (100 quindecilhões = 10^50 na run) — a era onírica ----
  {
    id: 'dream',
    name: 'Nuvem de Sonhos',
    description: 'Uma nuvem macia onde o mundo sonha e cresce.',
    baseCost: 2e49,
    costMultiplier: 1.15,
    baseProduction: 5e43,
    minStage: 9,
  },
  {
    id: 'starlight',
    name: 'Estrela Adormecida',
    description: 'Dorme há bilhões de anos e transforma sonhos em luz.',
    baseCost: 1.5e51,
    costMultiplier: 1.15,
    baseProduction: 3e45,
    minStage: 9,
  },
  {
    id: 'heart',
    name: 'Coração do Cosmos',
    description: 'O coração pulsante de tudo o que existe: bate uma vez e o mundo floresce.',
    baseCost: 8e52,
    costMultiplier: 1.15,
    baseProduction: 1.6e47,
    minStage: 9,
  },
];

/**
 * "Milagres do Jardim": upgrades únicos novos espalhados por TODAS as eras (1 a 9), preenchendo
 * as eras antigas com mais opções de compra (segundos ×2 para os geradores clássicos, offline e Pulso
 * nas eras 1–3, cliques, eventos e Toque automático nas eras 6–9). Entram no catálogo
 * junto com os 54 anteriores e são ordenados por custo (o teste garante a ordem).
 */
const GARDEN_MIRACLES: UpgradeDef[] = [
  // Era 1 · Esfriando
  { id: 'mist', name: 'Névoa Noturna', description: 'Com a aba fechada o mundo floresce por mais tempo: limite offline ×1,5 (8h → 12h).', cost: 4_000, target: 'offlineCap', multiplier: 1.5, minStage: 1 },
  { id: 'warm_rain', name: 'Chuva Morna', description: 'Gotas de Chuva produzem o dobro.', cost: 1_600, target: 'generator', generatorId: 'rain', multiplier: 2, minStage: 1 },
  // Era 2 · Brotando
  { id: 'seed_song', name: 'Canto das Sementes', description: 'Sementes Mágicas produzem o dobro.', cost: 4_500, target: 'generator', generatorId: 'seed', multiplier: 2, minStage: 2 },
  { id: 'sap', name: 'Seiva Doce', description: 'O Pulso acumula até 6 pilhas (×2,2 no valor do clique, antes ×2).', cost: 40_000, target: 'comboCap', multiplier: 1.2, minStage: 2 },
  { id: 'grove', name: 'Bosque Frondoso', description: 'Árvores Anciãs produzem o dobro.', cost: 20_000, target: 'generator', generatorId: 'tree', multiplier: 2, minStage: 2 },
  // Era 3 · Florescendo
  { id: 'forest_touch', name: 'Toque da Floresta', description: 'Seu clique gera o dobro de essência.', cost: 36_000, target: 'click', multiplier: 2, minStage: 3 },
  { id: 'bloom', name: 'Florescer Pleno', description: 'O Pulso demora 50% mais para esfriar: 1,3s → 1,95s entre cliques.', cost: 600_000, target: 'combo', multiplier: 1.5, minStage: 3 },
  { id: 'golden_flock', name: 'Revoada Dourada', description: 'Ninhos de Pássaros produzem o dobro.', cost: 95_000, target: 'generator', generatorId: 'bird', multiplier: 2, minStage: 3 },
  // Era 4 · Mundo Vivo
  { id: 'village_bells', name: 'Sinos da Vila', description: 'Cabanas produzem o dobro.', cost: 420_000, target: 'generator', generatorId: 'village', multiplier: 2, minStage: 4 },
  { id: 'masons', name: 'Mestres de Obra', description: 'Oficinas produzem o dobro.', cost: 3_200_000, target: 'generator', generatorId: 'workshop', multiplier: 2, minStage: 4 },
  { id: 'choir', name: 'Coro do Templo', description: 'Templos produzem o dobro.', cost: 16_000_000, target: 'generator', generatorId: 'temple', multiplier: 2, minStage: 4 },
  // Era 5 · Mundo Radiante
  { id: 'star_map', name: 'Mapa das Estrelas', description: 'Observatórios produzem o dobro.', cost: 180_000_000, target: 'generator', generatorId: 'observatory', multiplier: 2, minStage: 5 },
  { id: 'youth_spring', name: 'Fonte da Juventude', description: 'Fontes dos Desejos produzem o dobro.', cost: 1_800_000_000, target: 'generator', generatorId: 'fountain', multiplier: 2, minStage: 5 },
  // Era 6 · Mundo Estelar
  { id: 'twin_portal', name: 'Portal Gêmeo', description: 'Portais Estelares produzem o dobro.', cost: 22_000_000_000, target: 'generator', generatorId: 'portal', multiplier: 2, minStage: 6 },
  { id: 'sky_harvest', name: 'Colheita do Céu', description: 'Buffs de eventos cósmicos ficam 25% mais fortes.', cost: 60_000_000_000, target: 'eventPower', multiplier: 1.25, minStage: 6 },
  { id: 'star_fleet', name: 'Frota Estelar', description: 'Foguetes Sementes produzem o dobro.', cost: 180_000_000_000, target: 'generator', generatorId: 'rocket', multiplier: 2, minStage: 6 },
  // Era 7 · Mundo Singular
  { id: 'sky_calendar', name: 'Calendário Cósmico', description: 'Eventos cósmicos duram 50% mais (a chuva de estrelas rende 50% mais).', cost: 1.2e25, target: 'eventDuration', multiplier: 1.5, minStage: 7 },
  { id: 'cosmic_hand', name: 'Mão Cósmica', description: 'Seu clique gera o dobro de essência.', cost: 2.5e25, target: 'click', multiplier: 2, minStage: 7 },
  // Era 8 · Mundo Infinito
  { id: 'steward_eternal', name: 'Mordomo Eterno', description: 'Cada toque automático do Mordomo rende o dobro de essência.', cost: 6e37, target: 'autoClickPower', multiplier: 2, minStage: 8 },
  { id: 'comet_rain', name: 'Chuva de Cometas', description: 'Buffs de eventos cósmicos ficam 25% mais fortes.', cost: 4e38, target: 'eventPower', multiplier: 1.25, minStage: 8 },
  // Era 9 · Mundo dos Sonhos
  { id: 'dream_hand', name: 'Mão dos Sonhos', description: 'Seu clique gera o dobro de essência.', cost: 4e51, target: 'click', multiplier: 2, minStage: 9 },
  { id: 'steward_dream', name: 'Mordomo dos Sonhos', description: 'Cada toque automático do Mordomo rende o dobro de essência.', cost: 6e53, target: 'autoClickPower', multiplier: 2, minStage: 9 },
];

const UPGRADE_LIST: UpgradeDef[] = [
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
    minStage: 4,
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
  // ---- Upgrades do Mundo Radiante ----
  {
    id: 'sky_eyes',
    name: 'Olhos no Céu',
    description: 'Eventos cósmicos duram 50% mais (a chuva de estrelas rende 50% mais).',
    cost: 7_000_000,
    target: 'eventDuration',
    multiplier: 1.5,
    minStage: 5,
  },
  {
    id: 'tree_radiant',
    name: 'Árvores Radiantes',
    description: 'As Árvores Anciãs viram árvores de luz cintilante (nova forma): produzem o dobro.',
    cost: 9_000_000,
    target: 'generator',
    generatorId: 'tree',
    multiplier: 2,
    minStage: 5,
  },
  {
    id: 'heart',
    name: 'Coração do Mundo',
    description: 'Toda produção automática aumenta em 50%.',
    cost: 12_000_000,
    target: 'global',
    multiplier: 1.5,
    minStage: 5,
  },
  {
    id: 'bird_spirits',
    name: 'Pássaros de Luz',
    description: 'Os Ninho de Pássaros viram casas de pássaros de luz (nova forma): produzem o dobro.',
    cost: 15_000_000,
    target: 'generator',
    generatorId: 'bird',
    multiplier: 2,
    minStage: 5,
  },
  {
    id: 'village_tents',
    name: 'Tendas Encantadas',
    description: 'As Cabanas viram tendas mágicas de um acampamento feérico (nova forma): produzem o dobro.',
    cost: 20_000_000,
    target: 'generator',
    generatorId: 'village',
    multiplier: 2,
    minStage: 5,
  },
  {
    id: 'pulse_max',
    name: 'Pulso Maior',
    description: 'O Pulso acumula até 10 pilhas (x3 no valor do clique, antes x2).',
    cost: 25_000_000,
    target: 'comboCap',
    multiplier: 2,
    minStage: 5,
  },
  {
    id: 'workshop_arcane',
    name: 'Ateliê Arcano',
    description: 'A Oficina vira um ateliê de magia com caldeirão e torre (nova forma): produz o dobro.',
    cost: 28_000_000,
    target: 'generator',
    generatorId: 'workshop',
    multiplier: 2,
    minStage: 5,
  },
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
    id: 'temple_sanctuary',
    name: 'Santuário Arcano',
    description: 'O Templo vira um santuário de cristais flutuantes (nova forma): produz o dobro.',
    cost: 45_000_000,
    target: 'generator',
    generatorId: 'temple',
    multiplier: 2,
    minStage: 5,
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
    id: 'comet',
    name: 'Toque de Cometa',
    description: 'Seu clique gera o dobro de essência.',
    cost: 600_000_000,
    target: 'click',
    multiplier: 2,
    minStage: 5,
  },
  {
    id: 'pulse_flow',
    name: 'Pulso Contínuo',
    description: 'O Pulso demora o dobro para esfriar: 2,2s → 4,4s entre cliques.',
    cost: 1_000_000_000,
    target: 'combo',
    multiplier: 2,
    minStage: 5,
  },
  {
    id: 'cosmos',
    name: 'Coração do Cosmos',
    description: 'Toda produção automática aumenta em 50%.',
    cost: 1_500_000_000,
    target: 'global',
    multiplier: 1.5,
    minStage: 5,
  },
  {
    id: 'sky_echo',
    name: 'Ecos do Cosmos',
    description: 'Buffs de eventos cósmicos ficam 25% mais fortes.',
    cost: 4_000_000_000,
    target: 'eventPower',
    multiplier: 1.25,
    minStage: 5,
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
  // ---- Upgrades do Mundo Estelar ----
  {
    id: 'tree_circuit',
    name: 'Árvores de Circuito',
    description: 'As árvores viram árvores de circuito neon (nova forma): produzem o dobro.',
    cost: 15_000_000_000,
    target: 'generator',
    generatorId: 'tree',
    multiplier: 2,
    minStage: 6,
  },
  {
    id: 'bird_drones',
    name: 'Drones Alados',
    description: 'Os pássaros viram drones alados (nova forma): produzem o dobro.',
    cost: 20_000_000_000,
    target: 'generator',
    generatorId: 'bird',
    multiplier: 2,
    minStage: 6,
  },
  {
    id: 'village_towers',
    name: 'Prédios Estelares',
    description: 'A vila vira prédios de vidro e aço com janelas acesas (nova forma): produzem o dobro.',
    cost: 25_000_000_000,
    target: 'generator',
    generatorId: 'village',
    multiplier: 2,
    minStage: 6,
  },
  {
    id: 'workshop_reactor',
    name: 'Fábrica Estelar',
    description: 'O ateliê vira uma fábrica estelar de fusão (nova forma): produz o dobro.',
    cost: 30_000_000_000,
    target: 'generator',
    generatorId: 'workshop',
    multiplier: 2,
    minStage: 6,
  },
  {
    id: 'constellation',
    name: 'Constelação Viva',
    description: 'Toda produção automática aumenta em 50%.',
    cost: 40_000_000_000,
    target: 'global',
    multiplier: 1.5,
    minStage: 6,
  },
  {
    id: 'temple_starlight',
    name: 'Catedral Estelar',
    description: 'O templo vira uma catedral de luz tecnológica (nova forma): produz o dobro.',
    cost: 45_000_000_000,
    target: 'generator',
    generatorId: 'temple',
    multiplier: 2,
    minStage: 6,
  },
  {
    id: 'fuel',
    name: 'Motor de Estrelas',
    description: 'Foguetes Sementes produzem o dobro.',
    cost: 120_000_000_000,
    target: 'generator',
    generatorId: 'rocket',
    multiplier: 2,
  },
  {
    id: 'greenhouse',
    name: 'Estufa Pressurizada',
    description: 'Estações Orbitais produzem o dobro.',
    cost: 2_500_000_000_000,
    target: 'generator',
    generatorId: 'station',
    multiplier: 2,
  },
  {
    id: 'prism',
    name: 'Prisma do Farol',
    description: 'Faróis Estelares produzem o dobro.',
    cost: 35_000_000_000_000,
    target: 'generator',
    generatorId: 'beacon',
    multiplier: 2,
  },
  // ---- Upgrades do Mundo Singular ----
  {
    id: 'bellows',
    name: 'Foles Cósmicos',
    description: 'Forjas Estelares produzem o dobro.',
    cost: 1_500_000_000_000_000_000_000_000,
    target: 'generator',
    generatorId: 'forge',
    multiplier: 2,
  },
  {
    id: 'village_spires',
    name: 'Torres Quânticas',
    description: 'Os prédios viram torres quânticas cristalinas que flutuam sobre a cidade (nova forma): produzem o dobro.',
    cost: 2_000_000_000_000_000_000_000_000,
    target: 'generator',
    generatorId: 'village',
    multiplier: 2,
    minStage: 7,
  },
  {
    id: 'steward_wind',
    name: 'Mordomo Ágil',
    description: 'O Toque automático do Mordomo fica 50% mais rápido: 1,5s → 1,0s entre toques.',
    cost: 4_000_000_000_000_000_000_000_000,
    target: 'autoClickRate',
    multiplier: 1.5,
    minStage: 7,
  },
  {
    id: 'swarm',
    name: 'Enxame Solar',
    description: 'Mantos Solares produzem o dobro.',
    cost: 30_000_000_000_000_000_000_000_000,
    target: 'generator',
    generatorId: 'dyson',
    multiplier: 2,
  },
  {
    id: 'steward_hands',
    name: 'Mãos Cósmicas',
    description: 'Cada Toque automático do Mordomo rende o dobro de essência.',
    cost: 60_000_000_000_000_000_000_000_000,
    target: 'autoClickPower',
    multiplier: 2,
    minStage: 7,
  },
  {
    id: 'awakening',
    name: 'Despertar do Cosmos',
    description: 'Toda produção automática dobra.',
    cost: 150_000_000_000_000_000_000_000_000,
    target: 'global',
    multiplier: 2,
    minStage: 7,
  },
  {
    id: 'horizon',
    name: 'Horizonte de Eventos',
    description: 'Singularidades produzem o dobro.',
    cost: 600_000_000_000_000_000_000_000_000,
    target: 'generator',
    generatorId: 'singularity',
    multiplier: 2,
  },
  {
    id: 'steward_harmony',
    name: 'Harmonia do Mordomo',
    description:
      'O Toque automático vira um clique com Pulso: soma pilha (até o teto), usa o multiplicador do Pulso e renova a janela.',
    cost: 2_000_000_000_000_000_000_000_000_000,
    target: 'autoClickPulso',
    multiplier: 1,
    minStage: 7,
  },
  {
    id: 'steward_overclock',
    name: 'Mordomo Infatigável',
    description: 'Cada ciclo do Toque automático ganha +1 toque (dois toques por ciclo, além dos Mordomos extras).',
    cost: 8_000_000_000_000_000_000_000_000_000,
    target: 'autoClickExtra',
    multiplier: 1,
    minStage: 7,
  },
  {
    id: 'steward_ascendant',
    name: 'Mordomo Ascendente',
    description: 'Cada toque automático do Mordomo rende o dobro de essência.',
    cost: 30_000_000_000_000_000_000_000_000_000,
    target: 'autoClickPower',
    multiplier: 2,
    minStage: 7,
  },
  // ---- Upgrades do Mundo Infinito (era 8) ----
  {
    id: 'quasar_jet',
    name: 'Jato Relativístico',
    description: 'Núcleos de Quasar produzem o dobro.',
    cost: 5_000_000_000_000_000_000_000_000_000_000_000_000,
    target: 'generator',
    generatorId: 'quasar',
    multiplier: 2,
  },
  {
    id: 'nebula_bloom',
    name: 'Berço de Estrelas',
    description: 'Berçários Estelares produzem o dobro.',
    cost: 300_000_000_000_000_000_000_000_000_000_000_000_000,
    target: 'generator',
    generatorId: 'nebula',
    multiplier: 2,
  },
  {
    id: 'eternal_bloom',
    name: 'Florescer Eterno',
    description: 'Toda produção automática dobra, para sempre.',
    cost: 1_500_000_000_000_000_000_000_000_000_000_000_000_000,
    target: 'global',
    multiplier: 2,
    minStage: 8,
  },
  {
    id: 'infinity_spark',
    name: 'Faísca do Infinito',
    description: 'Sementes do Infinito produzem o dobro.',
    cost: 20_000_000_000_000_000_000_000_000_000_000_000_000_000,
    target: 'generator',
    generatorId: 'infinity',
    multiplier: 2,
  },
  // ---- Upgrades do Mundo dos Sonhos (era 9) ----
  {
    id: 'dream_spinner',
    name: 'Fiandeira de Sonhos',
    description: 'Nuvens de Sonhos produzem o dobro.',
    cost: 5e50,
    target: 'generator',
    generatorId: 'dream',
    multiplier: 2,
  },
  {
    id: 'star_awakening',
    name: 'Despertar das Estrelas',
    description: 'Estrelas Adormecidas produzem o dobro.',
    cost: 3e52,
    target: 'generator',
    generatorId: 'starlight',
    multiplier: 2,
  },
  {
    id: 'cosmic_dream',
    name: 'Sonho Cósmico',
    description: 'Toda produção automática dobra, para sempre.',
    cost: 1.5e53,
    target: 'global',
    multiplier: 2,
    minStage: 9,
  },
  {
    id: 'heartbeat',
    name: 'Batimento Eterno',
    description: 'Corações do Cosmos produzem o dobro.',
    cost: 2e54,
    target: 'generator',
    generatorId: 'heart',
    multiplier: 2,
  },
  ...GARDEN_MIRACLES,
];
/** Catálogo de upgrades únicos em ordem de custo (base + Mundo dos Sonhos + Milagres do Jardim). */
export const UPGRADES: UpgradeDef[] = UPGRADE_LIST.sort((a, b) => a.cost - b.cost);

// ---- Relíquias de Luz: melhorias permanentes compradas com Sementes de Luz ----
// A moeda é o SALDO (`lightSeeds`); o bônus passivo de +2% por semente usa o TOTAL já ganho
// (`totalLightSeeds`), então gastar sementes nunca reduz a produção. Nada aqui zera no Renascer.

export const SEED_UPGRADES: SeedUpgradeDef[] = [
  {
    id: 'steward_extra',
    name: 'Mordomo Extra',
    description: 'Contrata mais um Mordomo para o Toque automático: +1 toque por ciclo (além do primeiro).',
    maxLevel: 5,
    costs: [150, 450, 1_200, 3_000, 7_500],
    effectPerLevel: 1,
  },
  {
    id: 'titan_touch',
    name: 'Toque do Titã',
    description: '+50% no valor de cada toque no mundo (clique manual e Toque automático) por nível.',
    maxLevel: 5,
    costs: [100, 300, 800, 2_000, 5_000],
    effectPerLevel: 0.5,
  },
  {
    id: 'eternal_root',
    name: 'Raiz Eterna',
    description: '+10% de produção global por nível. Vale para todos os geradores, para sempre.',
    maxLevel: 5,
    costs: [200, 600, 1_600, 4_000, 10_000],
    effectPerLevel: 0.1,
  },
  {
    id: 'light_harvest',
    name: 'Colheita de Luz',
    description: 'Cada Renascer rende +10% de Sementes de Luz por nível (e reduz o total exigido para a 1ª semente).',
    maxLevel: 5,
    costs: [250, 750, 2_000, 5_000, 12_000],
    effectPerLevel: 0.1,
  },
  {
    id: 'deep_dream',
    name: 'Sonho Profundo',
    description: 'O mundo produz por mais tempo com a aba fechada: +4h no limite offline por nível.',
    maxLevel: 3,
    costs: [300, 1_000, 3_000],
    effectPerLevel: 4,
  },
  {
    id: 'steward_mastery',
    name: 'Mestre dos Mordomos',
    description: 'O Toque automático fica +20% mais rápido por nível (acumula com Mordomo Ágil; mínimo de 250ms).',
    maxLevel: 5,
    costs: [400, 1_200, 3_500, 9_000, 20_000],
    effectPerLevel: 0.2,
  },
  {
    id: 'echo_eternal',
    name: 'Eco Eterno',
    description: 'O Eco da Época fica +10% mais forte por nível (+25% por era passada vira +25% × bônus).',
    maxLevel: 5,
    costs: [500, 1_500, 4_000, 10_000, 24_000],
    effectPerLevel: 0.1,
  },
  {
    id: 'event_dominion',
    name: 'Senhor dos Eventos',
    description: 'Eventos cósmicos ficam +25% mais fortes por nível (meteoros, eclipses, auroras, supernovas).',
    maxLevel: 4,
    costs: [300, 900, 2_500, 6_000],
    effectPerLevel: 0.25,
  },
  {
    id: 'pulse_fountain',
    name: 'Fonte de Pulso',
    description: 'O Pulso ganha +2 pilhas máximas por nível.',
    maxLevel: 4,
    costs: [250, 800, 2_000, 5_000],
    effectPerLevel: 2,
  },
  {
    id: 'contract_star',
    name: 'Estrela dos Contratos',
    description: 'Cada Contrato Cósmico paga +1 Semente de Luz por nível.',
    maxLevel: 4,
    costs: [600, 1_800, 5_000, 12_000],
    effectPerLevel: 1,
  },
  {
    id: 'mission_bloom',
    name: 'Flor das Missões',
    description: 'Cada missão diária resgatada paga +1 Semente de Luz por nível (o bônus das 3 do dia não muda).',
    maxLevel: 3,
    costs: [800, 2_400, 6_000],
    effectPerLevel: 1,
  },
  {
    id: 'wish_luck',
    name: 'Desejo Eterno',
    description:
      'Orbes de Desejo ficam +25% mais fortes por nível: mais essência no desejo, Frenesi maior e mais sementes.',
    maxLevel: 4,
    costs: [500, 1_500, 4_000, 9_000],
    effectPerLevel: 0.25,
  },
  {
    id: 'wish_compass',
    name: 'Bússola dos Desejos',
    description: 'Orbes de Desejo aparecem 8% mais rápido e duram +2s na cena por nível (a pausa mínima continua).',
    maxLevel: 4,
    costs: [300, 900, 2_500, 6_000],
    effectPerLevel: 0.08,
  },
];

export function emptySeedUpgrades(): Record<SeedUpgradeId, number> {
  return {
    steward_extra: 0,
    titan_touch: 0,
    eternal_root: 0,
    light_harvest: 0,
    deep_dream: 0,
    steward_mastery: 0,
    echo_eternal: 0,
    event_dominion: 0,
    pulse_fountain: 0,
    contract_star: 0,
    mission_bloom: 0,
    wish_luck: 0,
    wish_compass: 0,
  };
}

export function getSeedUpgradeDef(id: SeedUpgradeId): SeedUpgradeDef | undefined {
  return SEED_UPGRADES.find((def) => def.id === id);
}

/** Nível de uma relíquia (tolerante a saves antigos/parciais), limitado ao máximo. */
export function getSeedUpgradeLevel(
  seedUpgrades: Partial<Record<SeedUpgradeId, number>> | undefined | null,
  id: SeedUpgradeId,
): number {
  const def = getSeedUpgradeDef(id);
  if (!def) return 0;
  const raw = seedUpgrades && typeof seedUpgrades === 'object' ? seedUpgrades[id] : 0;
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : 0;
  return Math.max(0, Math.min(def.maxLevel, n));
}

/** Efeito numérico atual de uma relíquia: nível × effectPerLevel (0 se não comprada). */
export function getSeedUpgradeBonus(
  seedUpgrades: Partial<Record<SeedUpgradeId, number>> | undefined | null,
  id: SeedUpgradeId,
): number {
  const def = getSeedUpgradeDef(id);
  if (!def) return 0;
  return getSeedUpgradeLevel(seedUpgrades, id) * def.effectPerLevel;
}

/** Custo (em Sementes de Luz) do próximo nível; null se já está no máximo. */
export function getSeedUpgradeCost(def: SeedUpgradeDef, level: number): number | null {
  const lv = Math.max(0, Math.min(def.maxLevel, Math.floor(Number.isFinite(level) ? level : 0)));
  if (lv >= def.maxLevel) return null;
  return def.costs[lv] ?? def.costs[def.costs.length - 1] ?? null;
}

/** Total de Sementes de Luz já ganhas (base do bônus passivo); nunca menor que o saldo. */
export function getLifetimeSeeds(
  state: Pick<GameState, 'lightSeeds'> & { totalLightSeeds?: number },
): number {
  const total = typeof state.totalLightSeeds === 'number' && Number.isFinite(state.totalLightSeeds) ? state.totalLightSeeds : 0;
  const balance = typeof state.lightSeeds === 'number' && Number.isFinite(state.lightSeeds) ? state.lightSeeds : 0;
  return Math.max(balance, total);
}

export function canBuySeedUpgrade(
  state: Pick<GameState, 'lightSeeds' | 'seedUpgrades'>,
  def: SeedUpgradeDef,
): boolean {
  const level = getSeedUpgradeLevel(state.seedUpgrades, def.id);
  const cost = getSeedUpgradeCost(def, level);
  return cost != null && state.lightSeeds >= cost;
}

/** Compra um nível de uma relíquia: gasta o saldo de sementes e preserva o total (bônus passivo). */
export function buySeedUpgrade(state: GameState, id: SeedUpgradeId): GameState {
  const def = getSeedUpgradeDef(id);
  if (!def) return state;
  const level = getSeedUpgradeLevel(state.seedUpgrades, def.id);
  const cost = getSeedUpgradeCost(def, level);
  if (cost == null || state.lightSeeds < cost) return state;
  const next: GameState = {
    ...state,
    lightSeeds: clampGameNumber(state.lightSeeds - cost),
    seedUpgrades: { ...emptySeedUpgrades(), ...state.seedUpgrades, [def.id]: level + 1 },
  };
  return applyAchievements(recalcDerived(next));
}

function formatSeedHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return `${String(rounded).replace('.', ',')}h`;
}

/** Texto curto do efeito de uma relíquia no nível indicado (para a Loja das Sementes). */
export function formatSeedUpgradeEffect(def: SeedUpgradeDef, level: number): string {
  const lv = Math.max(0, Math.min(def.maxLevel, Math.floor(Number.isFinite(level) ? level : 0)));
  switch (def.id) {
    case 'steward_extra':
      return `${1 + lv} ${lv === 0 ? 'toque por ciclo' : 'toques por ciclo'}`;
    case 'titan_touch':
      return `+${Math.round(lv * def.effectPerLevel * 100)}% no valor do clique`;
    case 'eternal_root':
      return `+${Math.round(lv * def.effectPerLevel * 100)}% de produção global`;
    case 'light_harvest':
      return `+${Math.round(lv * def.effectPerLevel * 100)}% de Sementes de Luz ao Renascer`;
    case 'deep_dream': {
      const hours = lv * def.effectPerLevel;
      const base = OFFLINE_CAP_BASE_SECONDS / 3600;
      return `+${formatSeedHours(hours)} no limite offline (total ${formatSeedHours(base + hours)})`;
    }
    case 'steward_mastery':
      return `+${Math.round(lv * def.effectPerLevel * 100)}% de velocidade do Toque automático`;
    case 'echo_eternal':
      return `Eco da Época +${Math.round(lv * def.effectPerLevel * 100)}%`;
    case 'event_dominion':
      return `+${Math.round(lv * def.effectPerLevel * 100)}% de força dos eventos`;
    case 'pulse_fountain':
      return `+${Math.round(lv * def.effectPerLevel)} pilhas máximas de Pulso`;
    case 'contract_star':
      return `+${Math.round(lv * def.effectPerLevel)} Semente(s) por Contrato`;
    case 'mission_bloom':
      return `+${Math.round(lv * def.effectPerLevel)} Semente(s) por missão diária`;
    case 'wish_luck':
      return `Força dos Orbes de Desejo +${Math.round(lv * def.effectPerLevel * 100)}%`;
    case 'wish_compass':
      // os multiplicadores moram em wishes.ts (WISH_COMPASS_*); aqui é só o texto curto da loja
      return `Orbes ${Math.round(lv * 8)}% mais frequentes e +${lv * 2}s na cena`;
  }
}

// ---- Trilhas de aprimoramento (upgrades repetíveis com vários níveis) ----
// Cada nível é um upgrade do catálogo. O primeiro nível usa `baseCost`; o custo do
// nível seguinte é sempre o anterior × `costMultiplier`. Zera no Renascer, como os geradores.

const GENERATOR_TRAILS: { def: GeneratorDef; name: string; baseCost: number; costMultiplier: number }[] = [
  { def: GENERATORS[0], name: 'Chuva Densa', baseCost: 2_400, costMultiplier: 25 },
  { def: GENERATORS[1], name: 'Sementes Férteis', baseCost: 12_000, costMultiplier: 25 },
  { def: GENERATORS[2], name: 'Raízes Eternas', baseCost: 60_000, costMultiplier: 25 },
  { def: GENERATORS[3], name: 'Voo Alto', baseCost: 280_000, costMultiplier: 25 },
  { def: GENERATORS[4], name: 'Vilas Prósperas', baseCost: 1_400_000, costMultiplier: 25 },
  { def: GENERATORS[5], name: 'Oficinas Mecânicas', baseCost: 7_200_000, costMultiplier: 25 },
  { def: GENERATORS[6], name: 'Templos Sagrados', baseCost: 40_000_000, costMultiplier: 25 },
  { def: GENERATORS[7], name: 'Céus Profundos', baseCost: 360_000_000, costMultiplier: 25 },
  { def: GENERATORS[8], name: 'Águas Milagrosas', baseCost: 6_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[9], name: 'Passagens Estáveis', baseCost: 60_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[10], name: 'Frotas Semente', baseCost: 400_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[11], name: 'Estufas Orbitais', baseCost: 7_500_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[12], name: 'Luz Constante', baseCost: 100_000_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[13], name: 'Forjas Atômicas', baseCost: 5_000_000_000_000_000_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[14], name: 'Mantos Dourados', baseCost: 100_000_000_000_000_000_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[15], name: 'Horizontes Infinitos', baseCost: 2_000_000_000_000_000_000_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[16], name: 'Jatos Eternos', baseCost: 5_000_000_000_000_000_000_000_000_000_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[17], name: 'Nascimento Estelar', baseCost: 400_000_000_000_000_000_000_000_000_000_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[18], name: 'Eternidade', baseCost: 20_000_000_000_000_000_000_000_000_000_000_000_000_000, costMultiplier: 25 },
  { def: GENERATORS[19], name: 'Nuvens Eternas', baseCost: 5e51, costMultiplier: 25 },
  { def: GENERATORS[20], name: 'Estrelas Vivas', baseCost: 4e53, costMultiplier: 25 },
  { def: GENERATORS[21], name: 'Corações Infinitos', baseCost: 2e55, costMultiplier: 25 },
];

export const TRAIL_GENERATOR_MAX_LEVEL = 14;

const extraTrails: TrailDef[] = [
  {
    id: 'global',
    name: 'Sinfonia Cósmica',
    description: 'Toda produção automática ×1,5 por nível.',
    target: 'global',
    baseCost: 500_000,
    costMultiplier: 30,
    multiplier: 1.5,
    maxLevel: 21,
    minStage: 4,
  },
  {
    id: 'click',
    name: 'Toque Radiante',
    description: 'Valor do clique ×1,25 por nível.',
    target: 'click',
    baseCost: 2_000,
    costMultiplier: 60,
    multiplier: 1.25,
    maxLevel: 7,
    minStage: 2,
  },
  {
    id: 'comboWindow',
    name: 'Respiração do Pulso',
    description: 'Janela do Pulso ×1,5 por nível.',
    target: 'comboWindow',
    baseCost: 25_000,
    costMultiplier: 40,
    multiplier: 1.5,
    maxLevel: 3,
    minStage: 4,
  },
  {
    id: 'comboMax',
    name: 'Pulso Expansivo',
    description: '+1 pilha máxima de Pulso por nível.',
    target: 'comboMax',
    baseCost: 100_000,
    costMultiplier: 50,
    multiplier: 1,
    maxLevel: 5,
    minStage: 4,
  },
  {
    id: 'eventPower',
    name: 'Ecos do Cosmos',
    description: 'Buffs de eventos cósmicos +15% por nível.',
    target: 'eventPower',
    baseCost: 30_000_000,
    costMultiplier: 20,
    multiplier: 1.15,
    maxLevel: 5,
    minStage: 5,
  },
  {
    id: 'eventDuration',
    name: 'Olho que Tudo Vê',
    description: 'Eventos cósmicos duram +20% por nível.',
    target: 'eventDuration',
    baseCost: 12_000_000,
    costMultiplier: 20,
    multiplier: 1.2,
    maxLevel: 4,
    minStage: 5,
  },
  {
    id: 'offlineCap',
    name: 'Cálice Eterno',
    description: 'Limite offline ×2 por nível (8h → 16h → 32h; com o Cálice da Lua, até 96h).',
    target: 'offlineCap',
    baseCost: 8_000_000,
    costMultiplier: 1000,
    multiplier: 2,
    maxLevel: 2,
    minStage: 5,
  },
];

export const TRAILS: TrailDef[] = [
  ...GENERATOR_TRAILS.map((t) => ({
    id: `gen_${t.def.id}` as TrailId,
    name: t.name,
    description: `Produção de ${t.def.name} ×2 por nível.`,
    target: 'generator' as TrailTarget,
    generatorId: t.def.id,
    baseCost: t.baseCost,
    costMultiplier: t.costMultiplier,
    multiplier: 2,
    maxLevel: TRAIL_GENERATOR_MAX_LEVEL,
    minStage: t.def.minStage,
  })),
  ...extraTrails,
];

export const TRAIL_IDS = TRAILS.map((t) => t.id);

/** Total de níveis de trilha do catálogo (cada nível conta como um upgrade). */
export const TRAIL_LEVELS_TOTAL = TRAILS.reduce((sum, t) => sum + t.maxLevel, 0);
/** Tamanho do catálogo de upgrades: únicos + níveis de trilha (300+). */
export const UPGRADE_CATALOG_SIZE = UPGRADES.length + TRAIL_LEVELS_TOTAL;

// ---- Eco da Época: geradores de eras anteriores ficam +25% mais fortes por era passada ----
export const ERA_ECHO_BONUS = 0.25;

/**
 * Multiplicador de eco de um gerador da era `minStage` quando o mundo está na era `eraLevel`.
 * "Eco Eterno" (relíquia): +10% no bônus por era passada por nível.
 */
export function getEraEchoMultiplier(
  minStage: number,
  eraLevel: number,
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): number {
  const passed = Math.max(0, Math.floor(eraLevel) - Math.max(0, Math.floor(minStage)));
  const bonus = ERA_ECHO_BONUS * (1 + getSeedUpgradeBonus(seedUpgrades, 'echo_eternal'));
  return 1 + bonus * passed;
}

// ---- Formas das eras: upgrades que transformam construções/animais antigos ----
// Cada "forma" é um upgrade único (target 'generator', ×2, minStage da era). Quando comprado, o
// gerador passa a exibir outro nome/descrição e outra arte (tendas mágicas → prédios → torres etc.).
// A forma ativa é sempre a de maior era entre as compradas (independente da ordem de compra).

export type GeneratorFormTheme = 'base' | 'magic' | 'tech' | 'singular';

export type GeneratorFormDef = {
  generatorId: GeneratorId;
  upgradeId: UpgradeId;
  /** era em que a forma é liberada (minStage do upgrade) */
  era: number;
  /** nome exibido do gerador nessa forma */
  name: string;
  /** descrição exibida no card do gerador nessa forma */
  description: string;
  theme: Exclude<GeneratorFormTheme, 'base'>;
};

/** Ordenado por gerador e era crescente (a última comprada encontrada é a forma ativa). */
export const GENERATOR_FORMS: GeneratorFormDef[] = [
  {
    generatorId: 'tree',
    upgradeId: 'tree_radiant',
    era: 5,
    name: 'Árvore Radiante',
    description: 'Árvores de luz cintilante que iluminam o mundo.',
    theme: 'magic',
  },
  {
    generatorId: 'tree',
    upgradeId: 'tree_circuit',
    era: 6,
    name: 'Árvore de Circuito',
    description: 'Árvores de neon com circuitos vivos pulsando.',
    theme: 'tech',
  },
  {
    generatorId: 'bird',
    upgradeId: 'bird_spirits',
    era: 5,
    name: 'Pássaro de Luz',
    description: 'Pássaros feitos de pura luz encantada.',
    theme: 'magic',
  },
  {
    generatorId: 'bird',
    upgradeId: 'bird_drones',
    era: 6,
    name: 'Drone Alado',
    description: 'Drones mecânicos que patrulham o céu do mundo.',
    theme: 'tech',
  },
  {
    generatorId: 'village',
    upgradeId: 'village_tents',
    era: 5,
    name: 'Tenda Mágica',
    description: 'Tendas encantadas de um acampamento feérico.',
    theme: 'magic',
  },
  {
    generatorId: 'village',
    upgradeId: 'village_towers',
    era: 6,
    name: 'Prédio Estelar',
    description: 'Prédios de vidro e aço com janelas acesas.',
    theme: 'tech',
  },
  {
    generatorId: 'village',
    upgradeId: 'village_spires',
    era: 7,
    name: 'Torre Quântica',
    description: 'Torres cristalinas flutuando sobre a cidade.',
    theme: 'singular',
  },
  {
    generatorId: 'workshop',
    upgradeId: 'workshop_arcane',
    era: 5,
    name: 'Ateliê Arcano',
    description: 'Um ateliê de magia com caldeirão e torre.',
    theme: 'magic',
  },
  {
    generatorId: 'workshop',
    upgradeId: 'workshop_reactor',
    era: 6,
    name: 'Fábrica Estelar',
    description: 'Uma fábrica de fusão que nunca para.',
    theme: 'tech',
  },
  {
    generatorId: 'temple',
    upgradeId: 'temple_sanctuary',
    era: 5,
    name: 'Santuário Arcano',
    description: 'Cristais flutuantes guardando a fé do mundo.',
    theme: 'magic',
  },
  {
    generatorId: 'temple',
    upgradeId: 'temple_starlight',
    era: 6,
    name: 'Catedral Estelar',
    description: 'Uma catedral de luz tecnológica mirando as estrelas.',
    theme: 'tech',
  },
];

export type GeneratorFormState = {
  /** 'base' ou o id do upgrade da forma ativa */
  form: 'base' | UpgradeId;
  name: string;
  description: string;
  /** era da forma ativa (ou a era do próprio gerador, na forma base) */
  era: number;
  theme: GeneratorFormTheme;
};

/** Forma ativa de um gerador conforme os upgrades de forma já comprados. */
export function getGeneratorForm(
  upgrades: Record<UpgradeId, boolean>,
  generatorId: GeneratorId,
): GeneratorFormState {
  const def = GENERATORS.find((g) => g.id === generatorId);
  let result: GeneratorFormState = {
    form: 'base',
    name: def?.name ?? generatorId,
    description: def?.description ?? '',
    era: def?.minStage ?? 0,
    theme: 'base',
  };
  for (const f of GENERATOR_FORMS) {
    if (f.generatorId !== generatorId) continue;
    if (upgrades[f.upgradeId] === true) {
      result = { form: f.upgradeId, name: f.name, description: f.description, era: f.era, theme: f.theme };
    }
  }
  return result;
}

export function getGeneratorDisplayName(upgrades: Record<UpgradeId, boolean>, generatorId: GeneratorId): string {
  return getGeneratorForm(upgrades, generatorId).name;
}

// ---- Conquistas (cada uma dá +1% de produção permanente) ----

export const ACHIEVEMENT_BONUS = 0.01;
export const PRESTIGE_SEED_BONUS = 0.02;
/** base da curva de prestígio: ganho = floor(sqrt(total / (PRESTIGE_BASE × custo do ciclo))) */
export const PRESTIGE_BASE = 500;
/** sementes por década de essência acima do custo do ciclo (ganho logarítmico) */
export const PRESTIGE_SEED_RATE = 10;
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
// Novos eventos (surgem conforme a era): aurora (buff longo), cometa (sementes) e supernova (jackpot).
export const AURORA_BUFF_MULT = 1.5;
export const AURORA_BUFF_SECONDS = 30;
export const SUPERNOVA_BONUS_SECONDS = 120;
export const COMET_SEEDS_BASE = 2;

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

/**
 * Sorteio ponderado de evento espacial. As eras liberam eventos novos:
 * - era 0-3: clássicos — meteoro 45%, chuva de estrelas 35%, eclipse 20%;
 * - era 4-5: + aurora e cometa — meteoro 33%, chuva 25%, eclipse 17%, aurora 15%, cometa 10%;
 * - era 6+: + supernova — meteoro 29%, chuva 22%, eclipse 14%, aurora 15%, cometa 10%, supernova 10%.
 */
export function pickSpaceEventKind(random: number, eraLevel = 0): SpaceEventKind {
  const r = Math.min(0.999999, Math.max(0, random));
  const era = Math.max(0, Math.floor(Number.isFinite(eraLevel) ? eraLevel : 0));
  if (era < 4) {
    if (r < 0.45) return 'meteor';
    if (r < 0.8) return 'shooting';
    return 'eclipse';
  }
  if (era < 6) {
    if (r < 0.33) return 'meteor';
    if (r < 0.58) return 'shooting';
    if (r < 0.75) return 'eclipse';
    if (r < 0.9) return 'aurora';
    return 'comet';
  }
  if (r < 0.29) return 'meteor';
  if (r < 0.51) return 'shooting';
  if (r < 0.65) return 'eclipse';
  if (r < 0.8) return 'aurora';
  if (r < 0.9) return 'comet';
  return 'supernova';
}

const totalGeneratorsOwned = (state: GameState): number =>
  GENERATORS.reduce((sum, def) => sum + (state.generators[def.id] ?? 0), 0);

const CORE_ACHIEVEMENTS: Omit<AchievementDef, 'group'>[] = [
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
    description: 'Ganhe 50 Sementes de Luz no total (contando as já gastas).',
    check: (s) => getLifetimeSeeds(s) >= 50,
  },
  {
    id: 'light_250',
    name: 'Jardim de Estrelas',
    description: 'Ganhe 250 Sementes de Luz no total (contando as já gastas).',
    check: (s) => getLifetimeSeeds(s) >= 250,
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

// ---- Conquistas: 32 históricas + novas manuais + centenas geradas por marcos (300+) ----

const CORE_GROUPS: Record<string, AchievementGroupId> = {
  first_touch: 'clicks',
  clicker_50: 'clicks',
  first_rain: 'gen_rain',
  garden: 'builder',
  tree_friend: 'gen_tree',
  first_upgrade: 'upgrades',
  all_upgrades: 'upgrades',
  milestone: 'builder',
  essence_1k: 'lifetime',
  essence_10k: 'lifetime',
  essence_100k: 'lifetime',
  stage_bloom: 'era',
  living_world: 'era',
  first_hut: 'gen_village',
  village: 'gen_village',
  first_workshop: 'gen_workshop',
  first_temple: 'gen_temple',
  birdsong: 'gen_bird',
  prestige_first: 'prestige',
  prestige_3: 'prestige',
  essence_1m: 'lifetime',
  essence_100m: 'lifetime',
  essence_10b: 'lifetime',
  light_50: 'seeds',
  light_250: 'seeds',
  prestige_5: 'prestige',
  prestige_10: 'prestige',
  radiant_world: 'era',
  first_observatory: 'gen_observatory',
  first_fountain: 'gen_fountain',
  first_portal: 'gen_portal',
  stargazer: 'gen_observatory',
};

export const ACHIEVEMENT_GROUP_ORDER: AchievementGroupId[] = [
  'era',
  ...GENERATORS.map((g) => `gen_${g.id}` as AchievementGroupId),
  'clicks',
  'lifetime',
  'seeds',
  'prestige',
  'events',
  'upgrades',
  'builder',
  'time',
  'missions',
  'wishes',
];

export const ACHIEVEMENT_GROUP_TITLES: Record<AchievementGroupId, string> = {
  era: 'Eras do Mundo',
  gen_rain: 'Gotas de Chuva',
  gen_seed: 'Sementes Mágicas',
  gen_tree: 'Árvores Anciãs',
  gen_bird: 'Ninhos de Pássaros',
  gen_village: 'Cabanas & Vila',
  gen_workshop: 'Oficinas',
  gen_temple: 'Templos',
  gen_observatory: 'Observatórios',
  gen_fountain: 'Fontes dos Desejos',
  gen_portal: 'Portais Estelares',
  gen_rocket: 'Foguetes Sementes',
  gen_station: 'Estações Orbitais',
  gen_beacon: 'Faróis Estelares',
  gen_forge: 'Forjas Estelares',
  gen_dyson: 'Mantos Solares',
  gen_singularity: 'Singularidades',
  gen_quasar: 'Núcleos de Quasar',
  gen_nebula: 'Berçários Estelares',
  gen_infinity: 'Sementes do Infinito',
  gen_dream: 'Nuvens de Sonhos',
  gen_starlight: 'Estrelas Adormecidas',
  gen_heart: 'Corações do Cosmos',
  clicks: 'Toques & Pulso',
  lifetime: 'Colheita de Essência',
  seeds: 'Sementes de Luz',
  prestige: 'Ciclos de Renascer',
  events: 'Céu em Movimento',
  upgrades: 'Milagres & Trilhas',
  builder: 'Construção',
  time: 'Jornada',
  missions: 'Missões Diárias',
  wishes: 'Orbes de Desejo',
};

const ROMAN = [
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX',
  'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV',
];

const GENERATOR_PLURALS: Record<GeneratorId, string> = {
  rain: 'Gotas de Chuva',
  seed: 'Sementes Mágicas',
  tree: 'Árvores Anciãs',
  bird: 'Ninhos de Pássaros',
  village: 'Cabanas',
  workshop: 'Oficinas',
  temple: 'Templos',
  observatory: 'Observatórios',
  fountain: 'Fontes dos Desejos',
  portal: 'Portais Estelares',
  rocket: 'Foguetes Sementes',
  station: 'Estações Orbitais',
  beacon: 'Faróis Estelares',
  forge: 'Forjas Estelares',
  dyson: 'Mantos Solares',
  singularity: 'Singularidades',
  quasar: 'Núcleos de Quasar',
  nebula: 'Berçários Estelares',
  infinity: 'Sementes do Infinito',
  dream: 'Nuvens de Sonhos',
  starlight: 'Estrelas Adormecidas',
  heart: 'Corações do Cosmos',
};

/** Escada de unidades por gerador (10 níveis); níveis já cobertos por conquistas antigas são pulados. */
const OWN_TIERS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500];
const HANDCRAFTED_GEN_TIERS: Partial<Record<GeneratorId, number[]>> = {
  rain: [1],
  tree: [10],
  bird: [10],
  village: [1],
  workshop: [1],
  temple: [1],
  observatory: [1, 10],
  fountain: [1],
  portal: [1],
  rocket: [1],
  station: [1],
  beacon: [1],
  forge: [1],
  dyson: [1],
  singularity: [1],
  quasar: [1],
  nebula: [1],
  infinity: [1],
  dream: [1],
  starlight: [1],
  heart: [1],
};

function essenceAchievementName(exponent: number): string {
  const group = Math.floor(exponent / 3) * 3;
  const mult = Math.round(10 ** (exponent - group));
  const word = LARGE_SCALE.find((entry) => entry.exponent === group);
  if (!word) return `${exponent} de essência`;
  if (mult === 1) return `Um ${word.one} de essência`;
  if (mult === 10) return `Dez ${word.many} de essência`;
  return `Cem ${word.many} de essência`;
}

function generatedAchievements(): AchievementDef[] {
  const list: AchievementDef[] = [];

  // 1) Por gerador: 5, 10, 25, 50, 100, 250, 500, 1000 e 2500 unidades (+ níveis manuais antigos)
  for (const def of GENERATORS) {
    const plural = GENERATOR_PLURALS[def.id];
    const skip = HANDCRAFTED_GEN_TIERS[def.id] ?? [];
    let romanIndex = 0;
    for (const threshold of OWN_TIERS) {
      if (skip.includes(threshold)) continue;
      const name = `${plural} ${ROMAN[romanIndex++]}`;
      const target = Math.floor(threshold);
      list.push({
        id: `own_${def.id}_${target}`,
        name,
        description: `Tenha ${target.toLocaleString('pt-BR')} ${plural} no mundo.`,
        group: `gen_${def.id}`,
        check: (s) => (s.generators[def.id] ?? 0) >= target,
      });
    }
  }

  // 2) Essência vitalícia (10M, 1B, 100B, 1T ... 1 quatordecilhão = 10^45)
  const lifetimeExponents = [7, 9, ...Array.from({ length: 35 }, (_, i) => 11 + i)];
  for (const exponent of lifetimeExponents) {
    const target = 10 ** exponent;
    list.push({
      id: `lifetime_1e${exponent}`,
      name: essenceAchievementName(exponent),
      description: `Gere ${formatNumber(target)} de essência no total.`,
      group: 'lifetime',
      check: (s) => s.lifetimeEssence >= target,
    });
  }

  // 3) Sementes de Luz (10 ... 2,5M)
  const seedTiers = [10, 25, 100, 500, 1000, 2500, 5000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000, 2_500_000];
  seedTiers.forEach((target, i) => {
    list.push({
      id: `seeds_${target}`,
      name: `Colheita de Luz ${ROMAN[i]}`,
      description: `Ganhe ${target.toLocaleString('pt-BR')} Sementes de Luz no total.`,
      group: 'seeds',
      check: (s) => getLifetimeSeeds(s) >= target,
    });
  });

  // 4) Ciclos de Renascer (2, 4, 6, 8, 12 ... 500)
  const prestigeTiers = [2, 4, 6, 8, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 300, 500];
  prestigeTiers.forEach((target, i) => {
    list.push({
      id: `prestige_${target}`,
      name: `Renascimento ${ROMAN[i]}`,
      description: `Renasça o mundo ${target} vezes.`,
      group: 'prestige',
      check: (s) => s.prestigeCount >= target,
    });
  });

  // 5) Cliques (10 ... 1M)
  const clickTiers = [10, 25, 100, 250, 500, 1000, 2500, 5000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];
  clickTiers.forEach((target, i) => {
    list.push({
      id: `clicks_${target}`,
      name: `Toques em série ${ROMAN[i]}`,
      description: `Dê ${target.toLocaleString('pt-BR')} cliques no mundo.`,
      group: 'clicks',
      check: (s) => s.totalClicks >= target,
    });
  });

  // 6) Eventos cósmicos presenciados
  const eventTiers = [1, 3, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10_000];
  eventTiers.forEach((target, i) => {
    list.push({
      id: `events_${target}`,
      name: `Observador do céu ${ROMAN[i]}`,
      description: `Presencie ${target.toLocaleString('pt-BR')} eventos cósmicos.`,
      group: 'events',
      check: (s) => s.eventsSeen >= target,
    });
  });

  // 7) Upgrades comprados no total (únicos + níveis de trilha)
  const upgradeTiers = [5, 10, 20, 35, 50, 75, 100, 125, 150, 175, 200, 225, 250, 275, 300];
  upgradeTiers.forEach((target, i) => {
    list.push({
      id: `upgrades_${target}`,
      name: `Coletânea de milagres ${ROMAN[i]}`,
      description: `Tenha ${target} upgrades no total (únicos + níveis de trilha).`,
      group: 'upgrades',
      check: (s) => countOwnedUpgrades(s) >= target,
    });
  });

  // 8) Total de geradores construídos
  const builderTiers = [25, 50, 100, 250, 500, 1000, 2500, 5000, 10_000, 25_000, 50_000, 100_000, 250_000];
  builderTiers.forEach((target, i) => {
    list.push({
      id: `builders_${target}`,
      name: `Construtora ${ROMAN[i]}`,
      description: `Tenha ${target.toLocaleString('pt-BR')} geradores no total.`,
      group: 'builder',
      check: (s) => totalGeneratorsOwned(s) >= target,
    });
  });

  // 9) Tempo de jogo (1h ... 1 mês)
  const timeTiers: [number, string][] = [
    [3600, 'Uma hora de mundo'],
    [6 * 3600, 'Seis horas de mundo'],
    [24 * 3600, 'Um dia de mundo'],
    [3 * 24 * 3600, 'Três dias de mundo'],
    [7 * 24 * 3600, 'Uma semana de mundo'],
    [14 * 24 * 3600, 'Duas semanas de mundo'],
    [30 * 24 * 3600, 'Um mês de mundo'],
  ];
  timeTiers.forEach(([target, name]) => {
    list.push({
      id: `time_${target}`,
      name,
      description: `Jogue por ${formatDuration(target)} no total.`,
      group: 'time',
      check: (s) => s.playTimeSeconds >= target,
    });
  });

  return list;
}

/** Conquistas manuais novas (eras 6/7, trilhas e visão geral) — entram junto das 32 históricas. */
const NEW_CORE_ACHIEVEMENTS: Omit<AchievementDef, 'group'>[] = [
  {
    id: 'first_trail',
    name: 'Primeiro passo da trilha',
    description: 'Compre o primeiro nível de uma trilha.',
    check: (s) => countTrailLevels(s.trails) >= 1,
  },
  {
    id: 'first_rocket',
    name: 'Rumo às estrelas',
    description: 'Construa um Foguete Semente.',
    check: (s) => (s.generators.rocket ?? 0) >= 1,
  },
  {
    id: 'first_station',
    name: 'Jardim em órbita',
    description: 'Ponha uma Estação Orbital no céu.',
    check: (s) => (s.generators.station ?? 0) >= 1,
  },
  {
    id: 'first_beacon',
    name: 'Luz que guia',
    description: 'Acenda um Farol Estelar.',
    check: (s) => (s.generators.beacon ?? 0) >= 1,
  },
  {
    id: 'era_stellar',
    name: 'Mundo Estelar',
    description: 'Alcance o estágio Mundo Estelar.',
    check: (s) => s.totalEssence >= STAGE_THRESHOLDS[6],
  },
  {
    id: 'first_forge',
    name: 'Forja acesa',
    description: 'Acenda uma Forja Estelar.',
    check: (s) => (s.generators.forge ?? 0) >= 1,
  },
  {
    id: 'first_dyson',
    name: 'Manto de luz',
    description: 'Monte um Manto Solar.',
    check: (s) => (s.generators.dyson ?? 0) >= 1,
  },
  {
    id: 'first_singularity',
    name: 'Além do horizonte',
    description: 'Domestique uma Singularidade.',
    check: (s) => (s.generators.singularity ?? 0) >= 1,
  },
  {
    id: 'era_singular',
    name: 'Mundo Singular',
    description: 'Alcance o estágio Mundo Singular.',
    check: (s) => s.totalEssence >= STAGE_THRESHOLDS[7],
  },
  {
    id: 'all_buildings',
    name: 'Mundo completo',
    description: 'Tenha pelo menos 1 de cada gerador do mundo.',
    check: (s) => GENERATORS.every((g) => (s.generators[g.id] ?? 0) >= 1),
  },
  {
    id: 'all_trails',
    name: 'Sinfonia perfeita',
    description: 'Leve todas as trilhas de aprimoramento ao nível máximo.',
    check: (s) => TRAILS.every((t) => (s.trails[t.id] ?? 0) >= t.maxLevel),
  },
  {
    id: 'first_quasar',
    name: 'Coração galáctico',
    description: 'Acenda um Núcleo de Quasar.',
    check: (s) => (s.generators.quasar ?? 0) >= 1,
  },
  {
    id: 'first_nebula',
    name: 'Berçário de estrelas',
    description: 'Monte um Berçário Estelar.',
    check: (s) => (s.generators.nebula ?? 0) >= 1,
  },
  {
    id: 'first_infinity',
    name: 'Semente do infinito',
    description: 'Plante uma Semente do Infinito.',
    check: (s) => (s.generators.infinity ?? 0) >= 1,
  },
  {
    id: 'era_infinity',
    name: 'Mundo Infinito',
    description: 'Alcance o estágio Mundo Infinito.',
    check: (s) => s.totalEssence >= STAGE_THRESHOLDS[8],
  },
  {
    id: 'first_dream',
    name: 'Sonhador',
    description: 'Compre uma Nuvem de Sonhos.',
    check: (s) => (s.generators.dream ?? 0) >= 1,
  },
  {
    id: 'first_starlight',
    name: 'Estrela que acorda',
    description: 'Compre uma Estrela Adormecida.',
    check: (s) => (s.generators.starlight ?? 0) >= 1,
  },
  {
    id: 'first_heart',
    name: 'Coração do mundo',
    description: 'Compre um Coração do Cosmos.',
    check: (s) => (s.generators.heart ?? 0) >= 1,
  },
  {
    id: 'era_dream',
    name: 'Mundo dos Sonhos',
    description: 'Alcance o estágio Mundo dos Sonhos.',
    check: (s) => s.totalEssence >= STAGE_THRESHOLDS[9],
  },
  {
    id: 'first_aurora',
    name: 'Luz dançante',
    description: 'Presencie uma aurora cósmica.',
    check: (s) => (s.eventFlags.aurora ?? 0) >= 1,
  },
  {
    id: 'first_comet',
    name: 'Presente do céu',
    description: 'Veja um cometa de sementes passar.',
    check: (s) => (s.eventFlags.comet ?? 0) >= 1,
  },
  {
    id: 'first_supernova',
    name: 'Fim de uma estrela',
    description: 'Presencie uma supernova.',
    check: (s) => (s.eventFlags.supernova ?? 0) >= 1,
  },
  {
    id: 'all_relics',
    name: 'Colecionador de Luz',
    description: 'Leve todas as relíquias da Loja das Sementes ao nível máximo.',
    check: (s) => SEED_UPGRADES.every((d) => getSeedUpgradeLevel(s.seedUpgrades, d.id) >= d.maxLevel),
  },
  {
    id: 'first_mission',
    name: 'Missão cumprida',
    description: 'Resgate sua primeira missão diária.',
    check: (s) => s.missionsClaimedTotal >= 1,
  },
  {
    id: 'missions_25',
    name: 'Rotina cósmica',
    description: 'Resgate 25 missões diárias.',
    check: (s) => s.missionsClaimedTotal >= 25,
  },
  {
    id: 'missions_100',
    name: 'Centurião do dia',
    description: 'Resgate 100 missões diárias.',
    check: (s) => s.missionsClaimedTotal >= 100,
  },
  {
    id: 'missions_streak_3',
    name: 'Três dias de sol',
    description: 'Complete as 3 missões diárias por 3 dias seguidos.',
    check: (s) => s.missionStreak >= 3,
  },
  {
    id: 'missions_streak_7',
    name: 'Semana radiante',
    description: 'Complete as 3 missões diárias por 7 dias seguidos.',
    check: (s) => s.missionStreak >= 7,
  },
  {
    id: 'missions_streak_30',
    name: 'Mês de colheita',
    description: 'Complete as 3 missões diárias por 30 dias seguidos.',
    check: (s) => s.missionStreak >= 30,
  },
  {
    id: 'first_wish',
    name: 'Desejo realizado',
    description: 'Colete seu primeiro Orbe de Desejo.',
    check: (s) => (s.wishesCaught ?? 0) >= 1,
  },
  {
    id: 'wishes_10',
    name: 'Caçador de desejos',
    description: 'Colete 10 Orbes de Desejo.',
    check: (s) => (s.wishesCaught ?? 0) >= 10,
  },
  {
    id: 'wishes_50',
    name: 'Estrela da sorte',
    description: 'Colete 50 Orbes de Desejo.',
    check: (s) => (s.wishesCaught ?? 0) >= 50,
  },
  {
    id: 'wishes_100',
    name: 'Lenda dos desejos',
    description: 'Colete 100 Orbes de Desejo.',
    check: (s) => (s.wishesCaught ?? 0) >= 100,
  },
];

const NEW_CORE_GROUPS: Record<string, AchievementGroupId> = {
  first_trail: 'upgrades',
  first_rocket: 'gen_rocket',
  first_station: 'gen_station',
  first_beacon: 'gen_beacon',
  era_stellar: 'era',
  first_forge: 'gen_forge',
  first_dyson: 'gen_dyson',
  first_singularity: 'gen_singularity',
  era_singular: 'era',
  all_buildings: 'builder',
  all_trails: 'upgrades',
  first_quasar: 'gen_quasar',
  first_nebula: 'gen_nebula',
  first_infinity: 'gen_infinity',
  era_infinity: 'era',
  first_dream: 'gen_dream',
  first_starlight: 'gen_starlight',
  first_heart: 'gen_heart',
  era_dream: 'era',
  first_aurora: 'events',
  first_comet: 'events',
  first_supernova: 'events',
  all_relics: 'seeds',
  first_mission: 'missions',
  missions_25: 'missions',
  missions_100: 'missions',
  missions_streak_3: 'missions',
  missions_streak_7: 'missions',
  missions_streak_30: 'missions',
  first_wish: 'wishes',
  wishes_10: 'wishes',
  wishes_50: 'wishes',
  wishes_100: 'wishes',
};

const CORE_TYPED: AchievementDef[] = [
  ...CORE_ACHIEVEMENTS.map((a) => ({ ...a, group: CORE_GROUPS[a.id] ?? ('era' as AchievementGroupId) })),
  ...NEW_CORE_ACHIEVEMENTS.map((a) => ({ ...a, group: NEW_CORE_GROUPS[a.id] ?? ('era' as AchievementGroupId) })),
];

export const ACHIEVEMENTS: AchievementDef[] = [...CORE_TYPED, ...generatedAchievements()];

export const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.id);

export const ACHIEVEMENT_CATALOG_SIZE = ACHIEVEMENT_IDS.length;

function emptyAchievements(): Record<AchievementId, boolean> {
  return ACHIEVEMENTS.reduce(
    (acc, def) => {
      acc[def.id] = false;
      return acc;
    },
    {} as Record<AchievementId, boolean>,
  );
}

function emptyTrails(): Record<TrailId, number> {
  return TRAILS.reduce(
    (acc, def) => {
      acc[def.id] = 0;
      return acc;
    },
    {} as Record<TrailId, number>,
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
  eventFlags: { meteor: 0, shooting: 0, eclipse: 0, aurora: 0, comet: 0, supernova: 0 },
  wishesCaught: 0,
  maxEraReached: 0,
  challengesDone: { touch: false, roots: false, calm: false },
  activeChallenge: null,
  buffKind: null,
  buffMult: 1,
  buffTime: 0,
  lightSeeds: 0,
  totalLightSeeds: 0,
  seedUpgrades: emptySeedUpgrades(),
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
    rocket: 0,
    station: 0,
    beacon: 0,
    forge: 0,
    dyson: 0,
    singularity: 0,
    quasar: 0,
    nebula: 0,
    infinity: 0,
    dream: 0,
    starlight: 0,
    heart: 0,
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
    sky_eyes: false,
    heart: false,
    pulse_max: false,
    lens: false,
    waters: false,
    comet: false,
    pulse_flow: false,
    cosmos: false,
    fuel: false,
    sky_echo: false,
    alignment: false,
    constellation: false,
    greenhouse: false,
    prism: false,
    bellows: false,
    swarm: false,
    awakening: false,
    horizon: false,
    tree_radiant: false,
    bird_spirits: false,
    village_tents: false,
    workshop_arcane: false,
    temple_sanctuary: false,
    tree_circuit: false,
    bird_drones: false,
    village_towers: false,
    workshop_reactor: false,
    temple_starlight: false,
    village_spires: false,
    steward_wind: false,
    steward_hands: false,
    steward_harmony: false,
    steward_overclock: false,
    steward_ascendant: false,
    quasar_jet: false,
    nebula_bloom: false,
    eternal_bloom: false,
    infinity_spark: false,
    dream_spinner: false,
    star_awakening: false,
    cosmic_dream: false,
    heartbeat: false,
    mist: false,
    warm_rain: false,
    seed_song: false,
    sap: false,
    grove: false,
    forest_touch: false,
    bloom: false,
    golden_flock: false,
    village_bells: false,
    masons: false,
    choir: false,
    star_map: false,
    youth_spring: false,
    twin_portal: false,
    star_fleet: false,
    sky_harvest: false,
    cosmic_hand: false,
    sky_calendar: false,
    steward_eternal: false,
    comet_rain: false,
    dream_hand: false,
    steward_dream: false,
  },
  trails: emptyTrails(),
  achievements: emptyAchievements(),
  contractsDone: 0,
  missionsDay: '',
  missions: [],
  missionStreak: 0,
  missionLastCompleteDay: '',
  missionsClaimedTotal: 0,
};

// ---- Trilhas de aprimoramento: custo, nível e compra ----

/** Custo para comprar o próximo nível (o `level` é o nível atual, 0-based). */
export function getTrailCost(def: TrailDef, level: number): number {
  return Math.ceil(def.baseCost * Math.pow(def.costMultiplier, Math.max(0, Math.floor(level))));
}

/** Nível atual de uma trilha (tolerante a saves antigos/sem o campo). */
export function getTrailLevel(
  trails: Partial<Record<TrailId, number>> | undefined | null,
  id: TrailId,
): number {
  const raw = trails && typeof trails === 'object' ? trails[id] : 0;
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : 0;
  return Math.max(0, n);
}

export function getTrailDef(id: TrailId): TrailDef | undefined {
  return TRAILS.find((t) => t.id === id);
}

/** Multiplicador de efeito da trilha no nível atual (para trilhas multiplicativas). */
export function getTrailMultiplier(def: TrailDef, level: number): number {
  return Math.pow(def.multiplier, getTrailLevel({ [def.id]: level } as Partial<Record<TrailId, number>>, def.id));
}

export function countTrailLevels(trails: Partial<Record<TrailId, number>> | undefined | null): number {
  let total = 0;
  for (const def of TRAILS) total += Math.min(def.maxLevel, getTrailLevel(trails, def.id));
  return total;
}

/** Upgrades comprados no total: únicos + níveis de trilha (base das conquistas e contratos). */
export function countOwnedUpgrades(state: Pick<GameState, 'upgrades' | 'trails'>): number {
  let total = 0;
  for (const def of UPGRADES) if (state.upgrades[def.id]) total++;
  return total + countTrailLevels(state.trails);
}

export function isTrailUnlocked(state: Pick<GameState, 'totalEssence'>, def: TrailDef): boolean {
  return getWorldStage(state.totalEssence).level >= def.minStage;
}

export function canBuyTrail(state: GameState, def: TrailDef): boolean {
  const level = getTrailLevel(state.trails, def.id);
  return (
    level < def.maxLevel &&
    isTrailUnlocked(state, def) &&
    state.essence >= getTrailCost(def, level)
  );
}

export function buyTrail(state: GameState, id: TrailId): GameState {
  const def = getTrailDef(id);
  if (!def) return state;
  const level = getTrailLevel(state.trails, def.id);
  if (level >= def.maxLevel || !isTrailUnlocked(state, def)) return state;
  const cost = getTrailCost(def, level);
  if (state.essence < cost) return state;
  const next: GameState = {
    ...state,
    essence: state.essence - cost,
    trails: { ...state.trails, [def.id]: level + 1 },
  };
  return applyAchievements(recalcDerived(next));
}

export function getGeneratorCost(def: GeneratorDef, owned: number): number {
  return Math.ceil(def.baseCost * Math.pow(def.costMultiplier, owned));
}

/**
 * Valor base de um clique: 1 + 8% da produção/s × upgrades de clique × trilha de clique
 * (Toque Radiante) × relíquia "Toque do Titã" (+50% por nível, permanente).
 */
export function getClickValue(
  state: Pick<GameState, 'upgrades' | 'essencePerSecond'> & {
    trails?: Partial<Record<TrailId, number>>;
    seedUpgrades?: Partial<Record<SeedUpgradeId, number>>;
    challengesDone?: Partial<Record<ChallengeId, boolean>>;
    activeChallenge?: ChallengeId | null;
  },
): number {
  // "Raízes Pacientes": cliques não geram essência (só a produção automática trabalha).
  if (getChallengeClickFactor(state.activeChallenge) <= 0) return 0;
  let value = 1 + CLICK_EPS_SHARE * Math.max(0, state.essencePerSecond);
  for (const def of UPGRADES) {
    if (def.target === 'click' && state.upgrades[def.id]) value *= def.multiplier;
  }
  const trail = getTrailDef('click');
  if (trail) value *= Math.pow(trail.multiplier, getTrailLevel(state.trails, 'click'));
  value *= 1 + getSeedUpgradeBonus(state.seedUpgrades, 'titan_touch');
  // bônus permanente do desafio "Mãos de Luz" (+25% no clique)
  value *= getChallengeClickBonus(state.challengesDone);
  return value;
}

/** Janela (em segundos) para o próximo clique continuar o Pulso; "Pulso Firme"/"Pulso Contínuo" e a trilha ampliam. */
export function getClickComboWindow(
  upgrades: GameState['upgrades'],
  trails?: Partial<Record<TrailId, number>>,
): number {
  let window = CLICK_COMBO_WINDOW;
  for (const def of UPGRADES) {
    if (def.target === 'combo' && upgrades[def.id]) window *= def.multiplier;
  }
  const trail = getTrailDef('comboWindow');
  if (trail) window *= Math.pow(trail.multiplier, getTrailLevel(trails, 'comboWindow'));
  return window;
}

/**
 * Pilhas máximas do Pulso: 5 base; "Pulso Maior" dobra o teto (10 pilhas, x3) e a trilha
 * "Pulso Expansivo" soma +1 pilha por nível.
 */
export function getClickComboMax(
  upgrades: GameState['upgrades'],
  trails?: Partial<Record<TrailId, number>>,
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): number {
  let base = CLICK_COMBO_MAX;
  for (const def of UPGRADES) {
    if (def.target === 'comboCap' && upgrades[def.id]) base *= def.multiplier;
  }
  // "Pulso Maior" (dobra a base) + trilha Pulso Expansivo (+1/nível) + Fonte de Pulso (+2/nível, relíquia)
  return (
    Math.max(1, Math.round(base)) +
    getTrailLevel(trails, 'comboMax') +
    Math.round(getSeedUpgradeBonus(seedUpgrades, 'pulse_fountain'))
  );
}

/**
 * Limite de ganho offline em segundos: 8h base, x3 com o Cálice da Lua, x2 por nível do
 * Cálice Eterno e +4h por nível da relíquia "Sonho Profundo" (permanente).
 */
export const OFFLINE_CAP_BASE_SECONDS = 8 * 60 * 60;

export function getOfflineCapSeconds(
  upgrades: GameState['upgrades'],
  trails?: Partial<Record<TrailId, number>>,
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): number {
  let cap = OFFLINE_CAP_BASE_SECONDS;
  for (const def of UPGRADES) {
    if (def.target === 'offlineCap' && upgrades[def.id]) cap *= def.multiplier;
  }
  const trail = getTrailDef('offlineCap');
  if (trail) cap *= Math.pow(trail.multiplier, getTrailLevel(trails, 'offlineCap'));
  return cap + getSeedUpgradeBonus(seedUpgrades, 'deep_dream') * 3600;
}

/** Duração dos eventos cósmicos: "Olhos no Céu" x1,5 e trilha "Olho que Tudo Vê" x1,2 por nível. */
export function getEventDurationMultiplier(
  upgrades: GameState['upgrades'],
  trails?: Partial<Record<TrailId, number>>,
): number {
  let mult = 1;
  for (const def of UPGRADES) {
    if (def.target === 'eventDuration' && upgrades[def.id]) mult *= def.multiplier;
  }
  const trail = getTrailDef('eventDuration');
  if (trail) mult *= Math.pow(trail.multiplier, getTrailLevel(trails, 'eventDuration'));
  return mult;
}

/**
 * Força dos eventos: "Ecos do Cosmos" x1,25, trilha "Ecos do Cosmos" x1,15 por nível e a
 * relíquia permanente "Senhor dos Eventos" (+25% por nível).
 */
export function getEventPowerMultiplier(
  upgrades: GameState['upgrades'],
  trails?: Partial<Record<TrailId, number>>,
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): number {
  let mult = 1;
  for (const def of UPGRADES) {
    if (def.target === 'eventPower' && upgrades[def.id]) mult *= def.multiplier;
  }
  const trail = getTrailDef('eventPower');
  if (trail) mult *= Math.pow(trail.multiplier, getTrailLevel(trails, 'eventPower'));
  return mult * (1 + getSeedUpgradeBonus(seedUpgrades, 'event_dominion'));
}

/** Multiplicador do Pulso: cada clique rápido na sequência soma +20%, até o máximo de pilhas. */
export function getClickComboMultiplier(
  state: Pick<GameState, 'clickCombo' | 'clickComboTime'> & {
    upgrades?: GameState['upgrades'];
    trails?: Partial<Record<TrailId, number>>;
    seedUpgrades?: Partial<Record<SeedUpgradeId, number>>;
  },
): number {
  const max = state.upgrades
    ? getClickComboMax(state.upgrades, state.trails, state.seedUpgrades)
    : CLICK_COMBO_MAX;
  const stacks = state.clickComboTime > 0 ? Math.max(0, Math.min(max, state.clickCombo)) : 0;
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

/**
 * Multiplicador global: conquistas (+1% cada) × Sementes de Luz (+2% por semente GANHA, mesmo
 * as já gastas na Loja das Sementes — vale o total histórico) × relíquia "Raiz Eterna" (+10% por nível).
 */
export function getGlobalMultiplier(
  state: Pick<GameState, 'achievements' | 'lightSeeds'> & {
    totalLightSeeds?: number;
    seedUpgrades?: Partial<Record<SeedUpgradeId, number>>;
  },
): number {
  const ach = 1 + ACHIEVEMENT_BONUS * countUnlockedAchievements(state.achievements);
  const seeds = 1 + PRESTIGE_SEED_BONUS * getLifetimeSeeds(state);
  const root = 1 + getSeedUpgradeBonus(state.seedUpgrades, 'eternal_root');
  return ach * seeds * root;
}

/**
 * Multiplicador de um gerador: upgrades globais e dele, marcos (25/50/...), Eco da Época
 * (+25% por era passada desde a era do gerador), trilha do próprio gerador e trilha global.
 */
export function getGeneratorMultiplier(
  state: Pick<GameState, 'upgrades' | 'totalEssence'> & {
    trails?: Partial<Record<TrailId, number>>;
    seedUpgrades?: Partial<Record<SeedUpgradeId, number>>;
  },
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
  const genDef = GENERATORS.find((g) => g.id === generatorId);
  mult *= getEraEchoMultiplier(genDef?.minStage ?? 0, getWorldStage(state.totalEssence ?? 0).level, state.seedUpgrades);

  const genTrail = getTrailDef(`gen_${generatorId}` as TrailId);
  if (genTrail) mult *= Math.pow(genTrail.multiplier, getTrailLevel(state.trails, genTrail.id));
  const globalTrail = getTrailDef('global');
  if (globalTrail) mult *= Math.pow(globalTrail.multiplier, getTrailLevel(state.trails, 'global'));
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
    | 'generators'
    | 'upgrades'
    | 'trails'
    | 'totalEssence'
    | 'achievements'
    | 'lightSeeds'
    | 'totalLightSeeds'
    | 'seedUpgrades'
    | 'buffKind'
    | 'buffMult'
    | 'buffTime'
  > & {
    /** Desafios do Jardim (opcionais para estados parciais/testes antigos) */
    challengesDone?: Partial<Record<ChallengeId, boolean>>;
    activeChallenge?: ChallengeId | null;
  },
): number {
  // "Mãos de Luz": geradores não produzem nada (só cliques); "Céu Limpo": produção pela metade.
  const challengeFactor = getChallengeProductionFactor(state.activeChallenge);
  if (challengeFactor <= 0) return 0;
  let total = 0;
  for (const def of GENERATORS) {
    const owned = state.generators[def.id] ?? 0;
    total += def.baseProduction * owned * getGeneratorMultiplier(state, def.id, owned);
  }
  return clampGameNumber(
    total *
      getGlobalMultiplier(state) *
      getEventBuffMultiplier(state) *
      getChallengeProductionBonus(state.challengesDone) *
      challengeFactor,
  );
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
      name: getGeneratorForm(state.upgrades, def.id).name,
      owned,
      perSecond,
      share: total > 0 ? perSecond / total : 0,
    };
  });
}

export function getActiveBuffLabel(kind: BuffKind | null): string {
  if (kind === 'eclipse') return 'Alinhamento cósmico';
  if (kind === 'meteor') return 'Poeira estelar';
  if (kind === 'aurora') return 'Aurora cósmica';
  if (kind === 'wish') return 'Frenesi de Luz';
  return 'Desejo realizado';
}

/**
 * Aplica o efeito mecânico de um evento espacial assim que ele começa:
 * - meteoro: buff de +30% por 20s;
 * - eclipse: buff de x2 por 15s;
 * - chuva de estrelas: ganho imediato de 30s de produção;
 * - aurora (era 4+): buff de x1,5 por 30s;
 * - cometa (era 4+): presente de Sementes de Luz (2 + era/2, × força dos eventos);
 * - supernova (era 6+): jackpot imediato de 120s de produção (× duração dos eventos).
 * "Olhos no Céu" (x1,5) e as trilhas de evento ampliam duração; "Ecos do Cosmos", a trilha
 * de evento e "Senhor dos Eventos" ampliam a força. Sempre conta em `eventsSeen`.
 */
export function applySpaceEvent(state: GameState, kind: SpaceEventKind): GameState {
  const eventsSeen = state.eventsSeen + 1;
  const eventFlags: GameState['eventFlags'] = {
    ...state.eventFlags,
    [kind]: (state.eventFlags?.[kind] ?? 0) + 1,
  };
  const durationMult = getEventDurationMultiplier(state.upgrades, state.trails);
  const powerMult = getEventPowerMultiplier(state.upgrades, state.trails, state.seedUpgrades);

  if (kind === 'shooting' || kind === 'supernova') {
    const seconds = kind === 'supernova' ? SUPERNOVA_BONUS_SECONDS : SHOOTING_STAR_BONUS_SECONDS;
    const bonus = clampGameNumber(state.essencePerSecond * seconds * durationMult);
    return applyAchievements({
      ...state,
      essence: clampGameNumber(state.essence + bonus),
      totalEssence: clampGameNumber(state.totalEssence + bonus),
      lifetimeEssence: clampGameNumber(state.lifetimeEssence + bonus),
      eventsSeen,
      eventFlags,
    });
  }
  if (kind === 'comet') {
    const eraLevel = getWorldStage(state.totalEssence).level;
    const seeds = Math.max(1, Math.floor((COMET_SEEDS_BASE + Math.floor(eraLevel / 2)) * powerMult));
    return applyAchievements(
      recalcDerived({
        ...state,
        eventsSeen,
        eventFlags,
        lightSeeds: clampGameNumber(state.lightSeeds + seeds),
        totalLightSeeds: clampGameNumber(getLifetimeSeeds(state) + seeds),
      }),
    );
  }
  const baseMult = kind === 'eclipse' ? ECLIPSE_BUFF_MULT : kind === 'aurora' ? AURORA_BUFF_MULT : METEOR_BUFF_MULT;
  const baseSeconds = kind === 'eclipse' ? ECLIPSE_BUFF_SECONDS : kind === 'aurora' ? AURORA_BUFF_SECONDS : METEOR_BUFF_SECONDS;
  const buffMult = baseMult * powerMult;
  const buffTime = baseSeconds * durationMult;
  return applyAchievements(
    recalcDerived({ ...state, eventsSeen, eventFlags, buffKind: kind, buffMult, buffTime }),
  );
}

export function recalcDerived(state: GameState): GameState {
  // Desafios do Jardim: se a run atual bateu a meta do desafio ativo, conclui (bônus permanente)
  // e libera as regras normais. challengesDone/activeChallenge sanitizados (estados parciais/testes).
  let challengesDone: Record<ChallengeId, boolean> = {
    touch: state.challengesDone?.touch === true,
    roots: state.challengesDone?.roots === true,
    calm: state.challengesDone?.calm === true,
  };
  let activeChallenge: ChallengeId | null = state.activeChallenge ?? null;
  if (activeChallenge) {
    if (!getChallengeDef(activeChallenge)) {
      activeChallenge = null;
    } else if (isChallengeComplete(activeChallenge, state.totalEssence)) {
      challengesDone = { ...challengesDone, [activeChallenge]: true };
      activeChallenge = null;
    }
  }
  const current: GameState = { ...state, challengesDone, activeChallenge };
  // Produção primeiro: o valor do clique acompanha a produção/s atual.
  const essencePerSecond = getTotalEssencePerSecond(current);
  // maior era alcançada: sobe junto com o estágio atual e nunca diminui (sobrevive ao Renascer)
  const eraLevel = getWorldStage(current.totalEssence).level;
  const prevMaxEra = Number.isFinite(current.maxEraReached)
    ? Math.min(MAX_STAGE_LEVEL, Math.max(0, Math.floor(current.maxEraReached)))
    : 0;
  return {
    ...current,
    essencePerSecond,
    essencePerClick: getClickValue({
      upgrades: current.upgrades,
      trails: current.trails,
      seedUpgrades: current.seedUpgrades,
      essencePerSecond,
      challengesDone,
      activeChallenge,
    }),
    maxEraReached: Math.max(prevMaxEra, eraLevel),
  };
}

/**
 * Inicia um Desafio do Jardim: reinicia a run atual (essência, geradores, milagres, trilhas,
 * tempo da run, Pulso e buff) SEM dar Sementes de Luz; sementes, relíquias, conquistas, postais
 * e desafios concluídos ficam. "Raízes Pacientes" começa com 50 de essência (capital semente).
 * Exige o 1º Renascer (prestigeCount >= 1).
 */
export function startChallenge(state: GameState, id: ChallengeId): GameState {
  if (!isChallengeUnlocked(state.prestigeCount)) return state;
  if (!getChallengeDef(id)) return state;
  if (state.activeChallenge === id) return state;
  const startEssence = CHALLENGE_START_ESSENCE[id] ?? 0;
  const next: GameState = {
    ...state,
    essence: clampGameNumber(startEssence),
    totalEssence: 0,
    hasClicked: true,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    trails: { ...INITIAL_STATE.trails },
    clickCombo: 0,
    clickComboTime: 0,
    runTimeSeconds: 0,
    buffKind: null,
    buffMult: 1,
    buffTime: 0,
    activeChallenge: id,
  };
  return applyAchievements(recalcDerived(next));
}

/** Se a run atual acabou de bater a meta do desafio ativo, recalcula (recalcDerived conclui e dá o bônus). */
function maybeCompleteChallenge(state: GameState): GameState {
  if (!state.activeChallenge) return state;
  const def = getChallengeDef(state.activeChallenge);
  if (!def || !isChallengeComplete(state.activeChallenge, state.totalEssence)) return state;
  return recalcDerived(state);
}

/** Abandona o desafio ativo mantendo a run atual como está (as regras normais voltam na hora). */
export function leaveChallenge(state: GameState): GameState {
  if (!state.activeChallenge) return state;
  return applyAchievements(recalcDerived({ ...state, activeChallenge: null }));
}

// ---- Contratos cósmicos (objetivos sequenciais; desbloqueiam depois do 1º Renascer) ----

export const CONTRACTS_MIN_PRESTIGE = 1;
export const CONTRACT_REWARD_SECONDS = 60;
export const CONTRACT_CYCLE: ContractMetric[] = ['essence', 'clicks', 'events', 'builders', 'upgrades'];
const CONTRACT_UPGRADE_TARGETS = [5, 10, 16, 24, 34, 46, 60, 76, 95, 118, 145, 180];
const CONTRACT_COPY: Record<ContractMetric, { title: string; detail: string }> = {
  essence: { title: 'Colheita cósmica', detail: 'essência vitalícia gerada' },
  clicks: { title: 'Mãos incansáveis', detail: 'cliques no mundo' },
  events: { title: 'Sentinela do céu', detail: 'eventos cósmicos presenciados' },
  builders: { title: 'Império em obras', detail: 'geradores no total' },
  upgrades: { title: 'Coleção de milagres', detail: 'upgrades e níveis de trilha' },
};

// metas dos contratos ficam presas ao teto (nunca viram Infinity em tiers altíssimos)
function contractEssenceTarget(tier: number): number {
  return clampGameNumber(Math.round(25_000 * Math.pow(5, tier)));
}
function contractClicksTarget(tier: number): number {
  return clampGameNumber(Math.round(150 * Math.pow(1.8, tier)));
}
function contractEventsTarget(tier: number): number {
  return Math.max(1, clampGameNumber(Math.round(3 * Math.pow(1.55, tier))));
}
function contractBuildersTarget(tier: number): number {
  return clampGameNumber(Math.round(10 * Math.pow(2.1, tier)));
}

/** Meta do contrato `index` (0-based): alterna essência → cliques → eventos → geradores → upgrades. */
export function getContractSpec(index: number): { metric: ContractMetric; target: number } {
  const i = Math.max(0, Math.floor(Number.isFinite(index) ? index : 0));
  const tier = Math.floor(i / CONTRACT_CYCLE.length);
  const metric = CONTRACT_CYCLE[i % CONTRACT_CYCLE.length];
  switch (metric) {
    case 'essence':
      return { metric, target: contractEssenceTarget(tier) };
    case 'clicks':
      return { metric, target: contractClicksTarget(tier) };
    case 'events':
      return { metric, target: contractEventsTarget(tier) };
    case 'builders':
      return { metric, target: contractBuildersTarget(tier) };
    case 'upgrades':
    default:
      if (tier < CONTRACT_UPGRADE_TARGETS.length) {
        return { metric: 'upgrades', target: CONTRACT_UPGRADE_TARGETS[tier] };
      }
      // a escada de upgrades acaba no teto do catálogo; os contratos seguintes voltam para essência
      return { metric: 'essence', target: contractEssenceTarget(tier) };
  }
}

function getContractCurrent(state: GameState, metric: ContractMetric): number {
  switch (metric) {
    case 'essence':
      return Math.max(0, state.lifetimeEssence);
    case 'clicks':
      return Math.max(0, state.totalClicks);
    case 'events':
      return Math.max(0, state.eventsSeen);
    case 'builders':
      return totalGeneratorsOwned(state);
    case 'upgrades':
    default:
      return countOwnedUpgrades(state);
  }
}

/** Contrato ativo agora (visão para a UI e para resolver recompensas). */
export function getActiveContract(state: GameState): ContractView {
  const index = Math.max(0, Math.floor(Number.isFinite(state.contractsDone) ? state.contractsDone : 0));
  const spec = getContractSpec(index);
  const current = getContractCurrent(state, spec.metric);
  const target = Math.max(1, spec.target);
  const copy = CONTRACT_COPY[spec.metric];
  return {
    index,
    metric: spec.metric,
    title: copy.title,
    detail: copy.detail,
    current,
    target,
    progress: Math.min(1, Math.max(0, current / target)),
    ready: current >= target,
    rewardSeeds:
      1 + Math.floor(index / 15) + getSeedUpgradeBonus(state.seedUpgrades, 'contract_star'),
    rewardSeconds: CONTRACT_REWARD_SECONDS,
  };
}

/** Contratos desbloqueiam depois do primeiro Renascer. */
export function isContractsUnlocked(state: Pick<GameState, 'prestigeCount'>): boolean {
  return state.prestigeCount >= CONTRACTS_MIN_PRESTIGE;
}

/** Resolve, em sequência, os contratos já cumpridos (cada um paga sementes + 1 min de produção). */
function resolveContracts(state: GameState): GameState {
  if (!isContractsUnlocked(state)) return state;
  let current = state;
  for (let guard = 0; guard < 200; guard++) {
    const contract = getActiveContract(current);
    if (!contract.ready) break;
    const burst = clampGameNumber(current.essencePerSecond * contract.rewardSeconds);
    current = {
      ...current,
      contractsDone: Math.max(0, Math.floor(current.contractsDone)) + 1,
      lightSeeds: clampGameNumber(current.lightSeeds + contract.rewardSeeds),
      totalLightSeeds: clampGameNumber(getLifetimeSeeds(current) + contract.rewardSeeds),
      essence: clampGameNumber(current.essence + burst),
      totalEssence: clampGameNumber(current.totalEssence + burst),
      lifetimeEssence: clampGameNumber(current.lifetimeEssence + burst),
    };
  }
  return current === state ? state : recalcDerived(current);
}

function unlockAchievements(state: GameState): GameState {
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

/**
 * Desbloqueia conquistas satisfeitas e resolve contratos cósmicos cumpridos (recompensas em
 * sementes + produção), recalculando derivados e concedendo conquistas liberadas pelas recompensas.
 */
export function applyAchievements(state: GameState): GameState {
  let next = unlockAchievements(state);
  const afterContracts = resolveContracts(next);
  if (afterContracts !== next) next = unlockAchievements(afterContracts);
  return next;
}

// ---- Mordomo Estelar (automação) e Toque automático: mecânicas liberadas por eras ----

export const STEWARD_UNLOCK_STAGE = 6;
export const AUTO_CLICK_UNLOCK_STAGE = 7;
/** Intervalo base entre toques automáticos do Mordomo (1,5s). */
export const AUTO_CLICK_INTERVAL_MS = 1500;
/** Menor intervalo possível entre toques automáticos (trava de segurança para upgrades futuros). */
export const AUTO_CLICK_MIN_INTERVAL_MS = 250;

export function isStewardUnlocked(stageLevel: number): boolean {
  return stageLevel >= STEWARD_UNLOCK_STAGE;
}

export function isAutoClickUnlocked(stageLevel: number): boolean {
  return stageLevel >= AUTO_CLICK_UNLOCK_STAGE;
}

export type AutoClickStats = {
  /** Intervalo entre ciclos do Toque automático (ms): cai com "Mordomo Ágil". */
  intervalMs: number;
  /** Multiplicador de essência por toque: sobe com "Mãos Cósmicas" e "Mordomo Ascendente". */
  power: number;
  /** true com "Harmonia do Mordomo": cada toque vira clique com Pulso (soma pilha e usa o multiplicador). */
  pulso: boolean;
  /** Toques por ciclo: 1 (Mordomo base) + Mordomos Extras (relíquia permanente) + "Mordomo Infatigável". */
  toques: number;
};

/**
 * Efeitos do Toque automático do Mordomo: velocidade, força, Pulso, número de toques por ciclo
 * (upgrades do Mordomo + relíquia "Mordomo Extra", comprada com Sementes de Luz).
 */
export function getAutoClickStats(
  upgrades: GameState['upgrades'],
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): AutoClickStats {
  let intervalMs = AUTO_CLICK_INTERVAL_MS;
  let power = 1;
  let pulso = false;
  let toques = 1 + getSeedUpgradeLevel(seedUpgrades, 'steward_extra');
  for (const def of UPGRADES) {
    if (!upgrades[def.id]) continue;
    if (def.target === 'autoClickRate') intervalMs /= def.multiplier;
    else if (def.target === 'autoClickPower') power *= def.multiplier;
    else if (def.target === 'autoClickPulso') pulso = true;
    else if (def.target === 'autoClickExtra') toques += Math.max(0, Math.round(def.multiplier));
  }
  // "Mestre dos Mordomos" (relíquia): +20% de velocidade por nível (divide o intervalo de novo)
  intervalMs /= 1 + getSeedUpgradeBonus(seedUpgrades, 'steward_mastery');
  return {
    intervalMs: Math.max(AUTO_CLICK_MIN_INTERVAL_MS, Math.round(intervalMs)),
    power,
    pulso,
    toques: Math.max(1, toques),
  };
}

/**
 * Ganho nominal do próximo Toque automático do Mordomo (um toque; o ciclo soma `toques` deles).
 * O valor que aparece no "+X" e que é somado à essência em `generateAutoEssence`. Não depende do
 * total atual: em estados com essência muito maior que o clique, `depois.essence - antes.essence`
 * pode arredondar para 0 no float, mas o valor nominal continua sendo o ganho real do toque.
 */
export function getAutoClickGain(state: GameState): number {
  const stats = getAutoClickStats(state.upgrades, state.seedUpgrades);
  const base = getClickValue(state) * stats.power;
  if (!stats.pulso) return clampGameNumber(base);
  const maxStacks = getClickComboMax(state.upgrades, state.trails, state.seedUpgrades);
  const stackBefore = state.clickComboTime > 0 ? Math.min(maxStacks, state.clickCombo) : 0;
  return clampGameNumber(base * (1 + CLICK_COMBO_STEP * stackBefore));
}

/**
 * Um toque automático do Mordomo Estelar. Sem a "Harmonia do Mordomo" é um clique "seco":
 * valor base do clique × força ("Mãos Cósmicas"/"Mordomo Ascendente" / `power`), sem Pulso e sem
 * acumular pilhas. Com a Harmonia ele vira um clique com Pulso igual ao manual: soma pilha (até
 * o teto de getClickComboMax), multiplica pelo Pulso atual e renova a janela do Pulso. Em ambos
 * os casos conta como clique normal nas estatísticas e nunca passa do teto de número do jogo.
 */
export function generateAutoEssence(state: GameState): GameState {
  const stats = getAutoClickStats(state.upgrades, state.seedUpgrades);
  const amount = getAutoClickGain(state);
  if (!stats.pulso) {
    return applyAchievements({
      ...state,
      essence: clampGameNumber(state.essence + amount),
      totalEssence: clampGameNumber(state.totalEssence + amount),
      lifetimeEssence: clampGameNumber(state.lifetimeEssence + amount),
      totalClicks: state.totalClicks + 1,
      hasClicked: true,
    });
  }
  const maxStacks = getClickComboMax(state.upgrades, state.trails, state.seedUpgrades);
  const stackBefore = state.clickComboTime > 0 ? Math.min(maxStacks, state.clickCombo) : 0;
  return applyAchievements({
    ...state,
    essence: clampGameNumber(state.essence + amount),
    totalEssence: clampGameNumber(state.totalEssence + amount),
    lifetimeEssence: clampGameNumber(state.lifetimeEssence + amount),
    totalClicks: state.totalClicks + 1,
    hasClicked: true,
    clickCombo: Math.min(maxStacks, stackBefore + 1),
    clickComboTime: getClickComboWindow(state.upgrades, state.trails),
  });
}

export type AutoClickCycle = {
  /** estado depois de todos os toques do ciclo */
  state: GameState;
  /** ganho nominal somado do ciclo (para o "+valor" do feedback) */
  gained: number;
  /** quantos toques foram aplicados (toques do Mordomo base + extras) */
  clicks: number;
};

/**
 * Um ciclo completo do Toque automático: cada Mordomo dá um toque em sequência. Com a Harmonia
 * cada toque emenda o Pulso do anterior (como cliques manuais rápidos); sem ela são todos secos.
 */
export function runAutoClickCycle(state: GameState): AutoClickCycle {
  const toques = getAutoClickStats(state.upgrades, state.seedUpgrades).toques;
  let next = state;
  let gained = 0;
  let clicks = 0;
  for (let i = 0; i < toques; i++) {
    const amount = getAutoClickGain(next);
    const after = generateAutoEssence(next);
    if (after === next) break;
    gained = clampGameNumber(gained + amount);
    next = after;
    clicks++;
  }
  return { state: clicks > 0 ? next : state, gained: clicks > 0 ? gained : 0, clicks };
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
    if (!Number.isFinite(next) || cost + next > essence) break;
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

  if (count <= 0 || !Number.isFinite(cost) || state.essence < cost) return state;

  const next: GameState = {
    ...state,
    essence: clampGameNumber(state.essence - cost),
    generators: {
      ...state.generators,
      [id]: owned + count,
    },
  };
  return applyAchievements(recalcDerived(next));
}

/**
 * Estágio mínimo do mundo para um upgrade aparecer: upgrades de gerador seguem o gerador;
 * upgrades com `minStage` próprio (globais de era, trilhas, eventos) esperam a era indicada.
 */
export function getUpgradeUnlockStage(def: UpgradeDef): number {
  const own = def.minStage ?? 0;
  if (def.target !== 'generator' || !def.generatorId) return own;
  const genStage = GENERATORS.find((g) => g.id === def.generatorId)?.minStage ?? 0;
  return Math.max(own, genStage);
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
  const maxStacks = getClickComboMax(state.upgrades, state.trails, state.seedUpgrades);
  const stackBefore = state.clickComboTime > 0 ? Math.min(maxStacks, state.clickCombo) : 0;
  const amount = clampGameNumber(getClickValue(state) * (1 + CLICK_COMBO_STEP * stackBefore));
  const next: GameState = {
    ...state,
    essence: clampGameNumber(state.essence + amount),
    totalEssence: clampGameNumber(state.totalEssence + amount),
    lifetimeEssence: clampGameNumber(state.lifetimeEssence + amount),
    totalClicks: state.totalClicks + 1,
    hasClicked: true,
    clickCombo: Math.min(maxStacks, stackBefore + 1),
    clickComboTime: getClickComboWindow(state.upgrades, state.trails),
  };
  // "Mãos de Luz" (e qualquer desafio): o clique pode bater a meta e concluir o desafio na hora
  return applyAchievements(maybeCompleteChallenge(next));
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
  const amount = clampGameNumber(
    buffWasActive
      ? baseEps * state.buffMult * buffSecondsUsed + baseEps * (deltaSeconds - buffSecondsUsed)
      : baseEps * deltaSeconds,
  );
  const produces = amount > 0;

  if (!produces && !comboChanged && !buffChanged && !timeChanged) return state;

  let next: GameState = {
    ...state,
    essence: clampGameNumber(state.essence + amount),
    totalEssence: clampGameNumber(state.totalEssence + amount),
    lifetimeEssence: clampGameNumber(state.lifetimeEssence + amount),
    clickCombo: combo,
    clickComboTime: comboTime,
    buffKind,
    buffMult,
    buffTime,
    playTimeSeconds,
    runTimeSeconds,
  };
  if (buffWasActive) next = recalcDerived(next);
  else next = maybeCompleteChallenge(next);
  return applyAchievements(next);
}

// ---- Estágios (as tabelas STAGE_THRESHOLDS/STAGE_NAMES ficam no topo do arquivo) ----

export function getWorldStage(totalEssence: number): { name: string; level: number } {
  for (let level = STAGE_THRESHOLDS.length - 1; level >= 0; level--) {
    if (totalEssence >= STAGE_THRESHOLDS[level]) return { name: STAGE_NAMES[level], level };
  }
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

/** Multiplicador de Sementes de Luz por Renascer: 1 + 10% por nível de "Colheita de Luz" (relíquia permanente). */
export function getPrestigeHarvestMultiplier(
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): number {
  return 1 + getSeedUpgradeBonus(seedUpgrades, 'light_harvest');
}

/** Total mínimo na run para o próximo Renascer render pelo menos 1 semente (considera "Colheita de Luz"). */
export function getPrestigeRequirement(
  prestigeCount: number,
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): number {
  const cost = PRESTIGE_BASE * getPrestigeCostMultiplier(prestigeCount);
  const harvest = getPrestigeHarvestMultiplier(seedUpgrades);
  return Math.max(PRESTIGE_MIN_TOTAL, Math.ceil(cost * Math.pow(10, 1 / (PRESTIGE_SEED_RATE * harvest)) - 1e-9));
}

/**
 * Quantas Sementes de Luz o jogador ganharia ao renascer agora (curva logarítmica para o jogo longo):
 * a partir de 5.000 na run, `floor(PRESTIGE_SEED_RATE × log10(total / (500 × 2^prestigeCount)) × harvest)`.
 * `harvest` é 1 + 10% por nível da relíquia permanente "Colheita de Luz" (5 níveis = ×1,5).
 * O custo em essência dobra a cada Renascer (o total exigido para o mesmo ganho dobra),
 * mas o ganho cresce com as décadas de essência — não explode com eras tardias.
 */
export function getPrestigeGain(
  totalEssence: number,
  prestigeCount = 0,
  seedUpgrades?: Partial<Record<SeedUpgradeId, number>>,
): number {
  if (!Number.isFinite(totalEssence) || totalEssence < PRESTIGE_MIN_TOTAL) return 0;
  const cost = PRESTIGE_BASE * getPrestigeCostMultiplier(prestigeCount);
  if (totalEssence < cost) return 0;
  // o epsilon evita que um total exatamente no limiar (10^(1/10)×custo) caia para 0 por arredondamento
  const harvest = getPrestigeHarvestMultiplier(seedUpgrades);
  return Math.floor(PRESTIGE_SEED_RATE * harvest * Math.log10(totalEssence / cost) + 1e-9);
}

export function canPrestige(state: GameState): boolean {
  return getPrestigeGain(state.totalEssence, state.prestigeCount, state.seedUpgrades) >= 1;
}

export function prestige(state: GameState): GameState {
  const gain = getPrestigeGain(state.totalEssence, state.prestigeCount, state.seedUpgrades);
  if (gain < 1) return state;
  const next: GameState = {
    ...state,
    essence: 0,
    totalEssence: 0,
    hasClicked: true,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    trails: { ...INITIAL_STATE.trails },
    clickCombo: 0,
    clickComboTime: 0,
    runTimeSeconds: 0,
    buffKind: null,
    buffMult: 1,
    buffTime: 0,
    // Renascer durante um desafio abandona o desafio (o bônus só vem ao concluir)
    activeChallenge: null,
    // sementes: saldo sobe, total histórico sobe e as relíquias permanentes (seedUpgrades) ficam
    lightSeeds: clampGameNumber(state.lightSeeds + gain),
    totalLightSeeds: clampGameNumber(getLifetimeSeeds(state) + gain),
    prestigeCount: state.prestigeCount + 1,
  };
  return applyAchievements(recalcDerived(next));
}

// ---- Ferramentas de desenvolvimento (painel de teste no jogo) ----

export function devAddEssence(state: GameState, amount: number): GameState {
  return applyAchievements({ ...state, essence: clampGameNumber(state.essence + amount) });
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

/** Ferramenta dev: leva todas as trilhas ao nível máximo (não mexe nos upgrades únicos). */
export function devMaxTrails(state: GameState): GameState {
  const trails = { ...state.trails };
  for (const def of TRAILS) trails[def.id] = def.maxLevel;
  return applyAchievements(recalcDerived({ ...state, trails }));
}

export function devAddSeeds(state: GameState, count: number): GameState {
  return applyAchievements(
    recalcDerived({
      ...state,
      lightSeeds: Math.max(0, state.lightSeeds + count),
      // sementes ganhas pelo painel dev também contam no total histórico (bônus passivo)
      totalLightSeeds: clampGameNumber(Math.max(0, getLifetimeSeeds(state) + Math.max(0, count))),
    }),
  );
}

export function devJumpStage(state: GameState, level: number): GameState {
  const clamped = Math.max(0, Math.min(STAGE_THRESHOLDS.length - 1, level));
  return applyAchievements({ ...state, totalEssence: STAGE_THRESHOLDS[clamped] });
}

export function devSimulate(state: GameState, seconds: number): GameState {
  const gain = clampGameNumber(state.essencePerSecond * seconds);
  return applyAchievements({
    ...state,
    essence: clampGameNumber(state.essence + gain),
    totalEssence: clampGameNumber(state.totalEssence + gain),
    lifetimeEssence: clampGameNumber(state.lifetimeEssence + gain),
  });
}

function scientificNotation(value: number): string {
  let exp = Math.floor(Math.log10(value));
  let mantissa = value / Math.pow(10, exp);
  // 9,999… arredondado para 10,00 vira 1,00 do próximo expoente
  if (mantissa.toFixed(2) === '10.00') {
    mantissa = 1;
    exp += 1;
  }
  return `${mantissa.toFixed(2)}e${exp}`;
}

/**
 * Número abreviado na escala longa brasileira (K = mil, M = milhão, B = bilhão, T = trilhão,
 * Qa = quatrilhão, Qi = quintilhão, Sx = sextilhão, Sp = septilhão, Oc = octilhão, No = nonilhão,
 * Dc = decilhão, Ud = undecilhão, Dd = duodecilhão, Td = tredecilhão, Qad…Vg = até vigintilhão).
 * Acima de 10^66 cai para notação científica ("1.23e70") — nunca mais mostra "12345Td" nem "∞" para
 * números finitos. NaN → "0"; Infinity → "∞". O arredondamento trata a virada de degrau (999,96K → 1.00M).
 */
export function formatNumber(value: number): string {
  if (Number.isNaN(value)) return '0';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '-∞';
  if (value < 0) return `-${formatNumber(value === 0 ? 0 : -value)}`;
  if (value < 1000) {
    // mantém 1 casa decimal para o número crescer de forma suave (ex.: 10.4 → 10.5 → 11.2)
    const floored = Math.floor(value * 10) / 10;
    return floored.toFixed(1).replace(/\.0$/, '');
  }
  let tier = Math.floor(Math.log10(value) / 3); // 1 = mil, 2 = milhão, ..., 21 = vigintilhão
  if (tier < 1) tier = 1;
  if (tier > MAX_NAMED_TIER) return scientificNotation(value);
  let scaled = value / Math.pow(1000, tier);
  let digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  // virada de degrau: 999,96K arredondaria para "1000K"; vira "1.00M"
  if (Number(scaled.toFixed(digits)) >= 1000) {
    tier += 1;
    if (tier > MAX_NAMED_TIER) return scientificNotation(value);
    scaled = value / Math.pow(1000, tier);
    digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  }
  const suffix = tier === 1 ? 'K' : LARGE_SCALE[tier - 2].suffix;
  return `${scaled.toFixed(digits)}${suffix}`;
}

/** Número completo com separador de milhar (pt-BR), para quem desliga a abreviação. */
export function formatFullNumber(value: number): string {
  if (Number.isNaN(value)) return '0';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '-∞';
  if (value < 0) return `-${formatFullNumber(-value)}`;
  // acima de 10^21 o navegador passaria a usar notação científica de qualquer jeito:
  // usa a abreviação/científica da escala longa (não cabe no HUD nem faz sentido por extenso)
  if (value >= 1e21) return formatNumber(value);
  return Math.floor(value).toLocaleString('pt-BR');
}

/**
 * Nome por extenso da ordem de grandeza (para tooltips): "3,81 decilhões", "1,00 vigintilhão",
 * "2,5 mil" ou "1,23 × 10^70". Usa a mesma escala longa de `formatNumber`.
 */
export function formatNumberName(value: number): string {
  if (Number.isNaN(value)) return '0';
  if (!Number.isFinite(value)) return value > 0 ? 'infinito' : '-infinito';
  if (value < 0) return `-${formatNumberName(-value)}`;
  if (value < 1000) return formatNumber(value);
  let tier = Math.floor(Math.log10(value) / 3);
  if (tier < 1) tier = 1;
  const scientificName = (): string => {
    let exp = Math.floor(Math.log10(value));
    let mantissa = value / Math.pow(10, exp);
    if (mantissa.toFixed(2) === '10.00') {
      mantissa = 1;
      exp += 1;
    }
    return `${mantissa.toFixed(2).replace('.', ',')} × 10^${exp}`;
  };
  if (tier > MAX_NAMED_TIER) return scientificName();
  let scaled = value / Math.pow(1000, tier);
  if (scaled >= 999.5) {
    tier += 1;
    if (tier > MAX_NAMED_TIER) return scientificName();
    scaled = value / Math.pow(1000, tier);
  }
  const number =
    scaled >= 100
      ? scaled.toFixed(0)
      : scaled >= 10
        ? scaled.toFixed(1).replace('.', ',')
        : scaled.toFixed(2).replace('.', ',');
  if (tier === 1) return `${number} mil`;
  const entry = LARGE_SCALE[tier - 2];
  // singular só quando o número exibido é exatamente 1,00 (1,25 já é "1,25 quintilhões")
  return `${number} ${scaled < 1.005 ? entry.one : entry.many}`;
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
