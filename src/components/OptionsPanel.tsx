import type { DecompileOptions } from '../core/decompiler';
import { IconChevronDown } from './Icons';
import { Toggle } from './Toggle';

interface OptionsPanelProps {
  options: DecompileOptions;
  onChange: (options: DecompileOptions) => void;
  onDecompile: () => void;
  hasBytecode: boolean;
  busy: boolean;
}

export function OptionsPanel({ options, onChange, onDecompile, hasBytecode, busy }: OptionsPanelProps) {
  return (
    <details className="panel disclosure-panel">
      <summary className="disclosure-panel__summary">
        <span className="disclosure-panel__title">Настройки декомпилятора</span>
        <span className="panel__hint">luajit-decompiler</span>
        <IconChevronDown className="disclosure__chevron" />
      </summary>
      <div className="disclosure-panel__body">
        <Toggle
          label="Игнорировать debug-инфо"
          checked={options.ignoreDebugInfo}
          onChange={(ignoreDebugInfo) => onChange({ ...options, ignoreDebugInfo })}
          disabled={busy}
        />
        <Toggle
          label="Минимизировать различия"
          checked={options.minimizeDiffs}
          onChange={(minimizeDiffs) => onChange({ ...options, minimizeDiffs })}
          disabled={busy}
        />
        <Toggle
          label="Свободный ASCII"
          hint="Нужно для корректных CP1251-строк"
          checked={options.unrestrictedAscii}
          onChange={(unrestrictedAscii) => onChange({ ...options, unrestrictedAscii })}
          disabled={busy}
        />
        <button type="button" className="btn" onClick={onDecompile} disabled={!hasBytecode || busy}>
          Декомпилировать заново
        </button>
      </div>
    </details>
  );
}
