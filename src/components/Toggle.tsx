import { useEffect, useId, useState } from 'react';
import { IconInfo } from './Icons';

interface ToggleProps {
  label: string;
  hint?: string;
  info?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Toggle({ label, hint, info, checked, onChange, disabled }: ToggleProps) {
  const [open, setOpen] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <div className="toggle-block">
      <div className="toggle-row">
        <button
          type="button"
          className={`toggle${checked ? ' toggle--on' : ''}`}
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange(!checked)}
        >
          <span className="toggle__track" aria-hidden="true">
            <span className="toggle__knob" />
          </span>
          <span className="toggle__text">
            <span className="toggle__label">{label}</span>
            {hint && <span className="toggle__hint">{hint}</span>}
          </span>
        </button>
        {info && (
          <button
            type="button"
            className="info-tip__button"
            aria-label={`Подробнее: ${label}`}
            aria-expanded={open}
            aria-controls={id}
            title={`Подробнее: ${label}`}
            onClick={() => setOpen((value) => !value)}
          >
            <IconInfo />
          </button>
        )}
      </div>
      {info && open && (
        <div id={id} className="toggle__note" role="note">
          {info}
        </div>
      )}
    </div>
  );
}
