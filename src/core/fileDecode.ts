import { decodeCp1251 } from './cp1251';

const utf8FatalDecoder = new TextDecoder('utf-8', { fatal: true });

export interface DecodedLuaFile {
  text: string;
  encoding: 'utf-8' | 'cp1251';
}

export function looksBinary(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length, 4096);
  for (let i = 0; i < limit; i++) {
    if (bytes[i] === 0) return true;
  }
  return false;
}

export function decodeLuaSource(bytes: Uint8Array): DecodedLuaFile {
  if (looksBinary(bytes)) {
    throw new Error('Файл похож на бинарный и не является LuaJIT-байткодом (нет сигнатуры 1b 4c 4a)');
  }
  try {
    const text = utf8FatalDecoder.decode(bytes);
    return { text: text.replace(/^\uFEFF/, ''), encoding: 'utf-8' };
  } catch {
    return { text: decodeCp1251(bytes), encoding: 'cp1251' };
  }
}
