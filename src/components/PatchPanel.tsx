import type { BytecodeHeader } from '../core/decompiler';
import { formatBytes } from '../core/format';
import {
  PATCH_DESCRIPTIONS,
  PATCH_LABELS,
  PATCH_ORDER,
  type PatchId,
  type PatchOptions,
  type PatchResult,
  type SourceRegion,
} from '../core/patcher';
import { REGIONS, type RegionId } from '../core/updates';
import { IconAlert, IconChevronDown, IconDownload } from './Icons';
import { Toggle } from './Toggle';

const PRIMARY_PATCH_COUNT = 5;
const PRIMARY_PATCHES = PATCH_ORDER.slice(0, PRIMARY_PATCH_COUNT);
const EXTRA_PATCHES = PATCH_ORDER.slice(PRIMARY_PATCH_COUNT);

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
  const updateConflict = options.disableUpdateCheck && options.updateRedirect;
  const enabledExtrasCount = EXTRA_PATCHES.filter((id) => options[id]).length;

  const bytecodeWarning = mobileBytecodeUnsupported
    ? 'Для Arizona Mobile скачивайте .lua: luajit-wasm собирает FR2=0, а arm64 MonetLoader ожидает FR2=1.'
    : compiledHeader?.bitop
      ? 'Байткод содержит флаг BITOP. LuaJIT 2.1.0-beta3 может не загрузить файл.'
      : compiledHeader?.fr2
        ? 'Байткод содержит флаг FR2. LuaJIT 2.1.0-beta3 может не загрузить файл.'
        : null;

  const handleToggle = (id: PatchId, checked: boolean) => {
    const next = { ...options, [id]: checked };
    if (checked && id === 'apiMirrorTech') next.apiMirrorRu = false;
    if (checked && id === 'apiMirrorRu') next.apiMirrorTech = false;
    onChange(next);
  };

  const getHint = (id: PatchId): string | undefined => {
    if (id === 'ignoreDisabledCommands' && effectiveRegion !== 'arizonaPc') {
      return 'Только для Arizona PC';
    }
    if (id === 'betaChannel') {
      return 'Может ломать якоря патчей';
    }
    return undefined;
  };

  const notApplicableSkipped = patchResult
    ? patchResult.skipped.filter((id) => id === 'ignoreDisabledCommands' && effectiveRegion !== 'arizonaPc')
    : [];
  const alreadyPresentSkipped = patchResult
    ? patchResult.skipped.filter((id) => !(id === 'ignoreDisabledCommands' && effectiveRegion !== 'arizonaPc'))
    : [];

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
        {PRIMARY_PATCHES.map((id) => (
          <Toggle
            key={id}
            label={PATCH_LABELS[id]}
            hint={getHint(id)}
            info={PATCH_DESCRIPTIONS[id]}
            checked={options[id]}
            onChange={(checked) => handleToggle(id, checked)}
            disabled={busy}
          />
        ))}
      </div>

      <details className="disclosure" open={enabledExtrasCount > 0 ? true : undefined}>
        <summary className="disclosure__summary">
          <span>
            Дополнительные патчи
            <span className="disclosure__count mono tabular">
              {enabledExtrasCount > 0 ? ` · ${enabledExtrasCount} из ${EXTRA_PATCHES.length}` : ` · ${EXTRA_PATCHES.length}`}
            </span>
          </span>
          <IconChevronDown className="disclosure__chevron" />
        </summary>
        <div className="disclosure__body toggle-list">
          {EXTRA_PATCHES.map((id) => (
            <Toggle
              key={id}
              label={PATCH_LABELS[id]}
              hint={getHint(id)}
              info={PATCH_DESCRIPTIONS[id]}
              checked={options[id]}
              onChange={(checked) => handleToggle(id, checked)}
              disabled={busy}
            />
          ))}
        </div>
      </details>

      {updateConflict && (
        <div className="patch-note patch-note--warn" role="status">
          <IconAlert className="patch-note__icon" />
          <span>
            Включён Disable Update Check: окно обновления не появится, поэтому Update Redirect не сработает.
          </span>
        </div>
      )}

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
          {alreadyPresentSkipped.length > 0 && (
            <div className="patch-result__line">
              <span className="muted">Уже есть:</span> {alreadyPresentSkipped.map((id) => PATCH_LABELS[id]).join(', ')}
            </div>
          )}
          {notApplicableSkipped.length > 0 && (
            <div className="patch-result__line">
              <span className="muted">Не требуется:</span> {notApplicableSkipped.map((id) => PATCH_LABELS[id]).join(', ')}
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
