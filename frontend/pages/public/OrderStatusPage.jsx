import { useCallback, useEffect, useState } from 'react';
import Header from '../../components/Header.jsx';
import VoucherDisplay from '../../components/VoucherDisplay.jsx';
import { publicApi, rupiah } from '../../lib/publicApi.js';

const TITLE = { PENDING: 'MENUNGGU PEMBAYARAN', PAID: 'Pembayaran berhasil', EXPIRED: 'Waktu pembayaran habis',
  NEEDS_MANUAL_REVIEW: 'Pembayaran perlu dicek admin' };

export default function OrderStatusPage() {
  const referenceId = location.pathname.split('/')[2];
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [checking, setChecking] = useState(false);

  const check = useCallback(async () => {
    try {
      const o = await publicApi(`/orders/${encodeURIComponent(referenceId)}`);
      setOrder(o); setError(''); setDeadline(Date.now() + o.secondsLeft * 1000);
      return o.status;
    } catch (e) { setError(e.message); return e.status === 404 ? 'NOT_FOUND' : 'PENDING'; }
  }, [referenceId]);

  // polling 4 detik, permintaan berikutnya menunggu yang sebelumnya selesai
  useEffect(() => {
    let timer, stopped = false;
    const poll = async () => {
      const status = await check();
      if (!stopped && status === 'PENDING') timer = setTimeout(poll, 4000);
    };
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [check]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = Math.max(0, Math.round((deadline - now) / 1000));
  const manual = async () => { setChecking(true); await check(); setChecking(false); };
  const help = order?.waAdmin && `https://wa.me/${order.waAdmin.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(`Halo admin, mohon cek pesanan ${referenceId}`)}`;
  return (
    <>
      <Header />
      <main>
        {error && <p className="alert red" role="alert">{error}</p>}
        {!order && !error && <p>Memuat pesanan…</p>}
        {order && <>
          <h1>{order.resolution && order.status !== 'PAID' ? 'Sudah ditangani admin' : TITLE[order.status]}</h1>
          <p>{order.paket}, {rupiah(order.total)}<br /><small>{referenceId}</small></p>
          {order.status === 'PENDING' && <>
            <p className="timer" role="timer">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</p>
            <p>{left ? 'Voucher muncul otomatis di halaman ini setelah pembayaran diterima.' : 'Waktu habis. Jika sudah membayar, tunggu sebentar.'}</p>
          </>}
          {order.voucher && <VoucherDisplay voucher={order.voucher} paket={order.paket} />}
          {order.status === 'PAID' && <p>Simpan kode ini atau tangkap layar sebelum menutup halaman.</p>}
          {order.status === 'EXPIRED' && <p>Jika uang sudah terpotong, jangan bayar ulang. Cek status atau hubungi admin.</p>}
          {order.status === 'NEEDS_MANUAL_REVIEW' && !order.resolution && <p>Pembayaran masuk setelah batas waktu. Jangan bayar ulang, admin akan memeriksanya.</p>}
          {order.status !== 'PAID' && <button onClick={manual} disabled={checking}>{checking ? 'Memeriksa…' : 'Cek Status'}</button>}
          {help && <p><a href={help}>Hubungi admin lewat WA</a></p>}
          <p><a href="/">Kembali ke daftar paket</a></p>
        </>}
      </main>
    </>
  );
}
