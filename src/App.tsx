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
import { decodeLuaSource } from './core/fileDecode';
import { formatBytes } from './core/format';
import { applyPatchesAndCompile } from './core/patchPipeline';
import {
  detectSourceRegion,
  normalizePatchOptions,
  parseScriptVersion,
  type PatchOptions,
  type PatchResult,
} from './core/patcher';
import { readJsonStorage, writeJsonStorage } from './core/storage';
import { downloadBinary, fetchVersionInfo, type RegionId } from './core/updates';
import { useDecompiler } from './hooks/useDecompiler';
import { useTheme } from './hooks/useTheme';
import { useUpdater } from './hooks/useUpdater';

const REGION_IDS: RegionId[] = ['arizonaPc', 'rodinaPc', 'arizonaMobile'];
const REGION_KEY = 'arztools-patcher:region';
const PATCH_KEY = 'arztools-patcher:patches';
const DECOMPILE_KEY = 'arztools-patcher:decompiler';

const DEFAULT_DECOMPILE_OPTIONS: DecompileOptions = {
  ignoreDebugInfo: false,
  minimizeDiffs: false,
  unrestrictedAscii: true,
};

function parseDownloadRegion(): RegionId | null {
  const value = new URLSearchParams(window.location.search).get('download');
  return value && (REGION_IDS as string[]).includes(value) ? (value as RegionId) : null;
}

function loadInitialRegion(downloadRegion: RegionId | null): RegionId {
  if (downloadRegion) return downloadRegion;
  const saved = readJsonStorage<string>(REGION_KEY);
  return saved && (REGION_IDS as string[]).includes(saved) ? (saved as RegionId) : 'arizonaPc';
}

function loadInitialPatchOptions(): PatchOptions {
  return normalizePatchOptions(readJsonStorage<Partial<PatchOptions>>(PATCH_KEY));
}

function loadInitialDecompileOptions(): DecompileOptions {
  const saved = readJsonStorage<Partial<DecompileOptions>>(DECOMPILE_KEY);
  if (!saved || typeof saved !== 'object') return DEFAULT_DECOMPILE_OPTIONS;
  return {
    ignoreDebugInfo:
      typeof saved.ignoreDebugInfo === 'boolean' ? saved.ignoreDebugInfo : DEFAULT_DECOMPILE_OPTIONS.ignoreDebugInfo,
    minimizeDiffs:
      typeof saved.minimizeDiffs === 'boolean' ? saved.minimizeDiffs : DEFAULT_DECOMPILE_OPTIONS.minimizeDiffs,
    unrestrictedAscii:
      typeof saved.unrestrictedAscii === 'boolean'
        ? saved.unrestrictedAscii
        : DEFAULT_DECOMPILE_OPTIONS.unrestrictedAscii,
  };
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
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const initialDownload = useMemo(() => parseDownloadRegion(), []);
  const { preference: themePreference, resolvedTheme, setPreference: setThemePreference } = useTheme();
  const [regionId, setRegionId] = useState<RegionId>(() => loadInitialRegion(initialDownload));
  const [autoDownload, setAutoDownload] = useState(Boolean(initialDownload));
  const autoStarted = useRef(false);
  const updater = useUpdater(regionId);
  const { decompileBytes, compileSource } = useDecompiler();
  const editorRef = useRef<SourceEditorHandle | null>(null);

  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null);
  const [fileHeader, setFileHeader] = useState<BytecodeHeader | null>(null);
  const [sourceEncoding, setSourceEncoding] = useState<'utf-8' | 'cp1251' | null>(null);
  const [decompileOptions, setDecompileOptions] = useState<DecompileOptions>(() => loadInitialDecompileOptions());
  const [patchOptions, setPatchOptions] = useState<PatchOptions>(() => loadInitialPatchOptions());
  const [baseSource, setBaseSource] = useState('');
  const [source, setSource] = useState('');
  const [sourceVersion, setSourceVersion] = useState(0);
  const [loadId, setLoadId] = useState(0);
  const [patchResult, setPatchResult] = useState<PatchResult | null>(null);
  const [compiled, setCompiled] = useState<Uint8Array | null>(null);
  const [compiledHeader, setCompiledHeader] = useState<BytecodeHeader | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const [message, setMessage] = useState('Загрузите файл или скачайте свежую версию arztools');
  const [error, setError] = useState<string | null>(null);
  const [timings, setTimings] = useState<{ decompile?: number; compile?: number }>({});

  const busy =
    stage === 'fetching' ||
    stage === 'downloading' ||
    stage === 'decompiling' ||
    stage === 'patching' ||
    stage === 'compiling';
  const loadedVersion = useMemo(() => (baseSource ? parseScriptVersion(baseSource) : null), [baseSource]);
  const detectedRegion = useMemo(() => (baseSource ? detectSourceRegion(baseSource) : 'unknown'), [baseSource]);
  const hasBytecode = Boolean(fileBytes && fileHeader?.valid);

  useEffect(() => {
    if (!initialDownload) writeJsonStorage(REGION_KEY, regionId);
  }, [initialDownload, regionId]);

  useEffect(() => {
    writeJsonStorage(PATCH_KEY, patchOptions);
  }, [patchOptions]);

  useEffect(() => {
    writeJsonStorage(DECOMPILE_KEY, decompileOptions);
  }, [decompileOptions]);

  const readEditorValue = useCallback(() => editorRef.current?.getValue() ?? source, [source]);

  const runPatchAndCompile = useCallback(
    async (rawSource: string) => {
      setStage('patching');
      setMessage('Применение патчей…');
      const outcome = await applyPatchesAndCompile(rawSource, patchOptions, compileSource, () => {
        setStage('compiling');
        setMessage('Компиляция…');
      });
      setPatchResult(outcome.patched);
      setSourceVersion((value) => value + 1);
      if (!outcome.ok) {
        setSource(rawSource);
        setCompiled(null);
        setCompiledHeader(null);
        setAutoDownload(false);
        setStage('error');
        setError(outcome.error);
        return;
      }
      setSource(outcome.patched.source);
      setCompiled(outcome.compiled);
      setCompiledHeader(parseBytecodeHeader(outcome.compiled));
      setTimings((previous) => ({ ...previous, compile: outcome.elapsedMs }));
      setStage('done');
      setError(null);
      setMessage(`Байткод собран: ${formatBytes(outcome.compiled.length)}`);
    },
    [compileSource, patchOptions],
  );

  const runPipeline = useCallback(
    async (bytes: Uint8Array, name: string) => {
      setError(null);
      setCompiled(null);
      setCompiledHeader(null);
      setPatchResult(null);
      setBaseSource('');
      setSource('');
      setLoadId((value) => value + 1);
      setSourceVersion((value) => value + 1);
      setSourceEncoding(null);
      setTimings({});
      setFileName(name);
      setFileSize(bytes.length);
      setFileBytes(bytes);

      const header = parseBytecodeHeader(bytes);
      setFileHeader(header);

      try {
        let loadedText = '';
        if (header.valid) {
          setStage('decompiling');
          setMessage('Декомпиляция…');
          const decompiled = await decompileBytes(bytes, decompileOptions);
          loadedText = decompiled.sourceText;
          setTimings({ decompile: decompiled.elapsedMs });
        } else if (name.toLowerCase().endsWith('.lua')) {
          const decoded = decodeLuaSource(bytes);
          loadedText = decoded.text;
          setSourceEncoding(decoded.encoding);
        } else {
          setStage('error');
          setError('Файл не является LuaJIT-байткодом: нет сигнатуры 1b 4c 4a');
          return;
        }

        setBaseSource(loadedText);
        setSource(loadedText);
        setSourceVersion((value) => value + 1);
        await runPatchAndCompile(loadedText);
      } catch (caught) {
        setStage('error');
        setError(caught instanceof Error ? caught.message : String(caught));
      }
    },
    [decompileBytes, decompileOptions, runPatchAndCompile],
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
    setMessage('Проверка версии…');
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
    if (regionId === 'arizonaMobile' || detectedRegion === 'arizonaMobile') {
      downloadBlob(encodeCp1251(readEditorValue()), 'arztools.patched.lua', 'application/octet-stream');
    } else {
      downloadBlob(compiled, 'arztools.luac', 'application/octet-stream');
    }
    setAutoDownload(false);
  }, [autoDownload, compiled, detectedRegion, readEditorValue, regionId]);

  const handleDecompile = useCallback(async () => {
    if (fileBytes && fileHeader?.valid) await runPipeline(fileBytes, fileName);
  }, [fileBytes, fileHeader, fileName, runPipeline]);

  const handleApplyPatches = useCallback(async () => {
    if (!baseSource) return;
    setAutoDownload(false);
    setError(null);
    setPatchResult(null);
    setCompiled(null);
    setCompiledHeader(null);
    setTimings((previous) => ({ decompile: previous.decompile }));
    setStage('patching');
    setMessage('Применение патчей…');
    const outcome = await applyPatchesAndCompile(baseSource, patchOptions, compileSource, () => {
      setStage('compiling');
      setMessage('Компиляция…');
    });
    setPatchResult(outcome.patched);
    setSourceVersion((value) => value + 1);
    if (!outcome.ok) {
      setSource(baseSource);
      setStage('error');
      setError(outcome.error);
      return;
    }
    setSource(outcome.patched.source);
    setCompiled(outcome.compiled);
    setCompiledHeader(parseBytecodeHeader(outcome.compiled));
    setTimings((previous) => ({ ...previous, compile: outcome.elapsedMs }));
    setStage('done');
    if (outcome.patched.applied.length > 0) {
      setMessage(`Патчи применены, байткод собран: ${formatBytes(outcome.compiled.length)}`);
    } else if (outcome.patched.skipped.length > 0) {
      setMessage('Выбранные патчи уже есть в исходнике');
    } else {
      setMessage('Патчи не выбраны');
    }
  }, [baseSource, compileSource, patchOptions]);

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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && source && !busy) {
        event.preventDefault();
        void handleCompile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, handleCompile, source]);

  const handleSourceEdit = useCallback(() => {
    if (!compiled && stage !== 'done' && stage !== 'patched') return;
    setCompiled(null);
    setCompiledHeader(null);
    setStage('idle');
    setMessage('Исходник изменён. Скомпилируйте заново');
  }, [compiled, stage]);

  const handleReset = useCallback(() => {
    setSource(baseSource);
    setSourceVersion((value) => value + 1);
    setPatchResult(null);
    setCompiled(null);
    setCompiledHeader(null);
    setTimings((previous) => ({ decompile: previous.decompile }));
    setStage('idle');
    setMessage('Исходник сброшен к исходному состоянию');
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

  const handleDownloadSource = useCallback(async () => {
    const text = readEditorValue();
    if (!text) return;
    if (!compiled) {
      setError(null);
      setStage('compiling');
      setMessage('Проверка синтаксиса…');
      try {
        const result = await compileSource(text);
        setCompiled(result.bytecode);
        setCompiledHeader(parseBytecodeHeader(result.bytecode));
        setTimings((previous) => ({ ...previous, compile: result.elapsedMs }));
        setStage('done');
        setMessage(`Байткод собран: ${formatBytes(result.bytecode.length)}`);
      } catch (caught) {
        const reason = caught instanceof Error ? caught.message : String(caught);
        setCompiled(null);
        setCompiledHeader(null);
        setStage('error');
        setError(`Исходник не компилируется: ${reason}`);
        return;
      }
    }
    downloadBlob(encodeCp1251(text), 'arztools.patched.lua', 'application/octet-stream');
  }, [compiled, compileSource, readEditorValue]);

  const handleDownloadBytecode = useCallback(() => {
    const effectiveRegion = detectedRegion !== 'unknown' ? detectedRegion : regionId;
    if (!compiled || effectiveRegion === 'arizonaMobile') return;
    if (compiledHeader?.bitop || compiledHeader?.fr2) return;
    downloadBlob(compiled, 'arztools.luac', 'application/octet-stream');
  }, [compiled, compiledHeader, detectedRegion, regionId]);

  return (
    <div className="app">
      <Header themePreference={themePreference} onThemeChange={setThemePreference} />
      <main className="layout">
        <aside className="sidebar" aria-label="Панель управления патчером">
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
            sourceEncoding={sourceEncoding}
            detectedRegion={detectedRegion}
            onFile={handleFile}
            disabled={busy}
          />
          <OptionsPanel
            options={decompileOptions}
            onChange={setDecompileOptions}
            onDecompile={handleDecompile}
            hasBytecode={hasBytecode}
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
            detectedRegion={detectedRegion}
          />
        </aside>
        <section className="workspace" aria-label="Рабочая область редактора">
          <StatusBar stage={stage} message={message} error={error} timings={timings} />
          <SourceView
            source={source}
            version={sourceVersion}
            loadId={loadId}
            editorRef={editorRef}
            onCopy={handleCopy}
            onEdit={handleSourceEdit}
            disabled={busy}
            theme={resolvedTheme}
          />
        </section>
      </main>
      <Footer />
    </div>
  );
}
