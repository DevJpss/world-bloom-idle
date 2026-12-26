import { describe, expect, it } from 'vitest';
import {
  motionAttribute,
  nextMotionPref,
  resolveReducedMotion,
  sanitizeMotionPref,
} from './motion';

describe('preferência de movimento (motion.ts)', () => {
  it('sanitiza valores desconhecidos como auto', () => {
    expect(sanitizeMotionPref('on')).toBe('on');
    expect(sanitizeMotionPref('off')).toBe('off');
    expect(sanitizeMotionPref('auto')).toBe('auto');
    expect(sanitizeMotionPref(undefined)).toBe('auto');
    expect(sanitizeMotionPref(null)).toBe('auto');
    expect(sanitizeMotionPref('reduce')).toBe('auto');
    expect(sanitizeMotionPref(true)).toBe('auto');
    expect(sanitizeMotionPref(0)).toBe('auto');
  });

  it('auto segue o sistema; on vence o sistema; off força estático', () => {
    expect(resolveReducedMotion('auto', true)).toBe(true);
    expect(resolveReducedMotion('auto', false)).toBe(false);
    expect(resolveReducedMotion('on', true)).toBe(false);
    expect(resolveReducedMotion('on', false)).toBe(false);
    expect(resolveReducedMotion('off', true)).toBe(true);
    expect(resolveReducedMotion('off', false)).toBe(true);
  });

  it('o interruptor alterna entre animado e estático (mesmo com o sistema reduzido)', () => {
    // sistema pede movimento reduzido: auto = estático → ligar vira 'on'; depois desligar vira 'off'
    expect(nextMotionPref('auto', true)).toBe('on');
    expect(nextMotionPref('on', true)).toBe('off');
    expect(nextMotionPref('off', true)).toBe('on');
    // sistema permite movimento: auto = animado → desligar vira 'off'
    expect(nextMotionPref('auto', false)).toBe('off');
    expect(nextMotionPref('off', false)).toBe('on');
    expect(nextMotionPref('on', false)).toBe('off');
  });

  it('atributo data-motion', () => {
    expect(motionAttribute(true)).toBe('reduced');
    expect(motionAttribute(false)).toBe('full');
  });
});
