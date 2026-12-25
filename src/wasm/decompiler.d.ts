interface DecompilerModule {
  _malloc(size: number): number;
  _free(pointer: number): void;
  HEAPU8: Uint8Array;
  ccall(name: string, returnType: string | null, argTypes: string[], args: unknown[]): number;
}

export default function createLuaJITDecompiler(options?: {
  locateFile?: (path: string) => string;
}): Promise<DecompilerModule>;
