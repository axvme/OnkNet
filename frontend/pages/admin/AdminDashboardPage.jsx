import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, rupiah, waktu } from '../lib/api.js';
import ReviewList from '../components/ReviewList.jsx';
import '../admin.css';

const STATUS_LABEL = {
  PAID: 'PAID',
  PENDING: 'PENDING',
  EXPIRED: 'EXPIRED',
  NEEDS_MANUAL_REVIEW: 'REVIEW',
};

const STATUS_BADGE = {
  PAID: 'adm-badge adm-badge--paid',
  PENDING: 'adm-badge adm-badge--pending',
  EXPIRED: 'adm-badge adm-badge--expired',
  NEEDS_MANUAL_REVIEW: 'adm-badge adm-badge--review',
};

function countByGateway(rows) {
  const map = {};
  for (const r of rows || []) {
    const gw = r.payment_gateway || '-';
    map[gw] = (map[gw] || 0) + Number(r.total || 0);
  }
  return Object.entries(map)
    .map(([gw, n]) => `${gw} ${n}`)
    .join(', ');
}

function stockSegments(pkg) {
  const ready = Number(pkg.READY || 0);
  const reserved = Number(pkg.RESERVED || 0);
  const sold = Number(pkg.SOLD || 0);
  const total = ready + reserved + sold || 1;
  return {
    ready,
    reserved,
    sold,
    readyPct: Math.round((ready / total) * 100),
    reservedPct: Math.round((reserved / total) * 100),
    soldPct: Math.round((sold / total) * 100),
  };
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try {
      setError('');
      const res = await api('/dashboard');
      setData(res);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function logout() {
    await api('/logout', { method: 'POST' });
    location.href = '/admin/login';
  }

  const statuses = ['PAID', 'PENDING', 'EXPIRED', 'NEEDS_MANUAL_REVIEW'];
  const summaryRows = data?.summary || [];
  const reviewOrders = data?.review || [];
  const stocks = data?.stocks || [];
  const recent = data?.recent || [];

  return (
    <div className="adm-dash-page">
      <div className="adm-dash-shell">
        <header className="adm-dash-header">
          <div className="adm-dash-brand">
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
              <span className="adm-dash-subtitle">Ringkasan</span>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            aria-label="Keluar dari Admin"
            className="adm-dash-logout"
          >
            <span className="material-symbols-outlined" aria-hidden="true">logout</span>
          </button>
        </header>

        <main className="adm-dash-main">
          {error && (
            <div role="alert" className="adm-alert adm-alert--error">
              <span className="material-symbols-outlined adm-alert-icon" aria-hidden="true">error</span>
              <p className="adm-alert-desc">{error}</p>
            </div>
          )}

          {(data?.sandboxBanner || reviewOrders.length > 0) && (
            <section className="adm-dash-section-sm" aria-label="Peringatan Sistem">
              {data?.sandboxBanner && (
                <div role="alert" className="adm-alert adm-alert--warning">
                  <span className="material-symbols-outlined adm-alert-icon" aria-hidden="true">warning</span>
                  <div className="adm-alert-body">
                    <span className="adm-alert-title">MODE SANDBOX AKTIF</span>
                    <p className="adm-alert-desc">Transaksi tidak menggunakan uang asli.</p>
                  </div>
                </div>
              )}

              {reviewOrders.length > 0 && (
                <>
                  <div role="alert" className="adm-alert adm-alert--error">
                    <span className="material-symbols-outlined adm-alert-icon" aria-hidden="true">error</span>
                    <div className="adm-alert-body">
                      <span className="adm-alert-title adm-alert-title--gap">
                        <span className="adm-tabular">{reviewOrders.length}</span>
                        <span>Perlu Tinjauan Manual</span>
                      </span>
                      <p className="adm-alert-desc">Pembayaran masuk setelah order kedaluwarsa.</p>
                    </div>
                  </div>

                  <ReviewList orders={reviewOrders} onDone={load} />
                </>
              )}
            </section>
          )}

          <section className="adm-dash-section-sm" aria-label="Ringkasan Transaksi">
            <h2 className="adm-dash-h2">Ringkasan Transaksi</h2>

            <div className="adm-dash-grid">
              {statuses.map((st) => {
                const rows = summaryRows.filter((r) => r.status === st);
                const total = rows.reduce((sum, r) => sum + Number(r.total || 0), 0);
                const isReview = st === 'NEEDS_MANUAL_REVIEW';
                return (
                  <article className="adm-stat-card" key={st}>
                    <span className={STATUS_BADGE[st]}>{STATUS_LABEL[st]}</span>
                    <div className="adm-stat-body">
                      <span className={`adm-stat-num adm-tabular${isReview ? ' adm-stat-num--error' : ''}`}>
                        {total}
                      </span>
                      <span className="adm-stat-sub adm-tabular">
                        {countByGateway(rows) || '-'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="adm-card" aria-label="Sisa Stok Voucher">
            <h2 className="adm-dash-h2">Stok per paket</h2>

            <div className="adm-divide">
              {stocks.map((pkg) => {
                const seg = stockSegments(pkg);
                return (
                  <div className="adm-stock-item" key={pkg.paket_name}>
                    <div className="adm-stock-head">
                      <span className="adm-stock-name">{pkg.paket_name}</span>
                      <span className="adm-stock-meta adm-tabular">
                        READY {seg.ready} / RESERVED {seg.reserved} / SOLD {seg.sold}
                      </span>
                    </div>
                    <div className="adm-progress">
                      {seg.readyPct > 0 && (
                        <div className="adm-progress-bar adm-progress--ready" style={{ width: `${seg.readyPct}%` }} />
                      )}
                      {seg.reservedPct > 0 && (
                        <div className="adm-progress-bar adm-progress--reserved" style={{ width: `${seg.reservedPct}%` }} />
                      )}
                      {seg.soldPct > 0 && (
                        <div className="adm-progress-bar adm-progress--sold" style={{ width: `${seg.soldPct}%` }} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="transaksi" className="adm-card" aria-label="50 transaksi terakhir">
            <h2 className="adm-dash-h2">50 transaksi terakhir</h2>

            <div className="adm-divide">
              {recent.map((tx) => (
                <div className="adm-tx-row" key={tx.reference_id}>
                  <div className="adm-tx-left">
                    <span className="adm-mono">{tx.reference_id}</span>
                    <span className="adm-tx-date">{waktu(tx.created_at)}</span>
                    <span className="adm-tx-pkg">
                      {tx.paket_name} • {rupiah(tx.total_amount)}
                    </span>
                  </div>
                  <div className="adm-tx-right">
                    <span className={STATUS_BADGE[tx.status] || 'adm-badge adm-badge--expired'}>
                      {STATUS_LABEL[tx.status] || tx.status}
                    </span>
                    <span className="adm-tx-gw">{tx.payment_gateway}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      <nav aria-label="Navigasi Admin" className="adm-bottom-nav">
        <div className="adm-bottom-nav-inner">
          <Link to="/admin" aria-current="page" className="adm-nav-item adm-nav-item--active">
            <span className="material-symbols-outlined adm-nav-icon adm-nav-icon--fill" aria-hidden="true">dashboard</span>
            <span className="adm-nav-label">Dashboard</span>
          </Link>
          <Link to="/admin/packages" className="adm-nav-item">
            <span className="material-symbols-outlined adm-nav-icon" aria-hidden="true">inventory_2</span>
            <span className="adm-nav-label">Paket</span>
          </Link>
          <Link to="/admin/vouchers" className="adm-nav-item">
            <span className="material-symbols-outlined adm-nav-icon" aria-hidden="true">confirmation_number</span>
            <span className="adm-nav-label">Stok</span>
          </Link>
          <Link to="/admin/settings" className="adm-nav-item">
            <span className="material-symbols-outlined adm-nav-icon" aria-hidden="true">settings</span>
            <span className="adm-nav-label">Pengaturan</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
