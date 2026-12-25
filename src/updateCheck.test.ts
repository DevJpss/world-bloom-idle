import { describe, expect, it } from 'vitest';
import { isUpdateAvailable, readBuildId } from './updateCheck';

describe('aviso de nova versão', () => {
  it('só avisa quando o build do servidor é diferente e ambos são válidos', () => {
    expect(isUpdateAvailable('abc', 'abc')).toBe(false);
    expect(isUpdateAvailable('abc', 'def')).toBe(true);
    expect(isUpdateAvailable('', 'def')).toBe(false);
    expect(isUpdateAvailable('abc', '')).toBe(false);
    expect(isUpdateAvailable('abc', null)).toBe(false);
    expect(isUpdateAvailable('abc', undefined)).toBe(false);
    expect(isUpdateAvailable('abc', 123)).toBe(false);
    expect(isUpdateAvailable('', '')).toBe(false);
  });

  it('lê o buildId do version.json tolerando lixo', () => {
    expect(readBuildId({ buildId: 'k3j4h5' })).toBe('k3j4h5');
    expect(readBuildId({ buildId: '' })).toBeNull();
    expect(readBuildId({ buildId: 42 })).toBeNull();
    expect(readBuildId({})).toBeNull();
    expect(readBuildId(null)).toBeNull();
    expect(readBuildId('texto')).toBeNull();
    expect(readBuildId([])).toBeNull();
  });
});
