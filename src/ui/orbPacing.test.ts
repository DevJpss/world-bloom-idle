import { describe, expect, it } from 'vitest';
import { getOrbSpawnInterval, getOrbTravelDuration } from './orbPacing';

describe('ritmo dos orbes de essência', () => {
  it('produção maior = orbes saem mais rápido (intervalo menor)', () => {
    expect(getOrbSpawnInterval(0)).toBe(600);
    expect(getOrbSpawnInterval(0.1)).toBe(420);
    expect(getOrbSpawnInterval(100)).toBeLessThan(getOrbSpawnInterval(10));
    expect(getOrbSpawnInterval(1_000_000)).toBeGreaterThanOrEqual(110);
    expect(getOrbSpawnInterval(1e12)).toBe(110);
  });

  it('produção maior = orbes chegam mais rápido (duração menor)', () => {
    expect(getOrbTravelDuration(0, 0.5)).toBe(1000);
    expect(getOrbTravelDuration(1000, 0.5)).toBeLessThan(getOrbTravelDuration(10, 0.5));
    expect(getOrbTravelDuration(1e12, 0.5)).toBeGreaterThanOrEqual(380);
  });
});
