import { api } from '../lib/api.js';

const NAV = [
  ['/admin', 'Dashboard', 'dashboard'],
  ['/admin/packages', 'Paket', 'inventory_2'],
  ['/admin/stock', 'Stok', 'confirmation_number'],
  ['/admin/settings', 'Pengaturan', 'settings'],
];

export default function AdminLayout({ title, error, children }) {
  const logout = () =>
    api('/logout', { method: 'POST' }).finally(() => location.assign('/admin/login'));

  return (
    <div className="adm-dash-page">
      <div className="adm-dash-shell">
        <header className="adm-dash-header">
          {/* Subtle Translucent Bubble Accents */}
          <div className="adm-dash-header-bubbles" aria-hidden="true">
            <span className="adm-dash-bubble adm-dash-bubble-1" />
            <span className="adm-dash-bubble adm-dash-bubble-2" />
            <span className="adm-dash-bubble adm-dash-bubble-3" />
            <span className="adm-dash-bubble adm-dash-bubble-4" />
            <span className="adm-dash-bubble adm-dash-bubble-5" />
          </div>

          <div className="adm-dash-header-top">
            {/* White Brand Pill */}
            <div className="adm-dash-brand-pill">
              <svg viewBox="0 0 24 24" className="adm-dash-logo" fill="none" aria-hidden="true">
                <path d="M2.5 9.5C7.8 4.8 16.2 4.8 21.5 9.5" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M5.8 13C9.2 9.8 14.8 9.8 18.2 13" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M9.2 16.5C10.8 15 13.2 15 14.8 16.5" stroke="#111827" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="12" cy="19.5" r="1.6" fill="#111827" />
              </svg>
              <div className="adm-dash-brand-text">
                <h1 className="adm-dash-title">
                  <span className="adm-dash-title--red">ON</span>
                  <span>KNET</span>
                </h1>
                <span className="adm-dash-brand-sub">BERSAMA ALFANET</span>
              </div>
            </div>

            {/* Right Controls: Aktif Pill + Logout */}
            <div className="adm-dash-header-actions">
              <span
                role="status"
                aria-label="Gateway Aktif"
                className="adm-dash-status-badge"
              >
                <span className="adm-dash-status-dot" aria-hidden="true" />
                <span>Aktif</span>
              </span>
              <button
                type="button"
                onClick={logout}
                aria-label="Keluar dari Admin"
                className="adm-dash-logout"
              >
                <span className="material-symbols-outlined" aria-hidden="true">logout</span>
              </button>
            </div>
          </div>

          <p className="adm-dash-tagline">Cepat • Stabil • Lancar</p>

          {/* Smooth Bottom Curve / Wave */}
          <svg
            viewBox="0 0 440 20"
            preserveAspectRatio="none"
            className="adm-dash-header-wave"
            aria-hidden="true"
          >
            <path d="M0,6 Q110,18 220,10 T440,6 L440,20 L0,20 Z" fill="#F8FAFC" />
          </svg>
        </header>

        <main className="adm-dash-main">
          {error && (
            <div role="alert" className="adm-alert adm-alert--error">
              <span className="material-symbols-outlined adm-alert-icon" aria-hidden="true">error</span>
              <p className="adm-alert-desc">{error}</p>
            </div>
          )}
          {children}
        </main>
      </div>

      <nav aria-label="Navigasi Admin" className="adm-bottom-nav">
        <div className="adm-bottom-nav-inner">
          {NAV.map(([href, label, icon]) => {
            const active = location.pathname === href;
            return (
              <a
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`adm-nav-item${active ? ' adm-nav-item--active' : ''}`}
              >
                <span
                  className={`material-symbols-outlined adm-nav-icon${active ? ' adm-nav-icon--fill' : ''}`}
                  aria-hidden="true"
                >
                  {icon}
                </span>
                <span className="adm-nav-label">{label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
