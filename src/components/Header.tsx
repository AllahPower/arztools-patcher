import type { ThemePreference } from '../hooks/useTheme';
import { IconLock, IconMonitor, IconMoon, IconSun } from './Icons';

interface HeaderProps {
  themePreference: ThemePreference;
  onThemeChange: (next: ThemePreference) => void;
}

const THEME_OPTIONS: Array<{ id: ThemePreference; label: string; Icon: typeof IconMonitor }> = [
  { id: 'system', label: 'Системная тема', Icon: IconMonitor },
  { id: 'light', label: 'Светлая тема', Icon: IconSun },
  { id: 'dark', label: 'Тёмная тема', Icon: IconMoon },
];

export function Header({ themePreference, onThemeChange }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header__brand">
        <svg className="site-header__mark" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect width="28" height="28" rx="6" className="site-header__mark-bg" />
          <path d="M11 8H8v12h3M17 8h3v12h-3" className="site-header__mark-bracket" strokeWidth="2" strokeLinecap="square" />
          <rect x="12.25" y="12.25" width="3.5" height="3.5" rx="0.8" className="site-header__mark-core" />
        </svg>
        <div className="site-header__titles">
          <h1 className="site-header__title">arztools-patcher</h1>
          <span className="site-header__subtitle">LuaJIT 2.1 · MoonLoader · MonetLoader</span>
        </div>
      </div>

      <div className="site-header__actions">
        <span className="site-header__privacy">
          <IconLock />
          <span>Локально в браузере</span>
        </span>
        <div className="theme-switch" role="group" aria-label="Тема оформления">
          {THEME_OPTIONS.map(({ id, label, Icon }) => {
            const active = themePreference === id;
            return (
              <button
                key={id}
                type="button"
                className={`theme-switch__btn${active ? ' theme-switch__btn--active' : ''}`}
                aria-label={label}
                aria-pressed={active}
                title={label}
                onClick={() => onThemeChange(id)}
              >
                <Icon />
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
