import { describe, expect, it, vi } from 'vitest';
import { applyPatchesAndCompile } from '../src/core/patchPipeline';
import { DEFAULT_PATCH_OPTIONS, type PatchOptions } from '../src/core/patcher';

const OFF: PatchOptions = {
  ...DEFAULT_PATCH_OPTIONS,
  debugMode: false,
  developerMode: false,
  casamode: false,
  updateRedirect: false,
};

describe('applyPatchesAndCompile', () => {
  it('does not compile when a patch anchor is missing', async () => {
    const compile = vi.fn(async () => ({ bytecode: new Uint8Array([1]), elapsedMs: 1 }));
    const outcome = await applyPatchesAndCompile('arizona_pc\nprint("x")\n', { ...OFF, debugMode: true }, compile);

    expect(outcome.ok).toBe(false);
    expect(compile).not.toHaveBeenCalled();
    if (!outcome.ok) {
      expect(outcome.patched.applied).toEqual([]);
      expect(outcome.patched.warnings[0]).toBe('Патчи не применены');
      expect(outcome.error).toContain('Патчи не применены');
    }
  });

  it('rejects a patched result that does not compile', async () => {
    const compile = vi.fn(async () => {
      throw new Error('unexpected symbol near <eof>');
    });
    const source = 'rodina_pc\nfunction update.check()\nend\n';
    const outcome = await applyPatchesAndCompile(source, { ...OFF, disableUpdateCheck: true }, compile);

    expect(compile).toHaveBeenCalledOnce();
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.patched.applied).toEqual([]);
      expect(outcome.patched.warnings).toEqual([
        'Патчи не применены (Disable Update Check)',
        'Результат не компилируется: unexpected symbol near <eof>',
      ]);
      expect(outcome.error).toContain('Результат не компилируется');
    }
  });

  it('returns compiled bytecode when the patched source compiles', async () => {
    const bytecode = new Uint8Array([0x1b, 0x4c, 0x4a]);
    const compile = vi.fn(async () => ({ bytecode, elapsedMs: 12 }));
    const source = 'rodina_pc\nfunction update.check()\nend\n';
    const outcome = await applyPatchesAndCompile(source, { ...OFF, disableUpdateCheck: true }, compile);

    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.patched.applied).toEqual(['disableUpdateCheck']);
      expect(outcome.compiled).toBe(bytecode);
      expect(outcome.elapsedMs).toBe(12);
    }
  });
});
