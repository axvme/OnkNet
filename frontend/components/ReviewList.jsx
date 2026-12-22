import { useState } from 'react';
import { api, rupiah } from '../lib/api.js';

export default function ReviewList({ orders, onDone }) {
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({});
  async function act(ref, path, body, question) {
    if (!confirm(`${question}\n${ref}`)) return;
    setBusy(ref); setMsg({});
    try {
      await api(`/orders/${ref}/${path}`, { method: 'POST', body });
      setMsg({ ok: path === 'give-voucher'
        ? `Voucher diberikan. Kirim tautan ini ke pelanggan: ${location.origin}/order/${ref}`
        : `${ref} ditandai selesai.` });
    } catch (e) { setMsg({ error: e.message }); }
    await onDone(); setBusy('');
  }
  return (
    <>
      {msg.ok && <p className="alert green" role="status">{msg.ok}</p>}
      {msg.error && <p className="alert red" role="alert">{msg.error}</p>}
      {orders.map((o) => (
        <section className="row" key={o.reference_id}>
          <b>{o.reference_id}</b>
          <span>{o.paket_name}, {rupiah(o.total_amount)}, {o.payment_gateway}, stok READY {o.ready}</span>
          <div>
            <button disabled={busy !== '' || !o.ready} onClick={() => act(o.reference_id, 'give-voucher', {}, 'Berikan 1 voucher untuk order ini?')}>Berikan Voucher</button>
            <button className="link" disabled={busy !== ''} onClick={() => act(o.reference_id, 'resolve', { resolution: 'HANDLED' }, 'Tandai sudah ditangani tanpa voucher dari sistem?')}>Tandai Selesai</button>
            <button className="link" disabled={busy !== ''} onClick={() => act(o.reference_id, 'resolve', { resolution: 'REFUNDED' }, 'Uang sudah Anda kembalikan? Sistem hanya mencatat.')}>Tandai Refund</button>
          </div>
        </section>
      ))}
    </>
  );
}
