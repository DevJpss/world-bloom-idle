import { describe, expect, it } from 'vitest';
import {
  appendCapped,
  buildTelemetryExport,
  buildTelemetrySnapshot,
  createPlayerId,
  createSessionId,
  isTelemetryEvent,
  parseTelemetryEvents,
  takeBatch,
  type TelemetryEvent,
} from './telemetry';
import { INITIAL_STATE } from './logic';

function event(name: string, ms: number): TelemetryEvent {
  return { name, ms, at: 1_700_000_000_000 + ms };
}

describe('telemetria (puro)', () => {
  it('buildTelemetrySnapshot resume o estado com estágio, upgrades e geradores', () => {
    const state = {
      ...INITIAL_STATE,
      essence: 1234.56,
      totalEssence: 5000,
      lifetimeEssence: 9000,
      essencePerSecond: 12.345,
      playTimeSeconds: 601.2,
      runTimeSeconds: 300.9,
      totalClicks: 77,
      eventsSeen: 3,
      lightSeeds: 2,
      prestigeCount: 1,
      generators: { ...INITIAL_STATE.generators, rain: 20, village: 2 },
      upgrades: { ...INITIAL_STATE.upgrades, touch: true, cloud: true, pulse: true },
    };
    const snap = buildTelemetrySnapshot(state);
    expect(snap.totalEssence).toBe(5000);
    expect(snap.essence).toBe(1235);
    expect(snap.essencePerSecond).toBe(12.35);
    expect(snap.playTimeSeconds).toBe(601);
    expect(snap.stage).toBe(4);
    expect(snap.stageName).toBe('Mundo Vivo');
    expect(snap.prestigeCount).toBe(1);
    expect(snap.lightSeeds).toBe(2);
    expect(snap.clicks).toBe(77);
    expect(snap.eventsSeen).toBe(3);
    expect(snap.generators).toEqual({ ...INITIAL_STATE.generators, rain: 20, village: 2 });
    expect(snap.upgradesOwned).toEqual(['touch', 'cloud', 'pulse']);
    expect(snap.upgradesCount).toBe(3);
    // o snapshot não compartilha a referência dos geradores
    expect(snap.generators).not.toBe(state.generators);
  });

  it('appendCapped mantém só os mais recentes e não muta a lista original', () => {
    const original = [1, 2, 3];
    expect(appendCapped(original, [4, 5], 4)).toEqual([2, 3, 4, 5]);
    expect(original).toEqual([1, 2, 3]);
    expect(appendCapped(original, [], 5)).toEqual([1, 2, 3]);
    expect(appendCapped(original, [4], 0)).toEqual([]);
    expect(appendCapped(original, [4], 1)).toEqual([4]);
  });

  it('parseTelemetryEvents tolera lixo, filtra inválidos e limita ao cap', () => {
    expect(parseTelemetryEvents(null)).toEqual([]);
    expect(parseTelemetryEvents('{quebrado')).toEqual([]);
    expect(parseTelemetryEvents('{"não":"array"}')).toEqual([]);
    const raw = JSON.stringify([
      event('a', 0),
      { name: '', ms: 1, at: 2 },
      { name: 'sem ms', at: 2 },
      { name: 'ms string', ms: '1', at: 2 },
      null,
      event('b', 10),
      event('c', 20),
    ]);
    expect(parseTelemetryEvents(raw, 10).map((e) => e.name)).toEqual(['a', 'b', 'c']);
    expect(parseTelemetryEvents(raw, 2).map((e) => e.name)).toEqual(['b', 'c']);
  });

  it('isTelemetryEvent valida nome e tempos finitos', () => {
    expect(isTelemetryEvent(event('x', 1))).toBe(true);
    expect(isTelemetryEvent({ name: 'x', ms: Number.NaN, at: 1 })).toBe(false);
    expect(isTelemetryEvent({ name: 'x', ms: 1, at: Infinity })).toBe(false);
    expect(isTelemetryEvent('x')).toBe(false);
  });

  it('takeBatch separa o lote do que fica para depois', () => {
    const list = [event('a', 1), event('b', 2), event('c', 3)];
    const { batch, rest } = takeBatch(list, 2);
    expect(batch.map((e) => e.name)).toEqual(['a', 'b']);
    expect(rest.map((e) => e.name)).toEqual(['c']);
    expect(takeBatch(list, 0)).toEqual({ batch: [], rest: list });
    expect(takeBatch(list, 99).rest).toEqual([]);
  });

  it('ids anônimos são determinísticos com random/now fixos e diferentes com random variado', () => {
    const id = createPlayerId(() => 0.5, () => 1_700_000_000_000);
    expect(id).toBe(createPlayerId(() => 0.5, () => 1_700_000_000_000));
    expect(id).toMatch(/^p-[a-z0-9]+-[a-z0-9]{14}$/);
    expect(id).not.toBe(createPlayerId(() => 0.25, () => 1_700_000_000_000));
    const sid = createSessionId(() => 0.5, () => 12345);
    expect(sid).toMatch(/^s-[a-z0-9]+-[a-z0-9]{7}$/);
    expect(createSessionId(() => 0.4, () => 12345)).not.toBe(sid);
    // nunca gera NaN/undefined com random extremo
    expect(createPlayerId(() => 0, () => 0)).toMatch(/^p-0-/);
  });

  it('buildTelemetryExport monta o JSON de exportação', () => {
    const out = buildTelemetryExport({
      playerId: 'p-1',
      sessionId: 's-1',
      log: [event('session_start', 0)],
      outbox: [],
      exportedAt: 123,
    });
    expect(out).toEqual({
      app: 'world-bloom-idle',
      exportVersion: 1,
      playerId: 'p-1',
      sessionId: 's-1',
      exportedAt: 123,
      log: [event('session_start', 0)],
      outbox: [],
    });
  });
});
