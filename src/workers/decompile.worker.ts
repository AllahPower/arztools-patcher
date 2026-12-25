import { compile } from '../core/compiler';
import { decompile, type DecompileOptions } from '../core/decompiler';

interface DecompileRequest {
  id: number;
  type: 'decompile';
  bytes: Uint8Array;
  options: DecompileOptions;
}

interface CompileRequest {
  id: number;
  type: 'compile';
  bytes: Uint8Array;
}

type WorkerRequest = DecompileRequest | CompileRequest;

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  try {
    if (request.type === 'decompile') {
      const result = await decompile(request.bytes, request.options);
      self.postMessage({ id: request.id, ok: true, result }, [result.source.buffer]);
    } else {
      const result = await compile(request.bytes);
      self.postMessage({ id: request.id, ok: true, result }, [result.bytecode.buffer]);
    }
  } catch (error) {
    self.postMessage({ id: request.id, ok: false, error: error instanceof Error ? error.message : String(error) });
  }
};
