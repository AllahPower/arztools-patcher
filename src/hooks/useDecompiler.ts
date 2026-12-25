import { useCallback, useEffect, useRef } from 'react';
import { compile, type CompileResult } from '../core/compiler';
import { decodeCp1251, encodeCp1251 } from '../core/cp1251';
import { decompile, type DecompileOptions, type DecompileResult } from '../core/decompiler';

interface PendingCall {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

interface WorkerReply {
  id: number;
  ok: boolean;
  result?: unknown;
  error?: string;
}

export interface DecompiledSource {
  sourceText: string;
  elapsedMs: number;
}

export function useDecompiler() {
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef(new Map<number, PendingCall>());
  const idRef = useRef(0);

  useEffect(() => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('../workers/decompile.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<WorkerReply>) => {
        const reply = event.data;
        const pending = pendingRef.current.get(reply.id);
        if (!pending) return;
        pendingRef.current.delete(reply.id);
        if (reply.ok) pending.resolve(reply.result);
        else pending.reject(new Error(reply.error ?? 'worker error'));
      };
      worker.onerror = () => {
        for (const pending of pendingRef.current.values()) pending.reject(new Error('worker failed'));
        pendingRef.current.clear();
        workerRef.current = null;
        worker?.terminate();
      };
      workerRef.current = worker;
    } catch {
      workerRef.current = null;
    }
    return () => {
      worker?.terminate();
      workerRef.current = null;
      pendingRef.current.clear();
    };
  }, []);

  const callWorker = useCallback((message: Record<string, unknown>): Promise<unknown> => {
    const worker = workerRef.current;
    if (!worker) return Promise.reject(new Error('worker unavailable'));
    const id = ++idRef.current;
    return new Promise((resolve, reject) => {
      pendingRef.current.set(id, { resolve, reject });
      worker.postMessage({ ...message, id });
    });
  }, []);

  const decompileBytes = useCallback(
    async (bytes: Uint8Array, options: DecompileOptions): Promise<DecompiledSource> => {
      try {
        const result = (await callWorker({ type: 'decompile', bytes, options })) as DecompileResult;
        return { sourceText: decodeCp1251(result.source), elapsedMs: result.elapsedMs };
      } catch {
        const result = await decompile(bytes, options);
        return { sourceText: decodeCp1251(result.source), elapsedMs: result.elapsedMs };
      }
    },
    [callWorker],
  );

  const compileSource = useCallback(
    async (sourceText: string): Promise<CompileResult> => {
      const bytes = encodeCp1251(sourceText);
      try {
        return (await callWorker({ type: 'compile', bytes })) as CompileResult;
      } catch {
        return compile(bytes);
      }
    },
    [callWorker],
  );

  return { decompileBytes, compileSource };
}
