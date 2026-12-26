import type { ChallengeId } from './types.ts';

/**
 * Desafios do Jardim: runs curtas com uma regra especial (produção zerada, cliques zerados...)
 * que, ao serem concluídas, dão um bônus permanente. Disponíveis depois do 1º Renascer.
 * Iniciar um desafio reinicia a run (geradores/milagres/trilhas/essência) sem dar Sementes de Luz;
 * sementes, relíquias, conquistas, postais e os próprios desafios ficam.
 */
export type ChallengeDef = {
  id: ChallengeId;
  name: string;
  /** frase curta de sabor */
  tagline: string;
  /** explicação da regra + objetivo */
  rule: string;
  /** totalEssence da run necessário para concluir */
  target: number;
  /** alvo formatado em pt-BR (ex.: "25.000") */
  targetLabel: string;
  /** recompensa permanente (texto) */
  reward: string;
  /** ícone do conjunto de ui/icons.tsx (mapeado no App/Modal) */
  icon: 'hand' | 'moon' | 'sun';
};

export const CHALLENGE_IDS: ChallengeId[] = ['touch', 'roots', 'calm'];

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'touch',
    name: 'Mãos de Luz',
    tagline: 'Só o seu toque faz o jardim crescer.',
    rule: 'Os geradores não produzem nada: clique no mundo até juntar 1.000 de essência.',
    target: 1_000,
    targetLabel: '1.000',
    reward: 'Para sempre: +25% no poder dos seus cliques.',
    icon: 'hand',
  },
  {
    id: 'roots',
    name: 'Raízes Pacientes',
    tagline: 'O mundo trabalha sozinho — você só observa.',
    rule: 'Cliques não geram essência. Você começa com 50 de essência para plantar a primeira chuva e precisa chegar a 25.000.',
    target: 25_000,
    targetLabel: '25.000',
    reward: 'Para sempre: +10% de produção automática.',
    icon: 'moon',
  },
  {
    id: 'calm',
    name: 'Céu Limpo',
    tagline: 'Sem eventos, sem orbes, sem pressa.',
    rule: 'Produção pela metade e nenhum evento cósmico ou Orbe de Desejo aparece. Chegue a 100.000 de essência.',
    target: 100_000,
    targetLabel: '100.000',
    reward: 'Para sempre: +10% de produção automática.',
    icon: 'sun',
  },
];

/** Essência inicial entregue ao começar cada desafio (o resto começa do zero). */
export const CHALLENGE_START_ESSENCE: Partial<Record<ChallengeId, number>> = { roots: 50 };

/** Bônus aditivo de produção por desafio concluído (roots +10%, calm +10% → até ×1,20). */
export const CHALLENGE_PROD_BONUS: Partial<Record<ChallengeId, number>> = { roots: 0.1, calm: 0.1 };
/** Bônus aditivo de clique por desafio concluído (touch +25%). */
export const CHALLENGE_CLICK_BONUS: Partial<Record<ChallengeId, number>> = { touch: 0.25 };

/** Primeiro Renascer necessário para desbloquear os Desafios do Jardim. */
export const CHALLENGE_UNLOCK_PRESTIGE = 1;

export function isChallengeId(value: unknown): value is ChallengeId {
  return value === 'touch' || value === 'roots' || value === 'calm';
}

export function getChallengeDef(id: ChallengeId): ChallengeDef | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

export function isChallengeUnlocked(prestigeCount: number): boolean {
  return prestigeCount >= CHALLENGE_UNLOCK_PRESTIGE;
}

/** O desafio ativo já bateu a meta? (totalEssence é a essência gerada na run atual) */
export function isChallengeComplete(id: ChallengeId, totalEssence: number): boolean {
  const def = getChallengeDef(id);
  return !!def && Number.isFinite(totalEssence) && totalEssence >= def.target;
}

/** Fator de produção durante o desafio ativo: touch = 0, calm = 0,5, resto = 1. */
export function getChallengeProductionFactor(active: ChallengeId | null | undefined): number {
  if (active === 'touch') return 0;
  if (active === 'calm') return 0.5;
  return 1;
}

/** Fator de clique durante o desafio ativo: roots = 0 (cliques não geram essência). */
export function getChallengeClickFactor(active: ChallengeId | null | undefined): number {
  return active === 'roots' ? 0 : 1;
}

/** Multiplicador permanente de produção pelos desafios concluídos (1 + soma dos bônus). */
export function getChallengeProductionBonus(done: Partial<Record<ChallengeId, boolean>> | undefined): number {
  let bonus = 0;
  if (done?.roots) bonus += CHALLENGE_PROD_BONUS.roots ?? 0;
  if (done?.calm) bonus += CHALLENGE_PROD_BONUS.calm ?? 0;
  return 1 + bonus;
}

/** Multiplicador permanente de clique pelos desafios concluídos (1 + 0,25 se "Mãos de Luz"). */
export function getChallengeClickBonus(done: Partial<Record<ChallengeId, boolean>> | undefined): number {
  return 1 + (done?.touch ? CHALLENGE_CLICK_BONUS.touch ?? 0 : 0);
}

export function countCompletedChallenges(done: Partial<Record<ChallengeId, boolean>> | undefined): number {
  return CHALLENGE_IDS.filter((id) => done?.[id] === true).length;
}

/** Sanitiza o mapa de desafios concluídos (só ids conhecidos, booleanos; ausentes = false). */
export function sanitizeChallengesDone(raw: unknown): Record<ChallengeId, boolean> {
  const result: Record<ChallengeId, boolean> = { touch: false, roots: false, calm: false };
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    for (const id of CHALLENGE_IDS) result[id] = obj[id] === true;
  }
  return result;
}

/** Sanitiza o desafio ativo (id desconhecido/inválido vira null). */
export function sanitizeActiveChallenge(raw: unknown): ChallengeId | null {
  return isChallengeId(raw) ? raw : null;
}
