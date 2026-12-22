import { useState } from 'react';
import { api, rupiah } from '../lib/api.js';

export default function ReviewList({ orders, onDone }) {
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({});

  async function act(ref, path, body, question) {
    if (!confirm(`${question}\n${ref}`)) return;
    setBusy(ref);
    setMsg({});
    try {
      await api(`/orders/${ref}/${path}`, { method: 'POST', body });
      setMsg({
        ok:
          path === 'give-voucher'
            ? `Voucher diberikan. Kirim tautan ini ke pelanggan: ${location.origin}/order/${ref}`
            : `${ref} ditandai selesai.`,
      });
    } catch (e) {
      setMsg({ error: e.message });
    }
    await onDone();
    setBusy('');
  }

  return (
    <>
      {msg.ok && (
        <p className="adm-alert adm-alert--success" role="status">
          {msg.ok}
        </p>
      )}
      {msg.error && (
        <p className="adm-alert adm-alert--error" role="alert">
          {msg.error}
        </p>
      )}
      {orders.map((o) => (
        <section className="adm-review-card" key={o.reference_id} aria-label="Daftar Tinjauan Manual">
          <div className="adm-review-info">
            <span className="adm-mono">{o.reference_id}</span>
            <span className="adm-review-meta">
              {o.paket_name}, {rupiah(o.total_amount)}, {o.payment_gateway}, stok READY {o.ready}
            </span>
          </div>
          <div className="adm-review-actions">
            <button
              type="button"
              className="adm-btn-primary"
              disabled={busy !== '' || !o.ready}
              onClick={() => act(o.reference_id, 'give-voucher', {}, 'Berikan 1 voucher untuk order ini?')}
            >
              Berikan Voucher
            </button>
            <button
              type="button"
              className="adm-btn-link"
              disabled={busy !== ''}
              onClick={() =>
                act(
                  o.reference_id,
                  'resolve',
                  { resolution: 'HANDLED' },
                  'Tandai sudah ditangani tanpa voucher dari sistem?'
                )
              }
            >
              Tandai Selesai
            </button>
            <button
              type="button"
              className="adm-btn-link adm-btn-link--error"
              disabled={busy !== ''}
              onClick={() =>
                act(
                  o.reference_id,
                  'resolve',
                  { resolution: 'REFUNDED' },
                  'Uang sudah Anda kembalikan? Sistem hanya mencatat.'
                )
              }
            >
              Tandai Refund
            </button>
          </div>
        </section>
      ))}
    </>
  );
}
