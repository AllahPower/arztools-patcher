export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__group">
        <span className="site-footer__brand">arztools-patcher</span>
        <span className="site-footer__sep" aria-hidden="true">·</span>
        <span>by AllahPower</span>
        <span className="site-footer__sep" aria-hidden="true">·</span>
        <a
          className="site-footer__link"
          href="https://github.com/AllahPower/arztools-patcher"
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
      </div>
      <div className="site-footer__group site-footer__meta">
        <span>Файлы не покидают устройство</span>
        <span className="site-footer__sep" aria-hidden="true">·</span>
        <span>luajit-decompiler (MIT)</span>
      </div>
    </footer>
  );
}
