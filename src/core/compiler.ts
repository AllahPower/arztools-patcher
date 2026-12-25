import { createLuaJIT, type LuaJITEngine } from 'luajit-wasm';
import { parseBytecodeHeader } from './decompiler';

export interface CompileResult {
  bytecode: Uint8Array;
  elapsedMs: number;
}

let enginePromise: Promise<LuaJITEngine> | null = null;

function baseUrl(): string {
  return (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
}

async function getEngine(): Promise<LuaJITEngine> {
  if (!enginePromise) {
    enginePromise = createLuaJIT({ wasmUrl: `${baseUrl()}wasm/luajit_wasm.wasm` });
  }
  return enginePromise;
}

export async function compile(source: Uint8Array): Promise<CompileResult> {
  const engine = await getEngine();
  const inputPath = '/work/input.lua';
  const outputPath = '/work/output.lj';

  engine.mountFile(inputPath, source);

  const script = `
    local fn, loadError = loadfile(${JSON.stringify(inputPath)})
    if not fn then return 'ERR:' .. tostring(loadError) end
    local ok, dumped = pcall(string.dump, fn, true)
    if not ok then return 'ERR:' .. tostring(dumped) end
    local file, openError = io.open(${JSON.stringify(outputPath)}, 'wb')
    if not file then return 'ERR:' .. tostring(openError) end
    file:write(dumped)
    file:close()
    return 'OK:' .. tostring(#dumped)
  `;

  const started = performance.now();
  let result: string | undefined;
  try {
    result = await engine.doString(script);
  } catch (error) {
    throw new Error(`compiler: ${error instanceof Error ? error.message : String(error)}`);
  }
  const elapsedMs = performance.now() - started;

  if (!result || result.startsWith('ERR:')) {
    throw new Error(result ? result.slice(4) : 'compiler: empty result');
  }

  const bytecode = engine.readFile(outputPath);
  const header = parseBytecodeHeader(bytecode);
  if (!header.valid) {
    throw new Error('compiler: output is not LuaJIT bytecode');
  }
  return { bytecode, elapsedMs };
}
