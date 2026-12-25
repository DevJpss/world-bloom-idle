import { describe, expect, it } from 'vitest';
import {
  buildLeaderboardScore,
  buildLeaderboardView,
  compareLeaderboardEntries,
  isLeaderboardNameTaken,
  LEADERBOARD_ACTIVE_MS,
  LEADERBOARD_MAX_EPS,
  LEADERBOARD_MAX_LIFETIME,
  LEADERBOARD_TOP,
  normalizeLeaderboardEntry,
  parseLeaderboardJournal,
  parseLeaderboardStore,
  pruneLeaderboardStore,
  sanitizePlayerId,
  sanitizePlayerName,
  serializeLeaderboardJournal,
  validatePlayerName,
  type LeaderboardEntry,
} from './leaderboard';
import { INITIAL_STATE } from './logic';

const NOW = 1_800_000_000_000;

function entry(overrides: Partial<LeaderboardEntry> & { playerId: string; name: string }): LeaderboardEntry {
  return {
    lifetimeEssence: 1000,
    totalEssence: 100,
    essencePerSecond: 10,
    stage: 2,
    prestigeCount: 0,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('nome do jogador no ranking', () => {
  it('sanitiza espaços, caracteres de controle e <> e limita a 16 caracteres', () => {
    expect(sanitizePlayerName('  Ana   Clara  ')).toBe('Ana Clara');
    expect(sanitizePlayerName('João\n\tPedro')).toBe('João Pedro');
    expect(sanitizePlayerName('<b>Ana</b>')).toBe('bAna/b');
    expect(sanitizePlayerName('ABCDEFGHIJKLMNOPQRSTUV')).toBe('ABCDEFGHIJKLMNOP');
    expect(sanitizePlayerName('  ')).toBe('');
    expect(sanitizePlayerName(42)).toBe('');
    expect(sanitizePlayerName('😀😀')).toBe('😀😀');
  });

  it('valida nome: precisa ter de 2 a 16 caracteres depois de sanitizar', () => {
    expect(validatePlayerName('Ana')).toEqual({ ok: true, name: 'Ana' });
    expect(validatePlayerName(' A ')).toEqual({ ok: false, error: 'too_short' });
    expect(validatePlayerName('   ')).toEqual({ ok: false, error: 'empty' });
    expect(validatePlayerName(null)).toEqual({ ok: false, error: 'empty' });
    const long = validatePlayerName('NomeMuitoCompridoDemais');
    expect(long.ok).toBe(true);
    if (long.ok) expect(Array.from(long.name).length).toBe(16);
  });

  it('detecta nome em uso sem diferenciar maiúsculas, ignorando o próprio jogador', () => {
    const entries = [entry({ playerId: 'p-ana', name: 'Ana' }), entry({ playerId: 'p-joao', name: 'João' })];
    expect(isLeaderboardNameTaken(entries, 'ANA')).toBe(true);
    expect(isLeaderboardNameTaken(entries, 'ana')).toBe(true);
    expect(isLeaderboardNameTaken(entries, ' Ana ')).toBe(true);
    expect(isLeaderboardNameTaken(entries, 'Joao')).toBe(false); // acento diferencia
    expect(isLeaderboardNameTaken(entries, 'Ana', 'p-ana')).toBe(false); // mantendo o próprio nome
    expect(isLeaderboardNameTaken(entries, 'Ana', 'p-joao')).toBe(true);
    expect(isLeaderboardNameTaken(entries, '')).toBe(false);
  });

  it('sanitiza playerId (só letras, números, _ e -; até 64)', () => {
    expect(sanitizePlayerId('p-abc_123')).toBe('p-abc_123');
    expect(sanitizePlayerId('<script>x</script>')).toBe('scriptxscript');
    expect(sanitizePlayerId('a'.repeat(100))).toHaveLength(64);
    expect(sanitizePlayerId(123)).toBe('');
  });
});

describe('entradas do ranking', () => {
  it('normaliza números: piso, limites, total da run nunca passa do vitalício', () => {
    const result = normalizeLeaderboardEntry(
      {
        playerId: 'p-1',
        name: '  Ana  ',
        lifetimeEssence: 1234.9,
        totalEssence: 9999.9,
        essencePerSecond: 12.346,
        stage: 99,
        prestigeCount: 2.9,
      },
      NOW,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.entry).toEqual({
      playerId: 'p-1',
      name: 'Ana',
      lifetimeEssence: 1234,
      totalEssence: 1234,
      essencePerSecond: 12.35,
      stage: 9,
      prestigeCount: 2,
      updatedAt: NOW,
    });
  });

  it('zera valores negativos/NaN/Infinity e limita valores absurdos', () => {
    const result = normalizeLeaderboardEntry(
      {
        playerId: 'p-1',
        name: 'Bia',
        lifetimeEssence: Number.POSITIVE_INFINITY,
        totalEssence: -50,
        essencePerSecond: Number.NaN,
        stage: -3,
        prestigeCount: 'muitos',
      },
      NOW,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // Infinity/NaN não viram pontuação máxima: são tratados como 0 (inválidos)
    expect(result.entry.lifetimeEssence).toBe(0);
    expect(result.entry.totalEssence).toBe(0);
    expect(result.entry.essencePerSecond).toBe(0);
    expect(result.entry.stage).toBe(0);
    expect(result.entry.prestigeCount).toBe(0);

    // valor finito acima do teto do ranking é limitado a LEADERBOARD_MAX_LIFETIME (1e300)
    const huge = normalizeLeaderboardEntry(
      { playerId: 'p-2', name: 'Caio', lifetimeEssence: 2e300, essencePerSecond: 5e305 },
      NOW,
    );
    expect(huge.ok).toBe(true);
    if (huge.ok) {
      expect(huge.entry.lifetimeEssence).toBe(LEADERBOARD_MAX_LIFETIME);
      expect(huge.entry.essencePerSecond).toBe(LEADERBOARD_MAX_EPS);
    }
    expect(LEADERBOARD_MAX_LIFETIME).toBe(1e300);
    expect(LEADERBOARD_MAX_EPS).toBe(1e300);
  });

  it('números gigantes do fim de jogo (1e33+) contam de verdade: nada de achatar em 1e30/1e15 nem empatar o topo', () => {
    // dois jogadores acima do antigo teto de 1e30 com produções acima de 1e15 continuam distintos
    const a = normalizeLeaderboardEntry(
      { playerId: 'p-a', name: 'Alfa', lifetimeEssence: 3.817e38, totalEssence: 2e38, essencePerSecond: 2.5e30, stage: 7, prestigeCount: 0 },
      NOW,
    );
    const b = normalizeLeaderboardEntry(
      { playerId: 'p-b', name: 'Beta', lifetimeEssence: 1.2e36, totalEssence: 1.2e36, essencePerSecond: 9e26, stage: 7, prestigeCount: 4 },
      NOW,
    );
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(a.entry.lifetimeEssence).toBe(3.817e38);
    expect(a.entry.essencePerSecond).toBe(2.5e30);
    expect(b.entry.lifetimeEssence).toBe(1.2e36);
    expect(b.entry.essencePerSecond).toBe(9e26);
    // ranking: Alfa na frente (3,8e38 > 1,2e36); sem o clamp antigo os dois empatariam em 1e30 e o desempate seria pela produção (também empatada em 1e15)
    expect(compareLeaderboardEntries(a.entry, b.entry)).toBeLessThan(0);
    const view = buildLeaderboardView([b.entry, a.entry], 'p-b', NOW);
    expect(view.entries.map((e) => e.name)).toEqual(['Alfa', 'Beta']);
    expect(view.you?.rank).toBe(2);
  });

  it('recusa playerId inválido e nome vazio/curto', () => {
    expect(normalizeLeaderboardEntry({ playerId: '', name: 'Ana' }, NOW)).toEqual({
      ok: false,
      error: 'invalid_player',
    });
    expect(normalizeLeaderboardEntry({ playerId: 'p-1', name: '   ' }, NOW)).toEqual({
      ok: false,
      error: 'invalid_name',
    });
    expect(normalizeLeaderboardEntry({ playerId: 'p-1', name: 'A' }, NOW)).toEqual({
      ok: false,
      error: 'name_too_short',
    });
  });

  it('ordena por essência vitalícia e desempata por produção/s, Renasceres e nome', () => {
    const a = entry({ playerId: 'p-a', name: 'Ana', lifetimeEssence: 5000, essencePerSecond: 10 });
    const b = entry({ playerId: 'p-b', name: 'Bia', lifetimeEssence: 5000, essencePerSecond: 20 });
    const c = entry({ playerId: 'p-c', name: 'Caio', lifetimeEssence: 9000, essencePerSecond: 1 });
    expect([a, b, c].sort(compareLeaderboardEntries).map((e) => e.name)).toEqual(['Caio', 'Bia', 'Ana']);

    const d = entry({ playerId: 'p-d', name: 'Duda', lifetimeEssence: 5000, essencePerSecond: 20, prestigeCount: 2 });
    expect([b, d].sort(compareLeaderboardEntries).map((e) => e.name)).toEqual(['Duda', 'Bia']);

    const e1 = entry({ playerId: 'p-e1', name: 'Zé', lifetimeEssence: 10 });
    const e2 = entry({ playerId: 'p-e2', name: 'Éva', lifetimeEssence: 10 });
    expect([e1, e2].sort(compareLeaderboardEntries).map((e) => e.name)).toEqual(['Éva', 'Zé']);
  });

  it('monta a visão: top 6, jogador fora do top aparece em you, inativos (>7 dias) somem', () => {
    const entries: LeaderboardEntry[] = [];
    for (let i = 1; i <= 8; i++) {
      entries.push(
        entry({
          playerId: `p-${i}`,
          name: `Jogador ${i}`,
          lifetimeEssence: i * 1000,
          updatedAt: NOW - 1000,
        }),
      );
    }
    entries.push(entry({ playerId: 'p-old', name: 'Antigo', lifetimeEssence: 9_999_999, updatedAt: NOW - LEADERBOARD_ACTIVE_MS - 1 }));

    // p-8 é o líder (8000); p-2 está fora do top 6 (7º lugar)
    const topView = buildLeaderboardView(entries, 'p-2', NOW);
    expect(topView.entries).toHaveLength(LEADERBOARD_TOP);
    expect(topView.entries.map((e) => e.rank)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(topView.entries.map((e) => e.name)).toEqual([
      'Jogador 8',
      'Jogador 7',
      'Jogador 6',
      'Jogador 5',
      'Jogador 4',
      'Jogador 3',
    ]);
    expect(topView.totalPlayers).toBe(8);
    expect(topView.you?.rank).toBe(7);
    expect(topView.you?.entry.name).toBe('Jogador 2');
    expect(topView.you?.entry.lifetimeEssence).toBe(2000);
    expect(topView.updatedAt).toBe(NOW);

    const leaderView = buildLeaderboardView(entries, 'p-8', NOW);
    expect(leaderView.you?.rank).toBe(1);
    expect(leaderView.entries.some((e) => e.playerId === 'p-old')).toBe(false);

    const viewerInTop = buildLeaderboardView(entries, 'p-8', NOW, 1);
    expect(viewerInTop.entries).toHaveLength(1);
    expect(viewerInTop.you?.rank).toBe(1);

    const stranger = buildLeaderboardView(entries, 'p-desconhecido', NOW);
    expect(stranger.you).toBeNull();
    expect(stranger.totalPlayers).toBe(8);

    const empty = buildLeaderboardView([], 'p-x', NOW);
    expect(empty).toEqual({ entries: [], you: null, totalPlayers: 0, updatedAt: NOW });
  });

  it('diário append-only: fica a versão mais recente de cada jogador, ignorando lixo', () => {
    const older = entry({ playerId: 'p-1', name: 'Ana', lifetimeEssence: 100, updatedAt: NOW - 2000 });
    const newer = entry({ playerId: 'p-1', name: 'Ana', lifetimeEssence: 900, updatedAt: NOW - 1000 });
    const other = entry({ playerId: 'p-2', name: 'Bia', lifetimeEssence: 500, updatedAt: NOW - 1500 });
    const raw = [
      JSON.stringify(older),
      'linha quebrada {',
      JSON.stringify(other),
      JSON.stringify(newer),
      '',
      '{"playerId":"p-3","name":"A","lifetimeEssence":1,"updatedAt":1}', // nome curto: inválido
    ].join('\n');
    const parsed = parseLeaderboardJournal(raw);
    expect(Object.keys(parsed).sort()).toEqual(['p-1', 'p-2']);
    expect(parsed['p-1'].lifetimeEssence).toBe(900);
    expect(parsed['p-2'].lifetimeEssence).toBe(500);
    expect(parseLeaderboardJournal(null)).toEqual({});
    expect(parseLeaderboardJournal('')).toEqual({});

    const roundTrip = parseLeaderboardJournal(serializeLeaderboardJournal([other, newer]));
    expect(Object.keys(roundTrip).sort()).toEqual(['p-1', 'p-2']);
    expect(roundTrip['p-1'].lifetimeEssence).toBe(900);
    expect(serializeLeaderboardJournal([])).toBe('');
  });

  it('prune remove entradas com mais de 30 dias e não muta o mapa original', () => {
    const day = 24 * 3600 * 1000;
    const store: Record<string, LeaderboardEntry> = {
      old: entry({ playerId: 'old', name: 'Velho', updatedAt: NOW - 31 * day }),
      fresh: entry({ playerId: 'fresh', name: 'Novo', updatedAt: NOW - 2 * day }),
      recent: entry({ playerId: 'recent', name: 'Recente', updatedAt: NOW - 1000 }),
    };
    const pruned = pruneLeaderboardStore(store, NOW);
    expect(Object.keys(pruned).sort()).toEqual(['fresh', 'recent']);
    expect(Object.keys(store).sort()).toEqual(['fresh', 'old', 'recent']);
  });

  it('parseLeaderboardStore tolera lixo, descarta inválidos e aceita playerId vindo da chave', () => {
    expect(parseLeaderboardStore(null)).toEqual({});
    expect(parseLeaderboardStore('{quebrado')).toEqual({});
    expect(parseLeaderboardStore('[]')).toEqual({});
    const raw = JSON.stringify({
      'p-key': { name: 'Ana', lifetimeEssence: 500, totalEssence: 100, essencePerSecond: 5, stage: 1, prestigeCount: 0, updatedAt: NOW },
      bad: { name: 'A', lifetimeEssence: 10, updatedAt: NOW },
      stale: { name: 'Sem data', lifetimeEssence: 10, updatedAt: 0 },
      weird: 'não é objeto',
    });
    const parsed = parseLeaderboardStore(raw);
    expect(Object.keys(parsed)).toEqual(['p-key']);
    expect(parsed['p-key']).toMatchObject({ playerId: 'p-key', name: 'Ana', lifetimeEssence: 500, updatedAt: NOW });
  });
});

describe('pontuação a partir do estado do jogo', () => {
  it('envia essência vitalícia (métrica), total da run, produção/s, era e Renasceres', () => {
    const state = {
      ...INITIAL_STATE,
      lifetimeEssence: 1234.9,
      totalEssence: 500.7,
      essencePerSecond: 12.346,
      prestigeCount: 2,
      generators: { ...INITIAL_STATE.generators },
      upgrades: { ...INITIAL_STATE.upgrades },
      achievements: { ...INITIAL_STATE.achievements },
    };
    expect(buildLeaderboardScore(state)).toEqual({
      lifetimeEssence: 1234,
      totalEssence: 500,
      essencePerSecond: 12.35,
      stage: 2, // totalEssence 500 = Brotando
      prestigeCount: 2,
    });
  });

  it('valores inválidos não viram NaN/negativo', () => {
    const state = {
      ...INITIAL_STATE,
      lifetimeEssence: Number.NaN,
      totalEssence: -10,
      essencePerSecond: Number.POSITIVE_INFINITY,
      prestigeCount: -4,
      generators: { ...INITIAL_STATE.generators },
      upgrades: { ...INITIAL_STATE.upgrades },
      achievements: { ...INITIAL_STATE.achievements },
    };
    const score = buildLeaderboardScore(state);
    expect(score.lifetimeEssence).toBe(0);
    expect(score.totalEssence).toBe(0);
    expect(score.essencePerSecond).toBe(0);
    expect(score.prestigeCount).toBe(0);
    expect(score.stage).toBe(0);
  });
});
