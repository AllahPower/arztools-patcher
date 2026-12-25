import { describe, expect, it } from 'vitest';
import { decodeCp1251, encodeCp1251 } from '../src/core/cp1251';

describe('cp1251', () => {
  it('round-trips every byte', () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, index) => index);
    expect(Array.from(encodeCp1251(decodeCp1251(bytes)))).toEqual(Array.from(bytes));
  });

  it('decodes Cyrillic', () => {
    expect(decodeCp1251(Uint8Array.from([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]))).toBe('Привет');
  });
});
