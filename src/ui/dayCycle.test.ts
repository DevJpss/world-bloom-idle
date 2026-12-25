import { describe, expect, it } from 'vitest';
import { DAY_CYCLE_MS, getSkyFromPhase, getSkyState, normalizePhase } from './dayCycle';

describe('ciclo dia/noite', () => {
  it('normaliza a fase para 0..1, inclusive negativa', () => {
    expect(normalizePhase(0)).toBe(0);
    expect(normalizePhase(0.25)).toBe(0.25);
    expect(normalizePhase(1.25)).toBeCloseTo(0.25, 9);
    expect(normalizePhase(-0.25)).toBeCloseTo(0.75, 9);
  });

  it('meio-dia: sol a pino, sem noite', () => {
    const sky = getSkyFromPhase(0.25);
    expect(sky.moment).toBe('day');
    expect(sky.daylight).toBeCloseTo(1, 6);
    expect(sky.night).toBeCloseTo(0, 6);
    expect(sky.sunX).toBeCloseTo(50, 6);
    expect(sky.sunY).toBeLessThan(30);
  });

  it('meia-noite: lua a pino, sem dia', () => {
    const sky = getSkyFromPhase(0.75);
    expect(sky.moment).toBe('night');
    expect(sky.daylight).toBeCloseTo(0, 6);
    expect(sky.night).toBeCloseTo(1, 6);
    expect(sky.moonX).toBeCloseTo(50, 6);
    expect(sky.moonY).toBeLessThan(30);
  });

  it('amanhecer e anoitecer ficam no horizonte', () => {
    const dawn = getSkyFromPhase(0);
    expect(dawn.moment).toBe('dawn');
    expect(dawn.daylight).toBeCloseTo(0, 6);
    expect(dawn.night).toBeCloseTo(0, 6);
    expect(dawn.sunX).toBeCloseTo(10, 6);
    expect(dawn.sunY).toBeCloseTo(60, 6);

    const dusk = getSkyFromPhase(0.5);
    expect(dusk.moment).toBe('dusk');
    expect(dusk.daylight).toBeCloseTo(0, 6);
    expect(dusk.sunX).toBeCloseTo(90, 6);
  });

  it('é periódico e aceita relógio em ms', () => {
    const a = getSkyState(1_234_567);
    const b = getSkyState(1_234_567 + DAY_CYCLE_MS * 3);
    expect(b.phase).toBeCloseTo(a.phase, 9);
    expect(b.daylight).toBeCloseTo(a.daylight, 9);
    expect(b.night).toBeCloseTo(a.night, 9);

    const noon = getSkyState(DAY_CYCLE_MS * 0.25);
    expect(noon.moment).toBe('day');
  });
});
