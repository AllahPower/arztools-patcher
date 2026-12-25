import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileDrop } from './components/FileDrop';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { OptionsPanel } from './components/OptionsPanel';
import { PatchPanel } from './components/PatchPanel';
import { SourceView, type SourceEditorHandle } from './components/SourceView';
import { StatusBar, type Stage } from './components/StatusBar';
import { UpdatePanel } from './components/UpdatePanel';
import { encodeCp1251 } from './core/cp1251';
import { parseBytecodeHeader, type BytecodeHeader, type DecompileOptions } from './core/decompiler';
import { formatBytes } from './core/format';
import {
  applyPatches,
  DEFAULT_PATCH_OPTIONS,
  parseScriptVersion,
  type PatchOptions,
  type PatchResult,
} from './core/patcher';
import { downloadBinary, fetchVersionInfo, type RegionId } from './core/updates';
import { useDecompiler } from './hooks/useDecompiler';
import { useUpdater } from './hooks/useUpdater';

const REGION_IDS: RegionId[] = ['arizonaPc', 'rodinaPc', 'arizonaMobile'];

function parseDownloadRegion(): RegionId | null {
  const value = new URLSearchParams(window.location.search).get('download');
  return value && (REGION_IDS as string[]).includes(value) ? (value as RegionId) : null;
}

function downloadBlob(bytes: Uint8Array, name: string, type: string) {
  const copy = new Uint8Array(bytes);
  const blob = new Blob([copy.buffer], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const initialDownload = useMemo(() => parseDownloadRegion(), []);
  const [regionId, setRegionId] = useState<RegionId>(initialDownload ?? 'arizonaPc');
  const [autoDownload, setAutoDownload] = useState(Boolean(initialDownload));
  const autoStarted = useRef(false);
  const updater = useUpdater(regionId);
  const { decompileBytes, compileSource } = useDecompiler();
  const editorRef = useRef<SourceEditorHandle | null>(null);

  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null);
  const [fileHeader, setFileHeader] = useState<BytecodeHeader | null>(null);
  const [decompileOptions, setDecompileOptions] = useState<DecompileOptions>({
    ignoreDebugInfo: false,
    minimizeDiffs: false,
    unrestrictedAscii: true,
  });
  const [patchOptions, setPatchOptions] = useState<PatchOptions>(DEFAULT_PATCH_OPTIONS);
  const [baseSource, setBaseSource] = useState('');
  const [source, setSource] = useState('');
  const [sourceVersion, setSourceVersion] = useState(0);
  const [patchResult, setPatchResult] = useState<PatchResult | null>(null);
  const [compiled, setCompiled] = useState<Uint8Array | null>(null);
  const [compiledHeader, setCompiledHeader] = useState<BytecodeHeader | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const [message, setMessage] = useState('Загрузите файл или скачайте arztools.luac');
  const [error, setError] = useState<string | null>(null);
  const [timings, setTimings] = useState<{ decompile?: number; compile?: number }>({});

  const busy = stage === 'fetching' || stage === 'downloading' || stage === 'decompiling' || stage === 'patching' || stage === 'compiling';
  const loadedVersion = useMemo(() => (baseSource ? parseScriptVersion(baseSource) : null), [baseSource]);

  const readEditorValue = useCallback(() => editorRef.current?.getValue() ?? source, [source]);

  const runPipeline = useCallback(
    async (bytes: Uint8Array, name: string) => {
      setError(null);
      setCompiled(null);
      setCompiledHeader(null);
      setPatchResult(null);
      setBaseSource('');
      setSource('');
      setSourceVersion((value) => value + 1);
      setTimings({});
      setFileName(name);
      setFileSize(bytes.length);
      setFileBytes(bytes);
      const header = parseBytecodeHeader(bytes);
      setFileHeader(header);
      if (!header.valid) {
        setStage('error');
        setError('Файл не является LuaJIT-байткодом: нет сигнатуры 1b 4c 4a.');
        return;
      }
      try {
        setStage('decompiling');
        setMessage('Декомпиляция…');
        const decompiled = await decompileBytes(bytes, decompileOptions);
        setBaseSource(decompiled.sourceText);
        setSource(decompiled.sourceText);
        setSourceVersion((value) => value + 1);
        setTimings({ decompile: decompiled.elapsedMs });

        let finalSource = decompiled.sourceText;
        setStage('patching');
        setMessage('Применение патчей…');
        const patched = applyPatches(decompiled.sourceText, patchOptions);
        setPatchResult(patched);
        finalSource = patched.source;
        setSource(patched.source);
        setSourceVersion((value) => value + 1);
        if (patched.warnings.length > 0) {
          setStage('error');
          setError(`Патчи не применены: ${patched.warnings.join('; ')}`);
          return;
        }

        setStage('compiling');
        setMessage('Компиляция…');
        const result = await compileSource(finalSource);
        setCompiled(result.bytecode);
        setCompiledHeader(parseBytecodeHeader(result.bytecode));
        setTimings((previous) => ({ ...previous, compile: result.elapsedMs }));
        setStage('done');
        setMessage(`Байткод собран: ${formatBytes(result.bytecode.length)}`);
      } catch (caught) {
        setStage('error');
        setError(caught instanceof Error ? caught.message : String(caught));
      }
    },
    [compileSource, decompileBytes, decompileOptions, patchOptions],
  );

  const handleFile = useCallback(
    async (file: File) => {
      try {
        const buffer = await file.arrayBuffer();
        await runPipeline(new Uint8Array(buffer), file.name);
      } catch (caught) {
        setStage('error');
        setError(caught instanceof Error ? caught.message : String(caught));
      }
    },
    [runPipeline],
  );

  const handleDownloadAndPatch = useCallback(async () => {
    setError(null);
    setStage('fetching');
    setMessage('Проверка version.json…');
    try {
      const info = updater.versionInfo ?? (await fetchVersionInfo(regionId));
      setStage('downloading');
      setMessage('Загрузка arztools.luac…');
      const download = await downloadBinary(info.scriptUrl);
      await runPipeline(download.bytes, 'arztools.luac');
    } catch (caught) {
      setStage('error');
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  }, [regionId, runPipeline, updater.versionInfo]);

  useEffect(() => {
    if (!autoDownload || autoStarted.current || updater.versionLoading) return;
    autoStarted.current = true;
    void handleDownloadAndPatch();
  }, [autoDownload, handleDownloadAndPatch, updater.versionLoading]);

  useEffect(() => {
    if (!autoDownload || !compiled) return;
    if (regionId === 'arizonaMobile') {
      downloadBlob(encodeCp1251(readEditorValue()), 'arztools.patched.lua', 'application/octet-stream');
    } else {
      downloadBlob(compiled, 'arztools.luac', 'application/octet-stream');
    }
    setAutoDownload(false);
  }, [autoDownload, compiled, readEditorValue, regionId]);

  const handleDecompile = useCallback(async () => {
    if (fileBytes) await runPipeline(fileBytes, fileName);
  }, [fileBytes, fileName, runPipeline]);

  const handleApplyPatches = useCallback(() => {
    if (!baseSource) return;
    const patched = applyPatches(baseSource, patchOptions);
    setPatchResult(patched);
    setSource(patched.source);
    setSourceVersion((value) => value + 1);
    setCompiled(null);
    setCompiledHeader(null);
    setTimings((previous) => ({ decompile: previous.decompile }));
    if (patched.warnings.length > 0) {
      setStage('error');
      setError(`Патчи не применены: ${patched.warnings.join('; ')}`);
      return;
    }
    setStage('patched');
    setError(null);
    if (patched.applied.length > 0) {
      setMessage('Патчи применены — скомпилируйте для получения .luac');
    } else if (patched.skipped.length > 0) {
      setMessage('Патчи уже применены в исходнике');
    } else {
      setMessage('Патчи не выбраны');
    }
  }, [baseSource, patchOptions]);

  const handleCompile = useCallback(async () => {
    const text = readEditorValue();
    if (!text) return;
    setError(null);
    setStage('compiling');
    setMessage('Компиляция…');
    try {
      const result = await compileSource(text);
      setCompiled(result.bytecode);
      setCompiledHeader(parseBytecodeHeader(result.bytecode));
      setTimings((previous) => ({ ...previous, compile: result.elapsedMs }));
      setStage('done');
      setMessage(`Байткод собран: ${formatBytes(result.bytecode.length)}`);
    } catch (caught) {
      setStage('error');
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  }, [compileSource, readEditorValue]);

  const handleSourceEdit = useCallback(() => {
    if (!compiled && stage !== 'done' && stage !== 'patched') return;
    setCompiled(null);
    setCompiledHeader(null);
    setStage('idle');
    setMessage('Исходник изменён — скомпилируйте заново');
  }, [compiled, stage]);

  const handleReset = useCallback(() => {
    setSource(baseSource);
    setSourceVersion((value) => value + 1);
    setPatchResult(null);
    setCompiled(null);
    setCompiledHeader(null);
    setTimings((previous) => ({ decompile: previous.decompile }));
    setStage('idle');
    setMessage('Исходник сброшен');
    setError(null);
  }, [baseSource]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(readEditorValue());
      return true;
    } catch {
      return false;
    }
  }, [readEditorValue]);

  const handleDownloadSource = useCallback(() => {
    downloadBlob(encodeCp1251(readEditorValue()), 'arztools.patched.lua', 'application/octet-stream');
  }, [readEditorValue]);

  const handleDownloadBytecode = useCallback(() => {
    if (!compiled || regionId === 'arizonaMobile') return;
    if (compiledHeader?.bitop || compiledHeader?.fr2) return;
    downloadBlob(compiled, 'arztools.luac', 'application/octet-stream');
  }, [compiled, compiledHeader, regionId]);

  return (
    <div className="app">
      <Header />
      <main className="layout">
        <aside className="sidebar">
          <UpdatePanel
            regionId={regionId}
            onRegionChange={setRegionId}
            versionInfo={updater.versionInfo}
            versionError={updater.versionError}
            versionLoading={updater.versionLoading}
            offline={updater.offline}
            offlineError={updater.offlineError}
            offlineLoading={updater.offlineLoading}
            onRefresh={updater.refreshAll}
            onDownloadAndPatch={handleDownloadAndPatch}
            busy={busy}
          />
          <FileDrop
            fileName={fileName}
            fileSize={fileSize}
            header={fileHeader}
            onFile={handleFile}
            disabled={busy}
          />
          <OptionsPanel
            options={decompileOptions}
            onChange={setDecompileOptions}
            onDecompile={handleDecompile}
            hasFile={Boolean(fileBytes)}
            busy={busy}
          />
          <PatchPanel
            options={patchOptions}
            onChange={setPatchOptions}
            onApply={handleApplyPatches}
            onCompile={handleCompile}
            onReset={handleReset}
            onDownloadSource={handleDownloadSource}
            onDownloadBytecode={handleDownloadBytecode}
            patchResult={patchResult}
            compiled={compiled}
            compiledHeader={compiledHeader}
            hasSource={Boolean(source)}
            busy={busy}
            version={loadedVersion ?? updater.versionInfo?.version}
            regionId={regionId}
          />
        </aside>
        <section className="workspace">
          <StatusBar stage={stage} message={message} error={error} timings={timings} />
          <SourceView
            source={source}
            version={sourceVersion}
            editorRef={editorRef}
            onCopy={handleCopy}
            onEdit={handleSourceEdit}
            disabled={busy}
          />
        </section>
      </main>
      <Footer />
    </div>
  );
}
