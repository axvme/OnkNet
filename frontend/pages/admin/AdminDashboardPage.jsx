import ReviewList from '../../components/ReviewList.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { useLoad, rupiah } from '../../lib/api.js';
const STATUS = ['PAID', 'PENDING', 'EXPIRED', 'NEEDS_MANUAL_REVIEW'];
const STOCK = ['READY', 'RESERVED', 'SOLD'];
const sum = (rows = []) => rows.reduce((n, r) => n + r.jumlah, 0);

export default function AdminDashboardPage() {
  const dash = useLoad('/dashboard'), packs = useLoad('/packages');
  const d = dash.data;
  const review = d?.review.length || 0;
  return (
    <AdminLayout title="Ringkasan" error={dash.error || packs.error}>
      {d?.sandboxBanner && <p className="alert yellow">MODE SANDBOX AKTIF — Transaksi tidak menggunakan uang asli</p>}
      {review > 0 && <p className="alert red" role="alert">{review} transaksi perlu ditinjau manual (NEEDS_MANUAL_REVIEW): pembayaran masuk setelah order kedaluwarsa.</p>}
      {d && <>
        <ReviewList orders={d.review} onDone={dash.reload} />
        <dl className="stats">{STATUS.map((s) => {
          const rows = d.summary.filter((r) => r.status === s);
          return <div key={s}><dt>{s}</dt><dd>{sum(rows)}</dd>
            <small>{rows.map((r) => `${r.payment_gateway} ${r.jumlah}`).join(', ')}</small></div>;
        })}</dl>
        <h2>Stok per paket</h2>
        {packs.data?.map((p) => {
          const n = STOCK.map((s) => sum(d.stock.filter((r) => r.package_id === p.id && r.status === s)));
          return <section className="row" key={p.id}>
            <b>{p.name}</b><span>{STOCK.map((s, i) => `${s} ${n[i]}`).join(' / ')}</span>
            <div className="bar" aria-hidden="true">{n.map((v, i) => <i key={i} className={STOCK[i]} style={{ flexGrow: v }} />)}</div>
          </section>;
        })}
        <h2>50 transaksi terakhir</h2>
        {!d.recent.length && <p>Belum ada transaksi.</p>}
        <div className="scroll"><table><tbody>{d.recent.map((o) => (
          <tr key={o.reference_id} className={o.status}>
            <td>{o.reference_id}<br /><small>{new Date(o.created_at).toLocaleString('id-ID')}</small></td>
            <td>{o.paket_name}<br /><small>{rupiah(o.total_amount)}</small></td>
            <td>{o.status}<br /><small>{o.payment_gateway}</small></td>
          </tr>))}</tbody></table></div>
      </>}
    </AdminLayout>
  );
}
