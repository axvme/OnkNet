import { useEffect, useMemo, useState } from 'react';
import Header from '../../components/Header.jsx';
import PackageCard from '../../components/PackageCard.jsx';
import { publicApi, rupiah } from '../../lib/publicApi.js';

export default function HomePage() {
  const [packs, setPacks] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(null);
  const [query, setQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(true);

  const load = () => publicApi('/packages').then(setPacks, (e) => setError(e.message));

  useEffect(() => {
    load();
    const back = (e) => { if (e.persisted) { setBusy(null); load(); } };
    addEventListener('pageshow', back);
    return () => removeEventListener('pageshow', back);
  }, []);

  async function buy(packageId) {
    setBusy(packageId);
    setError('');
    try {
      location.assign((await publicApi('/orders', { packageId: Number(packageId) })).paymentUrl);
    } catch (e) {
      setError(e.message);
      setBusy(null);
      load();
    }
  }

  function showInfo(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2800);
  }

  const filteredPacks = useMemo(() => {
    if (!packs) return null;
    const q = query.trim().toLowerCase();
    const list = q ? packs.filter((p) => (p.name || '').toLowerCase().includes(q)) : [...packs];
    list.sort((a, b) => {
      const pa = a.is_promo && a.promo_price ? a.promo_price : a.price;
      const pb = b.is_promo && b.promo_price ? b.promo_price : b.price;
      return sortAsc ? pa - pb : pb - pa;
    });
    return list;
  }, [packs, query, sortAsc]);

  const minPrice = useMemo(() => {
    if (!packs || packs.length === 0) return 3000;
    return Math.min(...packs.map((p) => (p.is_promo && p.promo_price ? p.promo_price : p.price)));
  }, [packs]);

  return (
    <div className="app-shell">
      <Header />

      <main className="home-main">
        {/* Greeting Row + Notification & Avatar */}
        <section className="greeting-row">
          <div className="greeting-text">
            <h1>
              <span>Halo, Selamat Datang</span>
              <span className="wave-emoji" aria-hidden="true">👋</span>
            </h1>
            <p className="muted">Mau beli voucher hari ini?</p>
          </div>

          <div className="greeting-actions">
            <button
              type="button"
              aria-label="Notifikasi"
              className="icon-circle"
              onClick={() => showInfo('Belum ada notifikasi baru.')}
            >
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="notif-dot" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="avatar-circle"
              aria-label="Profil Pengguna"
              onClick={() => showInfo('Fitur login & riwayat pesanan segera hadir.')}
            >
              A
            </button>
          </div>
        </section>

        {/* Blue Promo Hero Banner */}
        <section className="hero-banner">
          <div className="hero-glow" aria-hidden="true">
            <span className="g1" />
            <span className="g2" />
            <span className="g3" />
            <span className="g4" />
            <span className="g5" />
          </div>

          <div className="hero-content">
            <span className="hero-badge"><i /> AKTIVASI INSTAN</span>
            <p className="hero-sub">VOUCHER INTERNET ONKNET<br />BERSAMA ALFANET</p>
            <div className="hero-price">
              <span>Mulai</span>
              <strong>{rupiah(minPrice)}</strong>
            </div>
            <p className="hero-desc">Internet Cepat, Semua Paket Siap!</p>
            <a href="#daftar-voucher" className="hero-cta">
              <span>Beli Sekarang</span>
              <span aria-hidden="true">&rsaquo;</span>
            </a>
          </div>

          <div className="hero-emblem" aria-hidden="true">
            <div className="glass-box">
              <div className="glass-wifi">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                  <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                  <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                  <line x1="12" y1="20" x2="12.01" y2="20" />
                </svg>
              </div>
              <span className="glass-label">ONKNET</span>
              <span className="bolt-badge">⚡</span>
            </div>
          </div>
        </section>

        {/* Search & Sort Row */}
        <div className="search-row">
          <div className="search-box">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              placeholder="Cari voucher / operator..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari voucher atau operator"
            />
          </div>
          <button
            type="button"
            aria-label="Urutkan"
            className="sort-btn"
            onClick={() => setSortAsc((s) => !s)}
          >
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 15l5 5 5-5" />
              <path d="M7 9l5-5 5 5" />
            </svg>
          </button>
        </div>

        {notice && <p className="alert blue" role="status">{notice}</p>}
        {error && <p className="alert red" role="alert">{error}</p>}

        {/* Daftar Voucher Section */}
        <section id="daftar-voucher" className="voucher-section" aria-label="Daftar Voucher">
          <div className="section-head">
            <h2>Daftar Voucher</h2>
            <a href="#daftar-voucher" className="see-all">Lihat Semua &rsaquo;</a>
          </div>

          {!packs && !error && <p className="muted">Memuat paket…</p>}
          {filteredPacks?.length === 0 && <p className="muted">Paket tidak ditemukan.</p>}

          <div className="pkg-grid">
            {filteredPacks?.map((p) => (
              <PackageCard
                key={p.id}
                pack={p}
                busy={busy === p.id}
                disabled={busy !== null}
                onBuy={buy}
                onCartClick={() => showInfo('Fitur keranjang multi-voucher segera hadir. Klik Beli untuk membeli langsung.')}
              />
            ))}
          </div>
        </section>

        {/* Bottom Quick Checkout Card Preview */}
        <section className="quick-checkout">
          <div className="quick-left">
            <span className="quick-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                <line x1="12" y1="20" x2="12.01" y2="20" />
              </svg>
            </span>
            <div className="quick-text">
              <strong>Lanjutkan Pembelian</strong>
              <span>Pilih metode bayar QRIS / Transfer</span>
            </div>
          </div>
          <a href="#daftar-voucher" className="quick-btn">Checkout</a>
        </section>
      </main>

      {/* Bottom Navigation Bar */}
      <nav aria-label="Navigasi Utama" className="bottom-nav">
        <div className="bottom-nav-inner">
          <a href="/" aria-current="page" className="nav-item active">
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>Beranda</span>
          </a>
          <a href="#pesanan" className="nav-item" onClick={(e) => { e.preventDefault(); showInfo('Buka link pesanan kamu setelah membayar untuk cek status.'); }}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <path d="M12 12h.01M17 12h.01M7 12h.01" />
            </svg>
            <span>Pesanan</span>
          </a>
          <a href="#bantuan" className="nav-item" onClick={(e) => { e.preventDefault(); showInfo('Gunakan tombol "Hubungi admin lewat WA" di halaman status pesanan.'); }}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
              <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
            </svg>
            <span>Bantuan</span>
          </a>
          <a href="#profil" className="nav-item" onClick={(e) => { e.preventDefault(); showInfo('Fitur akun & login pembeli segera hadir.'); }}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>Profil</span>
          </a>
        </div>
      </nav>
    </div>
  );
}
