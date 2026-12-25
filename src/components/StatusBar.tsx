import { formatMs } from '../core/format';

export type Stage = 'idle' | 'fetching' | 'downloading' | 'decompiling' | 'patching' | 'compiling' | 'patched' | 'done' | 'error';

const STAGE_LABELS: Record<Stage, string> = {
  idle: 'Ожидание',
  fetching: 'Запрос',
  downloading: 'Загрузка',
  decompiling: 'Декомпиляция',
  patching: 'Патчинг',
  compiling: 'Компиляция',
  patched: 'Патчи готовы',
  done: 'Готово',
  error: 'Ошибка',
};

interface StatusBarProps {
  stage: Stage;
  message: string;
  error: string | null;
  timings: { decompile?: number; compile?: number };
}

export function StatusBar({ stage, message, error, timings }: StatusBarProps) {
  const active = stage !== 'idle' && stage !== 'patched' && stage !== 'done' && stage !== 'error';
  return (
    <div className={`status-bar status-bar--${stage}`} role="status" aria-live="polite">
      <span className="status-bar__badge">
        <span className="status-bar__dot" aria-hidden="true" />
        <span>{STAGE_LABELS[stage]}</span>
      </span>
      <span className="status-bar__message">{error ?? message}</span>
      {(timings.decompile !== undefined || timings.compile !== undefined) && (
        <span className="status-bar__timings">
          {timings.decompile !== undefined && <span>Декомпиляция {formatMs(timings.decompile)}</span>}
          {timings.compile !== undefined && <span>Компиляция {formatMs(timings.compile)}</span>}
        </span>
      )}
      {active && <span className="status-bar__progress" aria-hidden="true" />}
    </div>
  );
}
