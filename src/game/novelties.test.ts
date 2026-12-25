import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_IDS,
  GENERATORS,
  TRAILS,
  UPGRADES,
  applyAchievements,
  INITIAL_STATE,
  isGeneratorUnlocked,
  isTrailUnlocked,
  isUpgradeUnlocked,
  recalcDerived,
} from './logic';
import {
  NOVELTY_CATEGORIES,
  NOVELTY_STORAGE_KEY,
  countNovelties,
  emptyNoveltySeen,
  getAvailableNoveltyIds,
  getNewNoveltyIds,
  markNoveltySeen,
  sanitizeNoveltySeen,
} from './novelties';
import type { GameState } from './types';

function makeState(partial: Partial<GameState> = {}): GameState {
  return recalcDerived({
    ...INITIAL_STATE,
    generators: { ...INITIAL_STATE.generators },
    upgrades: { ...INITIAL_STATE.upgrades },
    trails: { ...INITIAL_STATE.trails },
    achievements: { ...INITIAL_STATE.achievements },
    ...partial,
  });
}

describe('novidades das abas (selos que somem ao clicar)', () => {
  it('jogo novo: Geradores (chuva), Upgrades e Trilhas liberados pela era 0 são novidade; Conquistas começam zeradas', () => {
    const state = makeState();
    const available = getAvailableNoveltyIds(state);
    expect(available.generators).toEqual(['rain']);
    expect(available.upgrades).toEqual(
      UPGRADES.filter((u) => isUpgradeUnlocked(state, u)).map((u) => u.id),
    );
    // 8 upgrades já liberados na era 0: os sem era mínima + a Nuvem Carregada (upgrade da chuva, era 0)
    expect(available.upgrades).toEqual(['touch', 'cloud', 'song', 'pulse', 'symphony', 'cup', 'heart', 'cosmos']);
    expect(available.upgrades.length).toBe(8);
    expect(available.trails).toEqual(
      TRAILS.filter((t) => isTrailUnlocked(state, t)).map((t) => t.id),
    );
    expect(available.trails).toEqual(['gen_rain', 'global', 'click', 'comboWindow', 'comboMax']);
    expect(available.achievements).toEqual([]);

    const fresh = getNewNoveltyIds(state, emptyNoveltySeen());
    expect(countNovelties(fresh)).toEqual({ generators: 1, upgrades: 8, trails: 5, achievements: 0 });
  });

  it('marcar uma aba como vista zera só aquela categoria; as outras continuam com o selo', () => {
    const state = makeState();
    const seen0 = emptyNoveltySeen();
    const fresh = getNewNoveltyIds(state, seen0);

    const seen1 = markNoveltySeen(seen0, 'generators', fresh.generators);
    expect(seen1).not.toBe(seen0);
    expect(seen1.generators).toEqual(['rain']);
    expect(countNovelties(getNewNoveltyIds(state, seen1))).toEqual({
      generators: 0,
      upgrades: 8,
      trails: 5,
      achievements: 0,
    });

    // clicar de novo sem nada novo devolve a mesma referência (não regrava/rerenderiza à toa)
    expect(markNoveltySeen(seen1, 'generators', ['rain'])).toBe(seen1);
    // ids desconhecidos, de outra categoria ou repetidos são ignorados (mesma referência)
    expect(markNoveltySeen(seen1, 'generators', ['rain', 'nao-existe', 'rain'])).toBe(seen1);
    expect(markNoveltySeen(seen1, 'generators', ['nao-existe'])).toBe(seen1);
    expect(markNoveltySeen(seen1, 'upgrades', ['rain'])).toBe(seen1);
  });

  it('subir de era libera geradores/upgrades/trilhas novas: só o que ainda não foi visto vira novidade', () => {
    const era0 = makeState();
    let seen = emptyNoveltySeen();
    // jogador abre todas as abas na era 0
    for (const category of NOVELTY_CATEGORIES) {
      seen = markNoveltySeen(seen, category, getNewNoveltyIds(era0, seen)[category]);
    }
    expect(countNovelties(getNewNoveltyIds(era0, seen))).toEqual({
      generators: 0,
      upgrades: 0,
      trails: 0,
      achievements: 0,
    });

    // era 1 (Esfriando): libera a Semente Mágica, o Adubo (upgrade dela) e a trilha dela
    const era1 = makeState({ totalEssence: 30 });
    const fresh1 = getNewNoveltyIds(era1, seen);
    expect(fresh1.generators).toEqual(['seed']);
    expect(fresh1.trails).toEqual(['gen_seed']);
    expect(fresh1.upgrades).toEqual(['fertilizer']); // Adubo Encantado exige a Semente Mágica
    for (const category of NOVELTY_CATEGORIES) {
      seen = markNoveltySeen(seen, category, fresh1[category]);
    }

    // era 4 (Mundo Vivo): árvore, pássaro, vila e os upgrades/trilhas deles
    const era4 = makeState({ totalEssence: 5000 });
    const fresh4 = getNewNoveltyIds(era4, seen);
    expect(fresh4.generators).toEqual(['tree', 'bird', 'village', 'workshop', 'temple']);
    expect(fresh4.upgrades).toEqual(['roots', 'melody', 'hearth', 'tools', 'faith']);
    expect(fresh4.trails).toEqual(['gen_tree', 'gen_bird', 'gen_village', 'gen_workshop', 'gen_temple']);
    for (const category of NOVELTY_CATEGORIES) {
      seen = markNoveltySeen(seen, category, fresh4[category]);
    }

    // era 5 (Mundo Radiante): libera Observatório/Fonte/Portal e os upgrades/trilhas da era
    const era5 = makeState({ totalEssence: 10_000_000 });
    const fresh5 = getNewNoveltyIds(era5, seen);
    expect(fresh5.generators).toEqual(['observatory', 'fountain', 'portal']);
    expect(fresh5.upgrades).toEqual(
      expect.arrayContaining(['sky_eyes', 'pulse_max', 'comet', 'pulse_flow', 'sky_echo', 'lens', 'waters', 'alignment']),
    );
    expect(fresh5.trails).toEqual(expect.arrayContaining(['gen_observatory', 'gen_fountain', 'gen_portal', 'eventPower', 'eventDuration', 'offlineCap']));
    expect(fresh5.upgrades).toEqual(['sky_eyes', 'pulse_max', 'lens', 'waters', 'comet', 'pulse_flow', 'sky_echo', 'alignment']);
    expect(fresh5.trails).toEqual(['gen_observatory', 'gen_fountain', 'gen_portal', 'eventPower', 'eventDuration', 'offlineCap']);
    // não inclui o que já era das eras anteriores nem eras futuras
    expect(fresh5.upgrades).not.toContain('touch');
    expect(fresh5.upgrades).not.toContain('constellation');
    expect(fresh5.upgrades).not.toContain('fuel');
    expect(fresh5.generators).not.toContain('rocket');
    expect(fresh5.generators).not.toContain('forge');
    for (const category of NOVELTY_CATEGORIES) {
      seen = markNoveltySeen(seen, category, fresh5[category]);
    }

    // era 7: entram os geradores e trilhas do Mundo Singular
    const era7 = makeState({ totalEssence: 1e24 });
    const fresh7 = getNewNoveltyIds(era7, seen);
    expect(fresh7.generators).toEqual(['rocket', 'station', 'beacon', 'forge', 'dyson', 'singularity']);
    expect(fresh7.upgrades).toEqual(['constellation', 'fuel', 'greenhouse', 'prism', 'bellows', 'swarm', 'awakening', 'horizon']);
    expect(fresh7.trails).toEqual(['gen_rocket', 'gen_station', 'gen_beacon', 'gen_forge', 'gen_dyson', 'gen_singularity']);
  });

  it('Renascer não faz o que já foi visto virar novidade de novo', () => {
    const before = makeState({ totalEssence: 100_000_000_000 });
    let seen = emptyNoveltySeen();
    for (const category of NOVELTY_CATEGORIES) {
      seen = markNoveltySeen(seen, category, getNewNoveltyIds(before, seen)[category]);
    }
    // depois do Renascer a era volta para 0 (só a chuva liberada, e ela já foi vista)
    const afterPrestige = makeState({ totalEssence: 0, prestigeCount: 1, lightSeeds: 10 });
    const fresh = getNewNoveltyIds(afterPrestige, seen);
    expect(fresh.generators).toEqual([]);
    expect(fresh.upgrades).toEqual([]);
    expect(fresh.trails).toEqual([]);
  });

  it('conquistas: cada desbloqueio novo entra no selo e some ao clicar em Conquistas', () => {
    let state = makeState();
    let seen = emptyNoveltySeen();
    // primeira conquista (Primeiro toque) via estado com 1 clique
    state = applyAchievements({ ...state, totalClicks: 1 });
    state = applyAchievements({ ...state, totalClicks: 50 });
    const fresh = getNewNoveltyIds(state, seen);
    expect(fresh.achievements).toEqual(ACHIEVEMENT_IDS.filter((id) => state.achievements[id]));
    expect(fresh.achievements).toEqual(expect.arrayContaining(['first_touch', 'clicker_50']));

    seen = markNoveltySeen(seen, 'achievements', fresh.achievements);
    expect(getNewNoveltyIds(state, seen).achievements).toEqual([]);

    // uma conquista nova depois: só ela aparece
    state = applyAchievements({ ...state, generators: { ...state.generators, rain: 1 } });
    const after = getNewNoveltyIds(state, seen);
    expect(after.achievements).toEqual(['first_rain']);
    seen = markNoveltySeen(seen, 'achievements', after.achievements);
    expect(getNewNoveltyIds(state, seen).achievements).toEqual([]);
  });

  it('upgrade comprado continua "disponível" (não vira novidade de novo) e não muda o que está pendente', () => {
    const state = makeState({ totalEssence: 10_000_000 });
    let seen = emptyNoveltySeen();
    const fresh = getNewNoveltyIds(state, seen);
    seen = markNoveltySeen(seen, 'upgrades', fresh.upgrades);
    const withBought = applyAchievements(state); // recalcula derivados sem mudar eras
    const bought: GameState = { ...withBought, upgrades: { ...withBought.upgrades, touch: true } };
    const after = getNewNoveltyIds(bought, seen);
    expect(after.upgrades).toEqual([]);
    expect(getAvailableNoveltyIds(state).upgrades).toContain('touch');
  });

  it('sanitiza o que vem do localStorage: lixo, ids desconhecidos e repetidos são descartados', () => {
    expect(NOVELTY_STORAGE_KEY).toBe('world-bloom-idle:novelties:v1');
    expect(sanitizeNoveltySeen(null)).toEqual(emptyNoveltySeen());
    expect(sanitizeNoveltySeen('texto')).toEqual(emptyNoveltySeen());
    expect(sanitizeNoveltySeen([])).toEqual(emptyNoveltySeen());

    const dirty = {
      generators: ['rain', 'rain', 'nao-existe', 42, null, 'seed'],
      upgrades: 'touch',
      trails: ['gen_rain', 'gen_rain'],
      achievements: ['first_touch', { id: 'x' }],
      extra: ['ignorado'],
    };
    expect(sanitizeNoveltySeen(dirty)).toEqual({
      generators: ['rain', 'seed'],
      upgrades: [],
      trails: ['gen_rain'],
      achievements: ['first_touch'],
    });

    // todos os ids reais do catálogo sobrevivem à sanitização
    const full = {
      generators: GENERATORS.map((g) => g.id),
      upgrades: UPGRADES.map((u) => u.id),
      trails: TRAILS.map((t) => t.id),
      achievements: [...ACHIEVEMENT_IDS],
    };
    expect(sanitizeNoveltySeen(full)).toEqual(full);
    // e, com tudo visto, não sobra novidade em nenhuma categoria
    const state = makeState({ totalEssence: 1e24 });
    const allSeen = markNoveltySeen(
      markNoveltySeen(
        markNoveltySeen(markNoveltySeen(full, 'achievements', []), 'generators', []),
        'upgrades',
        [],
      ),
      'trails',
      [],
    );
    expect(allSeen).toBe(full);
    // com tudo visto e nenhuma conquista desbloqueada no estado, não sobra novidade
    expect(countNovelties(getNewNoveltyIds(state, full))).toEqual({
      generators: 0,
      upgrades: 0,
      trails: 0,
      achievements: 0,
    });
  });

  it('getAvailableNoveltyIds não expõe gerador bloqueado pela era mesmo com upgrades comprados', () => {
    const state = makeState({ totalEssence: 5000 });
    const available = getAvailableNoveltyIds(state);
    // totalEssence 5.000 = era 4 (Mundo Vivo): entram os 7 primeiros geradores
    expect(available.generators).toEqual(['rain', 'seed', 'tree', 'bird', 'village', 'workshop', 'temple']);
    expect(GENERATORS.filter((g) => isGeneratorUnlocked(state.totalEssence, g)).map((g) => g.id)).toEqual(
      available.generators,
    );
    expect(available.generators).not.toContain('rocket');
  });
});
