import createLuaJITDecompiler from '../wasm/decompiler.js';

export interface DecompileOptions {
  ignoreDebugInfo: boolean;
  minimizeDiffs: boolean;
  unrestrictedAscii: boolean;
}

export interface DecompileResult {
  source: Uint8Array;
  elapsedMs: number;
}

export interface BytecodeHeader {
  valid: boolean;
  version: number;
  flags: number;
  stripped: boolean;
  ffi: boolean;
  fr2: boolean;
  bitop: boolean;
  size: number;
}

interface DecompilerModule {
  _malloc(size: number): number;
  _free(pointer: number): void;
  HEAPU8: Uint8Array;
  ccall(name: string, returnType: string | null, argTypes: string[], args: unknown[]): number;
}

let modulePromise: Promise<DecompilerModule> | null = null;

function baseUrl(): string {
  return (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
}

async function loadModule(): Promise<DecompilerModule> {
  if (!modulePromise) {
    modulePromise = createLuaJITDecompiler({ locateFile: (path) => `${baseUrl()}wasm/${path}` });
  }
  return modulePromise;
}

export function parseBytecodeHeader(bytes: Uint8Array): BytecodeHeader {
  const valid = bytes.length >= 5 && bytes[0] === 0x1b && bytes[1] === 0x4c && bytes[2] === 0x4a;
  if (!valid) {
    return { valid: false, version: 0, flags: 0, stripped: false, ffi: false, fr2: false, bitop: false, size: bytes.length };
  }
  const version = bytes[3];
  const flags = bytes[4];
  return {
    valid: true,
    version,
    flags,
    stripped: (flags & 0x02) !== 0,
    ffi: (flags & 0x04) !== 0,
    fr2: (flags & 0x08) !== 0,
    bitop: (flags & 0x10) !== 0,
    size: bytes.length,
  };
}

export async function decompile(bytecode: Uint8Array, options: DecompileOptions): Promise<DecompileResult> {
  const mod = await loadModule();
  const inputPointer = mod._malloc(bytecode.length);
  const lengthPointer = mod._malloc(4);
  if (!inputPointer || !lengthPointer) {
    if (inputPointer) mod._free(inputPointer);
    if (lengthPointer) mod._free(lengthPointer);
    throw new Error('decompiler: out of memory');
  }

  mod.HEAPU8.set(bytecode, inputPointer);
  const started = performance.now();
  const outputPointer = mod.ccall(
    'ljd_decompile',
    'number',
    ['number', 'number', 'number', 'number', 'number', 'number'],
    [
      inputPointer,
      bytecode.length,
      options.ignoreDebugInfo ? 1 : 0,
      options.minimizeDiffs ? 1 : 0,
      options.unrestrictedAscii ? 1 : 0,
      lengthPointer,
    ],
  );
  const elapsedMs = performance.now() - started;

  const rawLength =
    mod.HEAPU8[lengthPointer] |
    (mod.HEAPU8[lengthPointer + 1] << 8) |
    (mod.HEAPU8[lengthPointer + 2] << 16) |
    (mod.HEAPU8[lengthPointer + 3] << 24);
  const failed = rawLength < 0;
  const length = Math.abs(rawLength);
  const output = outputPointer ? mod.HEAPU8.slice(outputPointer, outputPointer + length) : new Uint8Array();

  if (outputPointer) mod.ccall('ljd_free', null, ['number'], [outputPointer]);
  mod._free(inputPointer);
  mod._free(lengthPointer);

  if (failed) {
    throw new Error(new TextDecoder().decode(output) || 'decompiler: unknown error');
  }
  return { source: output, elapsedMs };
}
