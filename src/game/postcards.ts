import { MAX_STAGE_LEVEL, STAGE_NAMES, STAGE_THEME_NAMES } from './logic';

/**
 * Álbum de Eras: cada era que o jogador alcança vira um postal 3D permanente no Álbum.
 * A arte fica em `src/assets/art/postcards/era-XX.webp` (renderizada no Blender por
 * `scripts/art/blender_postcards.py`). Este módulo é puro: só dados e regras de destrave.
 */
export type EraPostcard = {
  /** era 0..9 (índice em STAGE_NAMES) */
  stage: number;
  /** nome da era (igual a STAGE_NAMES[stage]) */
  name: string;
  /** tema da era (igual a STAGE_THEME_NAMES[stage]) */
  theme: string;
  /** título do postal */
  title: string;
  /** legenda poética do momento da era */
  blurb: string;
};

const POSTCARD_TITLES: [string, string][] = [
  ['O Despertar', 'Um mundo recém-nascido, coberto de magma e promessas. O primeiro clique acendeu tudo.'],
  ['Chuva e Maré', 'Oceanos tomaram o planeta e a primeira chuva caiu sobre a crosta morna.'],
  ['Primeiro Broto', 'Entre pedras e poeira, uma folha verde insiste em existir — e muda tudo.'],
  ['Jardim Infinito', 'Flores desabrocham em cada continente e as cores finalmente vencem o cinza.'],
  ['Fogueira da Vila', 'Cabanas, fogueiras e canções: o mundo deixa de ser só um lugar e vira um lar.'],
  ['Aurora Radiante', 'Fontes, portais e observatórios brilham sob uma aurora que nunca termina.'],
  ['Rumo às Estrelas', 'Foguetes riscam o céu e uma estação orbita o planeta que você ensinou a sonhar.'],
  ['Coração da Singularidade', 'Um disco de luz envolve o impossível: o mundo aprendeu a dobrar as próprias leis.'],
  ['Mar de Infinitos', 'Quasares, berçários estelares e sementes do infinito giram em uma dança sem fim.'],
  ['O Sonho do Cosmos', 'Nuvens, estrelas adormecidas e um coração cósmico: tudo o que resta é sonhar.'],
];

export const ERA_POSTCARDS: EraPostcard[] = POSTCARD_TITLES.map(([title, blurb], stage) => ({
  stage,
  name: STAGE_NAMES[stage] ?? `Era ${stage}`,
  theme: STAGE_THEME_NAMES[stage] ?? '',
  title,
  blurb,
}));

export const ERA_POSTCARD_COUNT = ERA_POSTCARDS.length;

/** Sanitiza a maior era alcançada: inteiro entre 0 e MAX_STAGE_LEVEL (lixo vira 0). */
export function clampMaxEraReached(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_STAGE_LEVEL, Math.max(0, Math.floor(n)));
}

/** Postal da era `stage` (ou undefined se a era não existir). */
export function getPostcard(stage: number): EraPostcard | undefined {
  return ERA_POSTCARDS[clampMaxEraReached(stage)];
}

/** O postal da era já foi destravado? (a Era 0 está sempre aberta) */
export function isPostcardUnlocked(stage: number, maxEraReached: number): boolean {
  const s = clampMaxEraReached(stage);
  return clampMaxEraReached(maxEraReached) >= s && s < ERA_POSTCARD_COUNT;
}

/** Quantos postais o jogador já tem (1 a 10; a Era 0 conta desde o início). */
export function countUnlockedPostcards(maxEraReached: number): number {
  return Math.min(ERA_POSTCARD_COUNT, clampMaxEraReached(maxEraReached) + 1);
}

/** Próximo postal ainda bloqueado (null quando o álbum está completo). */
export function getNextLockedPostcard(maxEraReached: number): EraPostcard | null {
  const next = clampMaxEraReached(maxEraReached) + 1;
  return next < ERA_POSTCARD_COUNT ? ERA_POSTCARDS[next] : null;
}
