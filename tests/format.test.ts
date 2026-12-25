import { describe, expect, it } from 'vitest';
import { formatCount, plural } from '../src/core/format';

describe('plural', () => {
  it('picks the Russian form for a count', () => {
    expect(plural(1, 'строка', 'строки', 'строк')).toBe('строка');
    expect(plural(2, 'строка', 'строки', 'строк')).toBe('строки');
    expect(plural(5, 'строка', 'строки', 'строк')).toBe('строк');
    expect(plural(11, 'строка', 'строки', 'строк')).toBe('строк');
    expect(plural(21, 'строка', 'строки', 'строк')).toBe('строка');
    expect(plural(66807, 'строка', 'строки', 'строк')).toBe('строк');
    expect(plural(0, 'символ', 'символа', 'символов')).toBe('символов');
  });
});

describe('formatCount', () => {
  it('formats counts with ru-RU grouping', () => {
    expect(formatCount(66807).replace(/\s/g, ' ')).toBe('66 807');
    expect(formatCount(42)).toBe('42');
  });
});
