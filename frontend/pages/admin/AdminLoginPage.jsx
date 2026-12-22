import '../../admin.css';
import { useState } from 'react';
import { api } from '../../lib/api.js';

export default function AdminLoginPage() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/login', {
        method: 'POST',
        body: Object.fromEntries(new FormData(e.target)),
      });
      location.assign('/admin');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="admin-login-page">
      {/* Soft Ambient Corner Bubbles */}
      <div className="admin-login-bg" aria-hidden="true">
        <div className="admin-bubble-tl" />
        <div className="admin-bubble-br" />
      </div>

      <main className="admin-login-main">
        {/* Brand Identity */}
        <div className="admin-login-brand">
          <div className="admin-login-logo">
            <svg viewBox="0 0 24 24" className="admin-login-svg" fill="none" aria-hidden="true">
              <path d="M2.5 9.5C7.8 4.8 16.2 4.8 21.5 9.5" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M5.8 13C9.2 9.8 14.8 9.8 18.2 13" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M9.2 16.5C10.8 15 13.2 15 14.8 16.5" stroke="#111827" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="12" cy="19.5" r="1.6" fill="#111827" />
            </svg>
            <div className="admin-login-wordmark">
              <h1>
                <span className="text-red">ON</span>
                <span className="text-dark">KNET</span>
              </h1>
              <span className="admin-login-tagline">BERSAMA ALFANET</span>
            </div>
          </div>
          <p className="admin-login-role">Panel Admin</p>
        </div>

        {/* Login Card */}
        <section className="admin-login-card" aria-label="Form Login Admin">
          <div className="admin-login-head">
            <h2>Masuk ke Panel Admin</h2>
            <p>Kelola paket, stok voucher, dan pengaturan gateway.</p>
          </div>

          {error && (
            <p className="alert red" role="alert">
              {error}
            </p>
          )}

          <form onSubmit={submit} className="admin-login-form">
            <div className="admin-field">
              <label htmlFor="admin-username">Username atau Email</label>
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                placeholder="Masukkan username atau email"
                required
              />
            </div>

            <div className="admin-field">
              <label htmlFor="admin-password">Password / PIN</label>
              <div className="admin-pw-wrap">
                <input
                  id="admin-password"
                  name="password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan password atau PIN"
                  required
                />
                <button
                  type="button"
                  id="toggle-pw"
                  aria-label="Tampilkan atau sembunyikan password"
                  className="admin-pw-toggle"
                  onClick={() => setShowPw((v) => !v)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {showPw ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="admin-submit-wrap">
              <button type="submit" className="admin-login-btn" disabled={busy}>
                <span className="material-symbols-outlined" aria-hidden="true">
                  lock_open
                </span>
                <span>{busy ? 'Memeriksa…' : 'Masuk Admin'}</span>
              </button>
            </div>
          </form>

          <div className="admin-login-note">
            <span className="material-symbols-outlined" aria-hidden="true">
              verified_user
            </span>
            <p>
              Sesi dilindungi cookie HttpOnly. Pembatasan login maksimal 5 kali gagal per 15 menit.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
