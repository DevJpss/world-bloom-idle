import { STAGE_THRESHOLDS } from './logic';
import type { GameState } from './types';

/**
 * Cosméticos do planeta (ITEM 6): acessórios puramente visuais que o jogador escolhe
 * manualmente no Guarda-Roupa. Não alteram produção nem vão para o save principal — a
 * escolha fica em `world-bloom-idle:cosmetic:v1` no localStorage (o App sanitiza ao ler).
 * Desbloqueios usam progresso vitalício (não somem no Renascer).
 */

export type CosmeticId = 'none' | 'hat' | 'flower' | 'bow' | 'shades' | 'crown' | 'halo' | 'helmet' | 'scarf' | 'flowercrown';

export type CosmeticDef = {
  id: CosmeticId;
  name: string;
  description: string;
  /** texto do requisito mostrado no card */
  requirement: string;
  isUnlocked: (state: Pick<GameState, 'lifetimeEssence' | 'prestigeCount'>) => boolean;
};

export const COSMETIC_SELECTION_KEY = 'world-bloom-idle:cosmetic:v1';

export const COSMETICS: CosmeticDef[] = [
  {
    id: 'none',
    name: 'Visual natural',
    description: 'O planeta do jeito que ele nasceu.',
    requirement: 'Sempre disponível',
    isUnlocked: () => true,
  },
  {
    id: 'hat',
    name: 'Cartola Cósmica',
    description: 'Uma cartola de veludo com fita dourada.',
    requirement: 'Sempre disponível',
    isUnlocked: () => true,
  },
  {
    id: 'flower',
    name: 'Flor na Cabeça',
    description: 'Uma flor de luz brotando no topo do mundo.',
    requirement: 'Alcance a era Florescendo (1K gerados)',
    isUnlocked: (s) => s.lifetimeEssence >= STAGE_THRESHOLDS[3],
  },
  {
    id: 'bow',
    name: 'Laço Cósmico',
    description: 'Um laço rosado com estrela dourada no topo do mundo.',
    requirement: 'Ganhe 100 mil de essência vitalícia',
    isUnlocked: (s) => s.lifetimeEssence >= 100_000,
  },
  {
    id: 'shades',
    name: 'Óculos de Sol',
    description: 'Estilo cósmico para encarar o sol de frente.',
    requirement: 'Alcance o Mundo Radiante (10M gerados)',
    isUnlocked: (s) => s.lifetimeEssence >= STAGE_THRESHOLDS[5],
  },
  {
    id: 'crown',
    name: 'Coroa Dourada',
    description: 'A coroa de quem já renasceu o mundo.',
    requirement: 'Renasça o mundo uma vez',
    isUnlocked: (s) => s.prestigeCount >= 1,
  },
  {
    id: 'halo',
    name: 'Auréola Estelar',
    description: 'Um anel de luz flutuando sobre o planeta.',
    requirement: 'Alcance o Mundo Estelar (100B gerados)',
    isUnlocked: (s) => s.lifetimeEssence >= STAGE_THRESHOLDS[6],
  },
  {
    id: 'helmet',
    name: 'Capacete de Explorador',
    description: 'Um capacete de astronauta com viseira brilhante.',
    requirement: 'Alcance o Mundo Singular (1 septilhão gerado)',
    isUnlocked: (s) => s.lifetimeEssence >= STAGE_THRESHOLDS[7],
  },
  {
    id: 'flowercrown',
    name: 'Coroa de Flores',
    description: 'Uma coroa de flores cósmicas que só floresce no Mundo Infinito.',
    requirement: 'Alcance o Mundo Infinito (1 undecilhão gerado)',
    isUnlocked: (s) => s.lifetimeEssence >= STAGE_THRESHOLDS[8],
  },
  {
    id: 'scarf',
    name: 'Cachecol Estelar',
    description: 'Um cachecol quentinho para quem já renasceu o mundo 5 vezes.',
    requirement: 'Renasça o mundo 5 vezes',
    isUnlocked: (s) => s.prestigeCount >= 5,
  },
];

/** Normaliza um id vindo do localStorage: desconhecido/inválido vira 'none'. */
export function sanitizeCosmeticId(raw: unknown): CosmeticId {
  return COSMETICS.some((c) => c.id === raw) ? (raw as CosmeticId) : 'none';
}

export function getCosmeticDef(id: unknown): CosmeticDef {
  const safe = sanitizeCosmeticId(id);
  return COSMETICS.find((c) => c.id === safe) ?? COSMETICS[0];
}

/** Cosméticos já desbloqueados pelo progresso do jogador (na ordem do catálogo). */
export function getUnlockedCosmetics(
  state: Pick<GameState, 'lifetimeEssence' | 'prestigeCount'>,
): CosmeticDef[] {
  return COSMETICS.filter((c) => c.isUnlocked(state));
}

/** O cosmético efetivamente exibido: se o escolhido ainda está bloqueado, cai para 'none'. */
export function resolveEquippedCosmetic(
  selected: unknown,
  state: Pick<GameState, 'lifetimeEssence' | 'prestigeCount'>,
): CosmeticId {
  const def = getCosmeticDef(selected);
  return def.isUnlocked(state) ? def.id : 'none';
}
