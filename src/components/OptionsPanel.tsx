import type { DecompileOptions } from '../core/decompiler';
import { Toggle } from './Toggle';

interface OptionsPanelProps {
  options: DecompileOptions;
  onChange: (options: DecompileOptions) => void;
  onDecompile: () => void;
  hasFile: boolean;
  busy: boolean;
}

export function OptionsPanel({ options, onChange, onDecompile, hasFile, busy }: OptionsPanelProps) {
  return (
    <section className="panel">
      <div className="panel__head">
        <h2>ДЕКОМПИЛЯТОР</h2>
        <span className="panel__hint">luajit-decompiler</span>
      </div>
      <Toggle
        label="Игнорировать debug info"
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
        hint="нужно для CP1251-строк"
        checked={options.unrestrictedAscii}
        onChange={(unrestrictedAscii) => onChange({ ...options, unrestrictedAscii })}
        disabled={busy}
      />
      <button type="button" className="btn" onClick={onDecompile} disabled={!hasFile || busy}>
        Декомпилировать
      </button>
    </section>
  );
}
