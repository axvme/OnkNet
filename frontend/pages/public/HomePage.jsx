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
        {/* Greeting Row */}
        <section className="greeting-row">
          <div className="greeting-text">
            <h1>
              <span>Halo, Selamat Datang</span>
              <span className="material-symbols-outlined wave-icon" aria-hidden="true">waving_hand</span>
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
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }} aria-hidden="true">
                notifications
              </span>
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
                <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>wifi</span>
              </div>
              <span className="glass-label">ONKNET</span>
              <span className="bolt-badge">
                <span className="material-symbols-outlined" style={{ fontSize: '15px', fontVariationSettings: "'FILL' 1" }}>
                  bolt
                </span>
              </span>
            </div>
          </div>
        </section>

        {/* Search & Sort Row */}
        <div className="search-row">
          <div className="search-box">
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }} aria-hidden="true">
              search
            </span>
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
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }} aria-hidden="true">
              swap_vert
            </span>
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

        {/* Quick Checkout Card Preview */}
        <section className="quick-checkout">
          <div className="quick-left">
            <span className="quick-icon" aria-hidden="true">
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>wifi</span>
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
            <span className="material-symbols-outlined nav-icon-fill" aria-hidden="true">home</span>
            <span>Beranda</span>
          </a>
          <a
            href="#pesanan"
            className="nav-item"
            onClick={(e) => { e.preventDefault(); showInfo('Buka link pesanan kamu setelah membayar untuk cek status.'); }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">confirmation_number</span>
            <span>Pesanan</span>
          </a>
          <a
            href="#bantuan"
            className="nav-item"
            onClick={(e) => { e.preventDefault(); showInfo('Gunakan tombol "Hubungi admin lewat WA" di halaman status pesanan.'); }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">support_agent</span>
            <span>Bantuan</span>
          </a>
          <a
            href="#profil"
            className="nav-item"
            onClick={(e) => { e.preventDefault(); showInfo('Fitur akun & login pembeli segera hadir.'); }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">person</span>
            <span>Profil</span>
          </a>
        </div>
      </nav>
    </div>
  );
}
