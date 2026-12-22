import ReviewList from '../../components/ReviewList.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { useLoad, rupiah } from '../../lib/api.js';

const STATUS = ['PAID', 'PENDING', 'EXPIRED', 'NEEDS_MANUAL_REVIEW'];
const STOCK = ['READY', 'RESERVED', 'SOLD'];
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
const sum = (rows = []) => rows.reduce((n, r) => n + r.jumlah, 0);

export default function AdminDashboardPage() {
  const dash = useLoad('/dashboard'), packs = useLoad('/packages');
  const d = dash.data;
  const review = d?.review.length || 0;

  return (
    <AdminLayout title="Ringkasan" error={dash.error || packs.error}>
      <div className="adm-dash-main">
        {(d?.sandboxBanner || review > 0) && (
          <section className="adm-dash-section-sm" aria-label="Peringatan Sistem">
            {d?.sandboxBanner && (
              <div role="alert" className="adm-alert adm-alert--warning">
                <span className="material-symbols-outlined adm-alert-icon" aria-hidden="true">warning</span>
                <div className="adm-alert-body">
                  <span className="adm-alert-title">MODE SANDBOX AKTIF</span>
                  <p className="adm-alert-desc">Transaksi tidak menggunakan uang asli.</p>
                </div>
              </div>
            )}

            {review > 0 && (
              <div role="alert" className="adm-alert adm-alert--error">
                <span className="material-symbols-outlined adm-alert-icon" aria-hidden="true">error</span>
                <div className="adm-alert-body">
                  <span className="adm-alert-title adm-alert-title--gap">
                    <span className="adm-tabular">{review}</span>
                    <span>Perlu Tinjauan Manual</span>
                  </span>
                  <p className="adm-alert-desc">Pembayaran masuk setelah order kedaluwarsa.</p>
                </div>
              </div>
            )}

            {d && <ReviewList orders={d.review} onDone={dash.reload} />}
          </section>
        )}

        {d && (
          <>
            <section className="adm-dash-section-sm" aria-label="Ringkasan Transaksi">
              <h2 className="adm-dash-h2">Ringkasan Transaksi</h2>
              <div className="adm-dash-grid">
                {STATUS.map((s) => {
                  const rows = d.summary.filter((r) => r.status === s);
                  const isReview = s === 'NEEDS_MANUAL_REVIEW';
                  return (
                    <article className="adm-stat-card" key={s}>
                      <span className={STATUS_BADGE[s]}>{STATUS_LABEL[s]}</span>
                      <div className="adm-stat-body">
                        <span className={`adm-stat-num adm-tabular${isReview ? ' adm-stat-num--error' : ''}`}>
                          {sum(rows)}
                        </span>
                        <span className="adm-stat-sub adm-tabular">
                          {rows.map((r) => `${r.payment_gateway} ${r.jumlah}`).join(', ') || '-'}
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
                {packs.data?.map((p) => {
                  const n = STOCK.map((s) => sum(d.stock.filter((r) => r.package_id === p.id && r.status === s)));
                  const total = n.reduce((a, b) => a + b, 0) || 1;
                  return (
                    <div className="adm-stock-item" key={p.id}>
                      <div className="adm-stock-head">
                        <span className="adm-stock-name">{p.name}</span>
                        <span className="adm-stock-meta adm-tabular">
                          {STOCK.map((s, i) => `${s} ${n[i]}`).join(' / ')}
                        </span>
                      </div>
                      <div className="adm-progress" aria-hidden="true">
                        {n[0] > 0 && (
                          <div className="adm-progress-bar adm-progress--ready" style={{ width: `${Math.round((n[0] / total) * 100)}%` }} />
                        )}
                        {n[1] > 0 && (
                          <div className="adm-progress-bar adm-progress--reserved" style={{ width: `${Math.round((n[1] / total) * 100)}%` }} />
                        )}
                        {n[2] > 0 && (
                          <div className="adm-progress-bar adm-progress--sold" style={{ width: `${Math.round((n[2] / total) * 100)}%` }} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section id="transaksi" className="adm-card" aria-label="50 transaksi terakhir">
              <h2 className="adm-dash-h2">50 transaksi terakhir</h2>
              {!d.recent.length && <p className="adm-tx-date">Belum ada transaksi.</p>}
              <div className="adm-divide">
                {d.recent.map((o) => (
                  <div className="adm-tx-row" key={o.reference_id}>
                    <div className="adm-tx-left">
                      <span className="adm-mono">{o.reference_id}</span>
                      <span className="adm-tx-date">{new Date(o.created_at).toLocaleString('id-ID')}</span>
                      <span className="adm-tx-pkg">
                        {o.paket_name} • {rupiah(o.total_amount)}
                      </span>
                    </div>
                    <div className="adm-tx-right">
                      <span className={STATUS_BADGE[o.status] || 'adm-badge adm-badge--expired'}>
                        {STATUS_LABEL[o.status] || o.status}
                      </span>
                      <span className="adm-tx-gw">{o.payment_gateway}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
