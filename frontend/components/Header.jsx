import { useEffect, useState } from 'react';

export default function Header() {
  const [online, setOnline] = useState(navigator.onLine);
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('onknet_theme') === 'dark'; } catch { return false; }
  });

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    addEventListener('online', update);
    addEventListener('offline', update);
    return () => {
      removeEventListener('online', update);
      removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    try { localStorage.setItem('onknet_theme', dark ? 'dark' : 'light'); } catch {}
  }, [dark]);

  return (
    <header className="site">
      <div className="site-bubbles" aria-hidden="true">
        <span className="b1" />
        <span className="b2" />
        <span className="b3" />
        <span className="b4" />
        <span className="b5" />
      </div>

      <div className="site-top">
        <a href="/" className="brand-pill" aria-label="ONKNET Bersama Alfanet">
          <svg viewBox="0 0 24 24" className="brand-wifi" fill="none" aria-hidden="true">
            <path d="M2.5 9.5C7.8 4.8 16.2 4.8 21.5 9.5" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M5.8 13C9.2 9.8 14.8 9.8 18.2 13" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M9.2 16.5C10.8 15 13.2 15 14.8 16.5" stroke="#111827" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="12" cy="19.5" r="1.6" fill="#111827" />
          </svg>
          <span className="brand-text">
            <strong><span className="on">ON</span><span className="knet">KNET</span></strong>
            <small>BERSAMA ALFANET</small>
          </span>
        </a>

        <div className="site-controls">
          <button
            type="button"
            className="theme-btn"
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
            title={dark ? 'Tema Terang' : 'Tema Gelap'}
          >
            {dark ? (
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>

          <span className={online ? 'status on' : 'status'} role="status">
            {online ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>

      <p className="site-tagline">Cepat • Stabil • Lancar</p>

      <svg viewBox="0 0 440 20" preserveAspectRatio="none" className="site-wave" aria-hidden="true">
        <path d="M0,6 Q110,18 220,10 T440,6 L440,20 L0,20 Z" />
      </svg>
    </header>
  );
}
