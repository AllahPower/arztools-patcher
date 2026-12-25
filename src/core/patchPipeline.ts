import { applyPatches, PATCH_LABELS, type PatchOptions, type PatchResult } from './patcher';

export interface PatchCompileResult {
  bytecode: Uint8Array;
  elapsedMs: number;
}

export type PatchCompileOutcome =
  | { ok: true; patched: PatchResult; compiled: Uint8Array; elapsedMs: number }
  | { ok: false; patched: PatchResult; error: string };

export async function applyPatchesAndCompile(
  rawSource: string,
  options: PatchOptions,
  compile: (source: string) => Promise<PatchCompileResult>,
  onCompileStart?: () => void,
): Promise<PatchCompileOutcome> {
  const patched = applyPatches(rawSource, options);
  if (patched.warnings.length > 0) {
    const attempted = patched.applied.map((id) => PATCH_LABELS[id]).join(', ');
    const summary = attempted ? `Патчи не применены (${attempted})` : 'Патчи не применены';
    return {
      ok: false,
      patched: { ...patched, applied: [], warnings: [summary, ...patched.warnings] },
      error: `${summary}: ${patched.warnings.join('; ')}`,
    };
  }

  onCompileStart?.();
  try {
    const result = await compile(patched.source);
    return {
      ok: true,
      patched,
      compiled: result.bytecode,
      elapsedMs: result.elapsedMs,
    };
  } catch (caught) {
    const reason = caught instanceof Error ? caught.message : String(caught);
    const attempted = patched.applied.map((id) => PATCH_LABELS[id]).join(', ');
    const summary = attempted ? `Патчи не применены (${attempted})` : 'Патчи не применены';
    const detail = `Результат не компилируется: ${reason}`;
    return {
      ok: false,
      patched: { ...patched, applied: [], warnings: [summary, detail] },
      error: `${summary}: ${detail}`,
    };
  }
}
