import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconInfo, IconX } from './Icons';

interface ToggleProps {
  label: string;
  hint?: string;
  info?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

const POPUP_WIDTH = 320;
const VIEWPORT_MARGIN = 12;
const ANCHOR_GAP = 10;
const MOBILE_BREAKPOINT = 640;

interface PopupCoords {
  top: number;
  left: number;
}

function computePosition(anchor: DOMRect, popupHeight: number): PopupCoords {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = anchor.right + ANCHOR_GAP;
  if (left + POPUP_WIDTH + VIEWPORT_MARGIN > vw) {
    left = Math.max(VIEWPORT_MARGIN, anchor.left - POPUP_WIDTH - ANCHOR_GAP);
  }
  let top = anchor.top - 8;
  if (top + popupHeight + VIEWPORT_MARGIN > vh) {
    top = Math.max(VIEWPORT_MARGIN, vh - popupHeight - VIEWPORT_MARGIN);
  }
  return { top, left };
}

export function Toggle({ label, hint, info, checked, onChange, disabled }: ToggleProps) {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [coords, setCoords] = useState<PopupCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const dialogId = useId();
  const titleId = useId();

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setCoords(null);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  const toggleOpen = () => {
    setOpen((value) => {
      if (value) {
        setCoords(null);
        return false;
      }
      setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT);
      return true;
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    const mobile = window.innerWidth <= MOBILE_BREAKPOINT;
    setIsMobile(mobile);
    if (mobile) return;
    const trigger = triggerRef.current;
    const popup = popupRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const height = popup?.offsetHeight ?? 140;
    setCoords(computePosition(rect, height));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close(true);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (popupRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close(false);
    };
    const onViewportChange = () => {
      if (window.innerWidth <= MOBILE_BREAKPOINT) {
        setIsMobile(true);
      } else {
        close(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [close, open]);

  const popup =
    info && open
      ? createPortal(
          <div className={isMobile ? 'info-popup-backdrop' : undefined}>
            <div
              ref={popupRef}
              id={dialogId}
              className={`info-popup${isMobile ? ' info-popup--modal' : ''}`}
              role="dialog"
              aria-modal={isMobile ? 'true' : undefined}
              aria-labelledby={titleId}
              style={isMobile ? undefined : coords ? { top: coords.top, left: coords.left } : { visibility: 'hidden' }}
            >
              <div className="info-popup__head">
                <span id={titleId} className="info-popup__title">
                  {label}
                </span>
                <button
                  type="button"
                  className="info-popup__close"
                  aria-label="Закрыть подсказку"
                  onClick={() => close(true)}
                >
                  <IconX />
                </button>
              </div>
              <p className="info-popup__body">{info}</p>
            </div>
          </div>,
          document.body,
        )
      : null;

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
            ref={triggerRef}
            type="button"
            className={`info-tip__button${open ? ' info-tip__button--active' : ''}`}
            aria-label={`Подробнее: ${label}`}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={open ? dialogId : undefined}
            title={`Подробнее: ${label}`}
            onClick={toggleOpen}
          >
            <IconInfo />
          </button>
        )}
      </div>
      {popup}
    </div>
  );
}
