import type { BytecodeHeader } from '../core/decompiler';
import { formatBytes } from '../core/format';
import {
  PATCH_DESCRIPTIONS,
  PATCH_LABELS,
  type PatchId,
  type PatchOptions,
  type PatchResult,
} from '../core/patcher';
import type { RegionId } from '../core/updates';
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
}: PatchPanelProps) {
  const mobileBytecodeUnsupported = regionId === 'arizonaMobile';
  const bytecodeWarning = mobileBytecodeUnsupported
    ? 'Для Arizona Mobile используйте .lua: luajit-wasm собирает FR2=0, а arm64 MonetLoader ждёт FR2=1.'
    : compiledHeader?.bitop
      ? 'Байткод содержит BITOP — LuaJIT 2.1.0-beta3 может его не загрузить.'
      : compiledHeader?.fr2
        ? 'Байткод содержит FR2 — LuaJIT 2.1.0-beta3 может его не загрузить.'
        : null;
  return (
    <section className="panel">
      <div className="panel__head">
        <h2>ПАТЧИ</h2>
        <span className="panel__hint">{version ? `arztools ${version}` : 'arztools'}</span>
      </div>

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

      <div className="button-row">
        <button type="button" className="btn" onClick={onApply} disabled={!hasSource || busy}>
          Применить патчи
        </button>
        <button type="button" className="btn" onClick={onReset} disabled={!hasSource || busy}>
          Сбросить
        </button>
      </div>

      {patchResult && (
        <div className="patch-result">
          {patchResult.applied.length > 0 && (
            <div className="patch-result__line">
              <span className="ok">применено:</span> {patchResult.applied.map((id) => PATCH_LABELS[id]).join(', ')}
            </div>
          )}
          {patchResult.skipped.length > 0 && (
            <div className="patch-result__line">
              <span className="muted">уже есть:</span> {patchResult.skipped.map((id) => PATCH_LABELS[id]).join(', ')}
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
        <h2>СБОРКА</h2>
        <span className="panel__hint">LuaJIT 2.1</span>
      </div>
      <button
        type="button"
        className={`btn${compiled ? '' : ' btn--primary'}`}
        onClick={onCompile}
        disabled={!hasSource || busy}
      >
        Скомпилировать
      </button>

      {compiled && compiledHeader && (
        <div className="build-info">
          <div className="kv__row">
            <span>Байткод</span>
            <strong>{formatBytes(compiled.length)}</strong>
          </div>
          <div className="kv__row">
            <span>Заголовок</span>
            <strong>
              v{compiledHeader.version} · flags 0x{compiledHeader.flags.toString(16).padStart(2, '0')} ·{' '}
              {compiledHeader.stripped ? 'stripped' : 'debug'}
            </strong>
          </div>
        </div>
      )}

      {bytecodeWarning && <div className="patch-note">{bytecodeWarning}</div>}

      <div className="button-row">
        <button type="button" className="btn" onClick={onDownloadSource} disabled={!hasSource || busy}>
          Скачать .lua
        </button>
        <button
          type="button"
          className={`btn${compiled && !bytecodeWarning ? ' btn--primary' : ''}`}
          onClick={onDownloadBytecode}
          disabled={!compiled || busy || Boolean(bytecodeWarning)}
        >
          Скачать .luac
        </button>
      </div>
    </section>
  );
}
