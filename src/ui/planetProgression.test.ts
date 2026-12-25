import { describe, expect, it } from 'vitest';
import { getBirdCount, getFlowerCount, getTreeBoost, getVillageTier } from './planetProgression';

describe('progressão visual do planeta', () => {
  it('árvores crescem em 10 / 25 / 50 unidades', () => {
    expect(getTreeBoost(0)).toBe(0);
    expect(getTreeBoost(9)).toBe(0);
    expect(getTreeBoost(10)).toBe(1);
    expect(getTreeBoost(24)).toBe(1);
    expect(getTreeBoost(25)).toBe(2);
    expect(getTreeBoost(49)).toBe(2);
    expect(getTreeBoost(50)).toBe(3);
    expect(getTreeBoost(5000)).toBe(3);
  });

  it('vila evolui: cabana → fogueira → luzes de festa', () => {
    expect(getVillageTier(0)).toBe(0);
    expect(getVillageTier(1)).toBe(1);
    expect(getVillageTier(2)).toBe(1);
    expect(getVillageTier(3)).toBe(2);
    expect(getVillageTier(24)).toBe(2);
    expect(getVillageTier(25)).toBe(3);
  });

  it('pássaros vão até 3 e nunca ficam negativos', () => {
    expect(getBirdCount(0)).toBe(0);
    expect(getBirdCount(1)).toBe(1);
    expect(getBirdCount(2)).toBe(2);
    expect(getBirdCount(3)).toBe(3);
    expect(getBirdCount(24)).toBe(3);
    expect(getBirdCount(-4)).toBe(0);
  });

  it('flores vêm de sementes maduras, adubo e eras, com teto 4', () => {
    expect(getFlowerCount(0, false, 0)).toBe(0);
    expect(getFlowerCount(9, false, 2)).toBe(0);
    expect(getFlowerCount(10, false, 2)).toBe(1);
    expect(getFlowerCount(10, true, 2)).toBe(2);
    expect(getFlowerCount(10, true, 3)).toBe(3);
    expect(getFlowerCount(10, true, 4)).toBe(4);
    expect(getFlowerCount(0, true, 4)).toBe(3);
    expect(getFlowerCount(500, true, 5)).toBe(4);
  });
});
