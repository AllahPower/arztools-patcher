import { describe, expect, it } from 'vitest';
import { computeMinimalChange, parseLuaOutline } from '../src/core/luaTools';

describe('computeMinimalChange', () => {
  it('returns null for identical text', () => {
    expect(computeMinimalChange('abc', 'abc')).toBeNull();
  });

  it('computes a narrow insertion diff without replacing the whole document', () => {
    const oldText = 'local a = 1\nvar_0_24.debug = BETA\nreturn a\n';
    const newText = 'local a = 1\nvar_0_24.debug = true\nDEBUG_MODE = true\nreturn a\n';
    const change = computeMinimalChange(oldText, newText);
    expect(change).not.toBeNull();
    const applied = oldText.slice(0, change!.from) + change!.insert + oldText.slice(change!.to);
    expect(applied).toBe(newText);
    expect(change!.from).toBeGreaterThan(20);
    expect(change!.to).toBeLessThan(oldText.length - 8);
  });
});

describe('parseLuaOutline', () => {
  it('extracts functions, locals, methods, and patch markers with line numbers', () => {
    const sample = [
      'function main()',
      'end',
      'local function helper(x, y)',
      'end',
      'function net.auth.check(bg)',
      'end',
      'update.check = function()',
      'end',
      '-- CASA_MODE_BEGIN: local fallback',
    ].join('\n');

    const items = parseLuaOutline(sample);
    expect(items.map((item) => [item.kind, item.label, item.line])).toEqual([
      ['function', 'main', 1],
      ['local', 'helper', 3],
      ['method', 'net.auth.check', 5],
      ['method', 'update.check', 7],
      ['marker', 'CASA_MODE_BEGIN: local fallback', 9],
    ]);
  });
});
