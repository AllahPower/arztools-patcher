import { describe, expect, it } from 'vitest';
import { encodeCp1251 } from '../src/core/cp1251';
import { decodeLuaSource, looksBinary } from '../src/core/fileDecode';

describe('fileDecode', () => {
  it('decodes UTF-8 Lua source and strips BOM', () => {
    const bytes = new TextEncoder().encode('\uFEFFprint("Привет")');
    const decoded = decodeLuaSource(bytes);
    expect(decoded.encoding).toBe('utf-8');
    expect(decoded.text).toBe('print("Привет")');
  });

  it('falls back to CP1251 for legacy Lua scripts', () => {
    const bytes = encodeCp1251('local msg = "Привет"');
    const decoded = decodeLuaSource(bytes);
    expect(decoded.encoding).toBe('cp1251');
    expect(decoded.text).toBe('local msg = "Привет"');
  });

  it('rejects binary files containing null bytes', () => {
    const bytes = new Uint8Array([0x01, 0x02, 0x00, 0x04]);
    expect(looksBinary(bytes)).toBe(true);
    expect(() => decodeLuaSource(bytes)).toThrow(/бинарный/);
  });
});
