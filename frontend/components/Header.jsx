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
    <header className="site-stitch">
      <div className="site-bubbles" aria-hidden="true">
        <span className="b1" />
        <span className="b2" />
        <span className="b3" />
        <span className="b4" />
        <span className="b5" />
      </div>

      <div className="site-top">
        <a href="/" className="brand-pill" aria-label="ONKNET BERSAMA ALFANET">
          <svg viewBox="0 0 24 24" className="brand-wifi" fill="none" aria-hidden="true">
            <path d="M2.5 9.5C7.8 4.8 16.2 4.8 21.5 9.5" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M5.8 13C9.2 9.8 14.8 9.8 18.2 13" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M9.2 16.5C10.8 15 13.2 15 14.8 16.5" stroke="#111827" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="12" cy="19.5" r="1.6" fill="#111827" />
          </svg>
          <div className="brand-text">
            <span className="brand-title">
              <span className="on">ON</span><span className="knet">KNET</span>
            </span>
            <span className="brand-sub">BERSAMA ALFANET</span>
          </div>
        </a>

        <div className="site-controls">
          <button
            type="button"
            aria-label="Ganti tema gelap atau terang"
            className="theme-btn"
            onClick={() => setDark((d) => !d)}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }} aria-hidden="true">
              {dark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          <span role="status" aria-label={online ? 'Layanan Online' : 'Layanan Offline'} className={online ? 'status on' : 'status'}>
            <span className="status-dot" aria-hidden="true" />
            <span>{online ? 'Online' : 'Offline'}</span>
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
