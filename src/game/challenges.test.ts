import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHALLENGE_IDS,
  CHALLENGES,
  countCompletedChallenges,
  getChallengeClickBonus,
  getChallengeClickFactor,
  getChallengeDef,
  getChallengeProductionBonus,
  getChallengeProductionFactor,
  isChallengeComplete,
  isChallengeId,
  isChallengeUnlocked,
  sanitizeActiveChallenge,
  sanitizeChallengesDone,
} from './challenges';
import {
  generateEssence,
  getClickValue,
  getTotalEssencePerSecond,
  INITIAL_STATE,
  leaveChallenge,
  prestige,
  recalcDerived,
  startChallenge,
} from './logic';
import { loadGame, saveGame } from './save';
import type { ChallengeId, GameState } from './types';

function createStorage(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => map.clear(),
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    get length() {
      return map.size;
    },
  };
}

function done(partial: Partial<Record<ChallengeId, boolean>> = {}): Record<ChallengeId, boolean> {
  return { touch: false, roots: false, calm: false, ...partial };
}

function makeState(partial: Partial<GameState> = {}): GameState {
  return recalcDerived({
    ...INITIAL_STATE,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    trails: { ...INITIAL_STATE.trails },
    seedUpgrades: { ...INITIAL_STATE.seedUpgrades },
    challengesDone: done(),
    ...partial,
  });
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage());
});

describe('Desafios do Jardim — definições e fatores (challenges.ts)', () => {
  it('tem 3 desafios bem definidos e desbloqueia após o 1º Renascer', () => {
    expect(CHALLENGES).toHaveLength(3);
    expect(CHALLENGE_IDS).toEqual(['touch', 'roots', 'calm']);
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(3);
    for (const def of CHALLENGES) {
      expect(def.name.length).toBeGreaterThan(4);
      expect(def.tagline.length).toBeGreaterThan(8);
      expect(def.rule.length).toBeGreaterThan(20);
      expect(def.reward.length).toBeGreaterThan(15);
      expect(def.target).toBeGreaterThan(0);
      expect(def.targetLabel.length).toBeGreaterThan(0);
      expect(getChallengeDef(def.id)).toEqual(def);
      expect(isChallengeComplete(def.id, def.target - 1)).toBe(false);
      expect(isChallengeComplete(def.id, def.target)).toBe(true);
    }
    expect(isChallengeId('touch')).toBe(true);
    expect(isChallengeId('nope')).toBe(false);
    expect(isChallengeUnlocked(0)).toBe(false);
    expect(isChallengeUnlocked(1)).toBe(true);
  });

  it('fatores de restrição e bônus permanentes', () => {
    expect(getChallengeProductionFactor(null)).toBe(1);
    expect(getChallengeProductionFactor('touch')).toBe(0);
    expect(getChallengeProductionFactor('calm')).toBe(0.5);
    expect(getChallengeProductionFactor('roots')).toBe(1);
    expect(getChallengeClickFactor(null)).toBe(1);
    expect(getChallengeClickFactor('roots')).toBe(0);
    expect(getChallengeClickFactor('touch')).toBe(1);
    expect(getChallengeClickFactor('calm')).toBe(1);
    expect(getChallengeProductionBonus(undefined)).toBe(1);
    expect(getChallengeProductionBonus(done())).toBe(1);
    expect(getChallengeProductionBonus(done({ roots: true }))).toBeCloseTo(1.1, 9);
    expect(getChallengeProductionBonus(done({ calm: true }))).toBeCloseTo(1.1, 9);
    expect(getChallengeProductionBonus(done({ roots: true, calm: true, touch: true }))).toBeCloseTo(1.2, 9);
    expect(getChallengeClickBonus(done())).toBe(1);
    expect(getChallengeClickBonus(done({ touch: true }))).toBeCloseTo(1.25, 9);
    expect(countCompletedChallenges(done({ touch: true, calm: true }))).toBe(2);
  });

  it('sanitiza challengesDone e activeChallenge', () => {
    expect(sanitizeChallengesDone(undefined)).toEqual(done());
    expect(sanitizeChallengesDone({ touch: true, roots: 'sim', calm: 1, hack: true })).toEqual(done({ touch: true }));
    expect(sanitizeActiveChallenge('roots')).toBe('roots');
    expect(sanitizeActiveChallenge('calm')).toBe('calm');
    expect(sanitizeActiveChallenge('x')).toBeNull();
    expect(sanitizeActiveChallenge(null)).toBeNull();
  });
});

describe('Desafios do Jardim — regras na lógica (logic.ts)', () => {
  it('"Mãos de Luz": geradores produzem 0; cliques funcionam (e +25% depois de concluir)', () => {
    const base = makeState({ generators: { ...INITIAL_STATE.generators, rain: 10 } });
    expect(base.essencePerSecond).toBeGreaterThan(0);
    expect(getTotalEssencePerSecond({ ...base, activeChallenge: 'touch' })).toBe(0);
    const clickBase = makeState({ upgrades: { ...INITIAL_STATE.upgrades, touch: true } });
    expect(clickBase.essencePerClick).toBeGreaterThan(0);
    expect(makeState({ upgrades: { ...INITIAL_STATE.upgrades, touch: true }, activeChallenge: 'touch' }).essencePerClick).toBeCloseTo(
      clickBase.essencePerClick,
      9,
    );
    const withBonus = getClickValue({
      upgrades: clickBase.upgrades,
      trails: clickBase.trails,
      seedUpgrades: clickBase.seedUpgrades,
      essencePerSecond: 0,
      challengesDone: done({ touch: true }),
    });
    expect(withBonus).toBeCloseTo(clickBase.essencePerClick * 1.25, 9);
  });

  it('"Raízes Pacientes": cliques dão 0 (e não somam essência); produção normal', () => {
    const base = makeState({ generators: { ...INITIAL_STATE.generators, rain: 10 } });
    const inRoots = makeState({ generators: { ...INITIAL_STATE.generators, rain: 10 }, activeChallenge: 'roots', essence: 0 });
    expect(inRoots.essencePerClick).toBe(0);
    expect(inRoots.essencePerSecond).toBeCloseTo(getTotalEssencePerSecond({ ...base, activeChallenge: null }), 9);
    const clicked = generateEssence({ ...inRoots, essence: 5, totalEssence: 5 });
    expect(clicked.essence).toBe(5);
    expect(clicked.totalEssence).toBe(5);
    expect(clicked.totalClicks).toBe(inRoots.totalClicks + 1);
    // sem desafio o mesmo clique soma normalmente
    const normal = generateEssence({ ...base, essence: 5, totalEssence: 5 });
    expect(normal.essence).toBeGreaterThan(5);
  });

  it('"Céu Limpo": produção pela metade; bônus de desafios concluídos multiplicam a produção', () => {
    const base = makeState({ generators: { ...INITIAL_STATE.generators, rain: 10 } });
    const eps = base.essencePerSecond;
    expect(getTotalEssencePerSecond({ ...base, activeChallenge: 'calm' })).toBeCloseTo(eps * 0.5, 9);
    expect(getTotalEssencePerSecond({ ...base, challengesDone: done({ roots: true }) })).toBeCloseTo(eps * 1.1, 9);
    expect(getTotalEssencePerSecond({ ...base, challengesDone: done({ calm: true }) })).toBeCloseTo(eps * 1.1, 9);
    expect(getTotalEssencePerSecond({ ...base, challengesDone: done({ roots: true, calm: true }) })).toBeCloseTo(eps * 1.2, 9);
    // "Céu Limpo" ativo + bônus de "Raízes Pacientes": metade × 1,1
    expect(
      getTotalEssencePerSecond({ ...base, activeChallenge: 'calm', challengesDone: done({ roots: true }) }),
    ).toBeCloseTo(eps * 0.5 * 1.1, 9);
  });

  it('startChallenge: exige 1º Renascer, reinicia a run, mantém legado e dá 50 de essência em Raízes', () => {
    const locked = makeState({ prestigeCount: 0, totalEssence: 1000 });
    expect(startChallenge(locked, 'touch')).toBe(locked);

    const rich = makeState({
      prestigeCount: 2,
      lightSeeds: 12,
      totalLightSeeds: 30,
      maxEraReached: 4,
      totalEssence: 5000,
      essence: 5000,
      runTimeSeconds: 999,
      generators: { ...INITIAL_STATE.generators, rain: 15, seed: 4 },
      upgrades: { ...INITIAL_STATE.upgrades, touch: true, cloud: true },
      trails: { ...INITIAL_STATE.trails, click: 2, global: 3 },
      seedUpgrades: { ...INITIAL_STATE.seedUpgrades, titan_touch: 1 },
      challengesDone: done({ touch: true }),
      activeChallenge: null,
    });
    const roots = startChallenge(rich, 'roots');
    expect(roots.activeChallenge).toBe('roots');
    expect(roots.essence).toBe(50);
    expect(roots.totalEssence).toBe(0);
    expect(roots.runTimeSeconds).toBe(0);
    expect(Object.values(roots.generators).every((n) => n === 0)).toBe(true);
    expect(Object.values(roots.upgrades).every((v) => v === false)).toBe(true);
    expect(Object.values(roots.trails).every((n) => n === 0)).toBe(true);
    // legado preservado
    expect(roots.prestigeCount).toBe(2);
    expect(roots.lightSeeds).toBe(12);
    expect(roots.totalLightSeeds).toBe(30);
    expect(roots.maxEraReached).toBe(4);
    expect(roots.seedUpgrades.titan_touch).toBe(1);
    expect(roots.challengesDone.touch).toBe(true);
    expect(roots.hasClicked).toBe(true);

    // trocar de desafio reinicia de novo (sem o capital de Raízes)
    const touch = startChallenge(roots, 'touch');
    expect(touch.activeChallenge).toBe('touch');
    expect(touch.essence).toBe(0);
    expect(touch.challengesDone.touch).toBe(true);
  });

  it('conclusão no recalcDerived: marca o desafio, solta as regras e aplica o bônus', () => {
    const rich = makeState({ prestigeCount: 1, totalEssence: 1000 });
    const inRoots = startChallenge(rich, 'roots');
    const almost = recalcDerived({ ...inRoots, essence: 24_999, totalEssence: 24_999, generators: { ...inRoots.generators, rain: 20 } });
    expect(almost.activeChallenge).toBe('roots');
    expect(almost.challengesDone.roots).toBe(false);
    expect(almost.essencePerSecond).toBeGreaterThan(0);
    const completed = recalcDerived({ ...almost, essence: 25_000, totalEssence: 25_000 });
    expect(completed.activeChallenge).toBeNull();
    expect(completed.challengesDone.roots).toBe(true);
    expect(completed.challengesDone.touch).toBe(false);
    // o bônus de +10% já vale na produção derivada
    const withoutBonus = getTotalEssencePerSecond({ ...completed, challengesDone: done() });
    expect(completed.essencePerSecond).toBeCloseTo(withoutBonus * 1.1, 9);
    // e o clique volta a funcionar (regra de Raízes encerrada)
    expect(completed.essencePerClick).toBeGreaterThan(0);
  });

  it('leaveChallenge mantém a run e abandona sem bônus; prestige também encerra o desafio', () => {
    const rich = makeState({ prestigeCount: 1, lightSeeds: 3 });
    const inCalm = startChallenge(rich, 'calm');
    const progressed = { ...inCalm, essence: 1234, totalEssence: 1234, generators: { ...inCalm.generators, rain: 8 } };
    const left = leaveChallenge(progressed);
    expect(left.activeChallenge).toBeNull();
    expect(left.essence).toBe(1234);
    expect(left.generators.rain).toBe(8);
    expect(left.challengesDone.calm).toBe(false);

    // prestige durante desafio: abandona (sem bônus), mantém challengesDone e dá sementes
    const ready: GameState = {
      ...rich,
      totalEssence: 1_000_000,
      essence: 1_000_000,
      activeChallenge: 'roots',
      challengesDone: done({ touch: true }),
    };
    const after = prestige(ready);
    expect(after.prestigeCount).toBe(2);
    expect(after.lightSeeds).toBeGreaterThan(3);
    expect(after.activeChallenge).toBeNull();
    expect(after.challengesDone.touch).toBe(true);
    expect(after.challengesDone.roots).toBe(false);
  });

  it('persiste challengesDone e activeChallenge no save e sanitiza saves antigos/inválidos', () => {
    const st = makeState({ prestigeCount: 2, challengesDone: done({ touch: true, calm: true }), activeChallenge: 'roots' });
    // activeChallenge 'roots' com totalEssence 0 continua ativo após recalcDerived
    expect(st.activeChallenge).toBe('roots');
    saveGame(st, 1000);
    const loaded = loadGame(2000);
    expect(loaded.state.challengesDone).toEqual(done({ touch: true, calm: true }));
    expect(loaded.state.activeChallenge).toBe('roots');

    localStorage.setItem(
      'world-bloom-idle:save:v1',
      JSON.stringify({ version: 1, savedAt: 2000, state: { totalEssence: 10, challengesDone: { touch: true, roots: 'x' }, activeChallenge: 'hack' } }),
    );
    const sanitized = loadGame(2001).state;
    expect(sanitized.challengesDone).toEqual(done({ touch: true }));
    expect(sanitized.activeChallenge).toBeNull();

    // save antigo sem os campos: tudo falso / null
    localStorage.setItem('world-bloom-idle:save:v1', JSON.stringify({ version: 1, savedAt: 2000, state: { totalEssence: 10 } }));
    const legacy = loadGame(2001).state;
    expect(legacy.challengesDone).toEqual(done());
    expect(legacy.activeChallenge).toBeNull();
  });
});
