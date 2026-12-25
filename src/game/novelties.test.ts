import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_IDS,
  GENERATOR_FORMS,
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
  it('jogo novo: só o que é da era 0 (Origem) conta como novidade — o resto fica invisível até a era chegar', () => {
    const state = makeState();
    const available = getAvailableNoveltyIds(state);
    expect(available.generators).toEqual(['rain']);
    expect(available.upgrades).toEqual(
      UPGRADES.filter((u) => isUpgradeUnlocked(state, u)).map((u) => u.id),
    );
    // era 0: Toque de Vida, Nuvem Carregada (upgrade da chuva), Canção, Pulso e Sinfonia
    expect(available.upgrades).toEqual(['touch', 'cloud', 'song', 'pulse', 'symphony']);
    expect(available.trails).toEqual(
      TRAILS.filter((t) => isTrailUnlocked(state, t)).map((t) => t.id),
    );
    // era 0: só a trilha da chuva (global/click/combo só abrem nas eras 2–4)
    expect(available.trails).toEqual(['gen_rain']);
    expect(available.achievements).toEqual([]);

    const fresh = getNewNoveltyIds(state, emptyNoveltySeen());
    expect(countNovelties(fresh)).toEqual({ generators: 1, upgrades: 5, trails: 1, achievements: 0 });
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
      upgrades: 5,
      trails: 1,
      achievements: 0,
    });

    // clicar de novo sem nada novo devolve a mesma referência (não regrava/rerenderiza à toa)
    expect(markNoveltySeen(seen1, 'generators', ['rain'])).toBe(seen1);
    // ids desconhecidos, de outra categoria ou repetidos são ignorados (mesma referência)
    expect(markNoveltySeen(seen1, 'generators', ['rain', 'nao-existe', 'rain'])).toBe(seen1);
    expect(markNoveltySeen(seen1, 'generators', ['nao-existe'])).toBe(seen1);
    expect(markNoveltySeen(seen1, 'upgrades', ['rain'])).toBe(seen1);
  });

  it('subir de era libera geradores/upgrades/trilhas novas de acordo com o tema da era; só o que ainda não foi visto vira novidade', () => {
    // totalEssence no limiar de cada era + o que cada uma deve revelar de novo (além do que já era das anteriores)
    const expected = [
      { total: 0, era: 0, gens: ['rain'], trails: ['gen_rain'], ups: ['touch', 'cloud', 'song', 'pulse', 'symphony'] },
      // Milagres do Jardim (v11): cada era ganhou upgrades únicos novos
      { total: 30, era: 1, gens: ['seed'], trails: ['gen_seed'], ups: ['fertilizer', 'mist', 'warm_rain'] },
      { total: 200, era: 2, gens: ['tree'], trails: ['gen_tree', 'click'], ups: ['roots', 'seed_song', 'sap', 'grove'] },
      { total: 1000, era: 3, gens: ['bird'], trails: ['gen_bird'], ups: ['melody', 'forest_touch', 'bloom', 'golden_flock'] },
      {
        total: 5000,
        era: 4,
        gens: ['village', 'workshop', 'temple'],
        trails: ['gen_village', 'gen_workshop', 'gen_temple', 'global', 'comboWindow', 'comboMax'],
        ups: ['hearth', 'cup', 'tools', 'faith', 'village_bells', 'masons', 'choir'],
      },
      {
        total: 10_000_000,
        era: 5,
        gens: ['observatory', 'fountain', 'portal'],
        trails: ['gen_observatory', 'gen_fountain', 'gen_portal', 'eventPower', 'eventDuration', 'offlineCap'],
        ups: [
          'tree_radiant', 'bird_spirits', 'village_tents', 'workshop_arcane', 'temple_sanctuary',
          'sky_eyes', 'pulse_max', 'lens', 'waters', 'comet', 'pulse_flow', 'heart', 'cosmos', 'sky_echo', 'alignment',
          'star_map', 'youth_spring',
        ],
      },
      {
        total: 100_000_000_000,
        era: 6,
        gens: ['rocket', 'station', 'beacon'],
        trails: ['gen_rocket', 'gen_station', 'gen_beacon'],
        ups: ['tree_circuit', 'bird_drones', 'village_towers', 'workshop_reactor', 'temple_starlight', 'constellation', 'fuel', 'greenhouse', 'prism', 'twin_portal', 'sky_harvest', 'star_fleet'],
      },
      {
        total: 1e24,
        era: 7,
        gens: ['forge', 'dyson', 'singularity'],
        trails: ['gen_forge', 'gen_dyson', 'gen_singularity'],
        ups: ['village_spires', 'bellows', 'swarm', 'awakening', 'horizon', 'steward_wind', 'steward_hands', 'steward_harmony', 'steward_overclock', 'steward_ascendant', 'sky_calendar', 'cosmic_hand'],
      },
      {
        total: 1e36,
        era: 8,
        gens: ['quasar', 'nebula', 'infinity'],
        trails: ['gen_quasar', 'gen_nebula', 'gen_infinity'],
        ups: ['quasar_jet', 'nebula_bloom', 'eternal_bloom', 'infinity_spark', 'steward_eternal', 'comet_rain'],
      },
      {
        total: 1e50,
        era: 9,
        gens: ['dream', 'starlight', 'heart'],
        trails: ['gen_dream', 'gen_starlight', 'gen_heart'],
        ups: ['dream_spinner', 'star_awakening', 'cosmic_dream', 'heartbeat', 'dream_hand', 'steward_dream'],
      },
    ];
    let seen = emptyNoveltySeen();
    let totalSeenUps = 0;
    for (const step of expected) {
      const state = makeState({ totalEssence: step.total });
      const fresh = getNewNoveltyIds(state, seen);
      expect(fresh.generators).toEqual(step.gens);
      expect(fresh.trails).toEqual(step.trails);
      // ordem do catálogo: comparamos como conjunto (a ordem de UPGRADES difere do agrupamento por era acima)
      expect([...fresh.upgrades].sort()).toEqual([...step.ups].sort());
      expect(fresh.achievements).toEqual([]);
      totalSeenUps += fresh.upgrades.length;
      for (const category of NOVELTY_CATEGORIES) {
        seen = markNoveltySeen(seen, category, fresh[category]);
      }
      // depois de marcar tudo como visto, nada fica pendente
      expect(countNovelties(getNewNoveltyIds(state, seen))).toEqual({
        generators: 0,
        upgrades: 0,
        trails: 0,
        achievements: 0,
      });
      // todas as formas das eras 5/6/7 contam como novidade quando a era chega
      for (const form of GENERATOR_FORMS.filter((x) => x.era === step.era)) {
        expect(step.ups).toContain(form.upgradeId);
      }
    }
    // todo o catálogo de upgrades (76) passou como novidade exatamente uma vez ao longo das 10 eras
    expect(totalSeenUps).toBe(UPGRADES.length);
    expect(seen.upgrades).toHaveLength(UPGRADES.length);
    expect(seen.generators).toHaveLength(GENERATORS.length);
    expect(seen.trails).toHaveLength(TRAILS.length);
    // upgrades/trails de eras futuras não aparecem antes da hora (nada de "Desbloqueia em" na loja)
    const era3 = makeState({ totalEssence: 1000 });
    expect(getAvailableNoveltyIds(era3).upgrades).not.toContain('village_tents');
    expect(getAvailableNoveltyIds(era3).upgrades).not.toContain('village_towers');
    expect(getAvailableNoveltyIds(era3).trails).not.toContain('global');
    expect(getAvailableNoveltyIds(era3).generators).toEqual(['rain', 'seed', 'tree', 'bird']);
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
