import type { BytecodeHeader } from '../core/decompiler';
import { formatBytes } from '../core/format';
import {
  PATCH_DESCRIPTIONS,
  PATCH_LABELS,
  type PatchId,
  type PatchOptions,
  type PatchResult,
  type SourceRegion,
} from '../core/patcher';
import { REGIONS, type RegionId } from '../core/updates';
import { IconAlert, IconDownload } from './Icons';
import { Toggle } from './Toggle';

const PATCH_ORDER: PatchId[] = ['rakhmetMode', 'casamode', 'updateRedirect', 'debugMode', 'developerMode'];

interface PatchPanelProps {
  options: PatchOptions;
  onChange: (options: PatchOptions) => void;
  onApply: () => void;
  onCompile: () => void;
  onReset: () => void;
  onDownloadSource: () => void;
  onDownloadBytecode: () => void;
  patchResult: PatchResult | null;
  compiled: Uint8Array | null;
  compiledHeader: BytecodeHeader | null;
  hasSource: boolean;
  busy: boolean;
  version?: string;
  regionId: RegionId;
  detectedRegion: SourceRegion;
}

export function PatchPanel({
  options,
  onChange,
  onApply,
  onCompile,
  onReset,
  onDownloadSource,
  onDownloadBytecode,
  patchResult,
  compiled,
  compiledHeader,
  hasSource,
  busy,
  version,
  regionId,
  detectedRegion,
}: PatchPanelProps) {
  const effectiveRegion = detectedRegion !== 'unknown' ? detectedRegion : regionId;
  const regionMismatch = detectedRegion !== 'unknown' && detectedRegion !== regionId;
  const mobileBytecodeUnsupported = effectiveRegion === 'arizonaMobile';
  const bytecodeWarning = mobileBytecodeUnsupported
    ? 'Для Arizona Mobile скачивайте .lua: luajit-wasm собирает FR2=0, а arm64 MonetLoader ожидает FR2=1.'
    : compiledHeader?.bitop
      ? 'Байткод содержит флаг BITOP — LuaJIT 2.1.0-beta3 может не загрузить файл.'
      : compiledHeader?.fr2
        ? 'Байткод содержит флаг FR2 — LuaJIT 2.1.0-beta3 может не загрузить файл.'
        : null;

  return (
    <section className="panel" aria-labelledby="panel-patch-title">
      <div className="panel__head">
        <span className="step-num" aria-hidden="true">03</span>
        <h2 id="panel-patch-title">Патчи</h2>
        <span className="panel__hint mono tabular">{version ? `arztools ${version}` : 'arztools'}</span>
      </div>

      {regionMismatch && (
        <div className="patch-note patch-note--warn" role="status">
          <IconAlert className="patch-note__icon" />
          <span>
            В файле обнаружен <strong>{REGIONS[detectedRegion].label}</strong>, а выбрана вкладка{' '}
            <strong>{REGIONS[regionId].label}</strong>.
          </span>
        </div>
      )}

      <div className="toggle-list">
        {PATCH_ORDER.map((id) => (
          <Toggle
            key={id}
            label={PATCH_LABELS[id]}
            info={PATCH_DESCRIPTIONS[id]}
            checked={options[id]}
            onChange={(checked) => onChange({ ...options, [id]: checked })}
            disabled={busy}
          />
        ))}
      </div>

      <div className="button-row">
        <button type="button" className="btn" onClick={onApply} disabled={!hasSource || busy}>
          Применить патчи
        </button>
        <button type="button" className="btn btn--ghost" onClick={onReset} disabled={!hasSource || busy}>
          Сбросить
        </button>
      </div>

      {patchResult && (
        <div className="patch-result" role="status">
          {patchResult.applied.length > 0 && (
            <div className="patch-result__line">
              <span className="ok">Применено:</span> {patchResult.applied.map((id) => PATCH_LABELS[id]).join(', ')}
            </div>
          )}
          {patchResult.skipped.length > 0 && (
            <div className="patch-result__line">
              <span className="muted">Уже есть:</span> {patchResult.skipped.map((id) => PATCH_LABELS[id]).join(', ')}
            </div>
          )}
          {patchResult.warnings.map((warning, index) => (
            <div key={index} className="patch-result__line fail">
              {warning}
            </div>
          ))}
        </div>
      )}

      <div className="panel__divider" />

      <div className="panel__head panel__head--sub">
        <span className="step-num" aria-hidden="true">04</span>
        <h2>Сборка</h2>
        <span className="panel__hint mono">LuaJIT 2.1</span>
      </div>

      <button
        type="button"
        className={`btn${hasSource && !compiled ? ' btn--primary' : ''}`}
        onClick={onCompile}
        disabled={!hasSource || busy}
      >
        <span>Скомпилировать</span>
        <kbd className="keycap">Ctrl+Enter</kbd>
      </button>

      {compiled && compiledHeader && (
        <div className="kv">
          <div className="kv__row">
            <span>Размер байткода</span>
            <strong className="mono tabular">{formatBytes(compiled.length)}</strong>
          </div>
          <div className="kv__row">
            <span>Заголовок</span>
            <strong className="mono tabular">
              v{compiledHeader.version} · 0x{compiledHeader.flags.toString(16).padStart(2, '0')} ·{' '}
              {compiledHeader.stripped ? 'без debug' : 'debug'}
            </strong>
          </div>
        </div>
      )}

      {bytecodeWarning && (
        <div className="patch-note patch-note--warn">
          <IconAlert className="patch-note__icon" />
          <span>{bytecodeWarning}</span>
        </div>
      )}

      <div className="button-row">
        <button
          type="button"
          className={`btn${hasSource && mobileBytecodeUnsupported ? ' btn--primary' : ''}`}
          onClick={onDownloadSource}
          disabled={!hasSource || busy}
        >
          <IconDownload />
          <span>Скачать .lua</span>
        </button>
        <button
          type="button"
          className={`btn${compiled && !bytecodeWarning ? ' btn--primary' : ''}`}
          onClick={onDownloadBytecode}
          disabled={!compiled || busy || Boolean(bytecodeWarning)}
        >
          <IconDownload />
          <span>Скачать .luac</span>
        </button>
      </div>
    </section>
  );
}
