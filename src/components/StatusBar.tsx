import { formatMs } from '../core/format';

export type Stage = 'idle' | 'fetching' | 'downloading' | 'decompiling' | 'patching' | 'compiling' | 'patched' | 'done' | 'error';

const STAGE_LABELS: Record<Stage, string> = {
  idle: 'ОЖИДАНИЕ',
  fetching: 'ЗАПРОС',
  downloading: 'ЗАГРУЗКА',
  decompiling: 'ДЕКОМПИЛЯЦИЯ',
  patching: 'ПАТЧИ',
  compiling: 'КОМПИЛЯЦИЯ',
  patched: 'ПАТЧИ',
  done: 'ГОТОВО',
  error: 'ОШИБКА',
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
      <span className="status-bar__badge">{STAGE_LABELS[stage]}</span>
      <span className="status-bar__message">{error ?? message}</span>
      <span className="status-bar__timings timings">
        <span>Декомпиляция: {formatMs(timings.decompile)}</span>
        <span>Компиляция: {formatMs(timings.compile)}</span>
      </span>
      {active && <span className="status-bar__progress" aria-hidden="true" />}
    </div>
  );
}
