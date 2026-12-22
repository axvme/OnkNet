import { useEffect, useState } from 'react';
import Header from '../../components/Header.jsx';
import PackageCard from '../../components/PackageCard.jsx';
import { publicApi } from '../../lib/publicApi.js';

export default function HomePage() {
  const [packs, setPacks] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const load = () => publicApi('/packages').then(setPacks, (e) => setError(e.message));
  useEffect(() => {
    load();
    // kembali dari halaman bayar lewat tombol back
    const back = (e) => { if (e.persisted) { setBusy(null); load(); } };
    addEventListener('pageshow', back);
    return () => removeEventListener('pageshow', back);
  }, []);
  async function buy(packageId) {
    setBusy(packageId); setError('');
    try { location.assign((await publicApi('/orders', { packageId: Number(packageId) })).paymentUrl); }
    catch (e) { setError(e.message); setBusy(null); load(); }
  }
  return (
    <>
      <Header />
      <main>
        <h1>Pilih paket internet</h1>
        {error && <p className="alert red" role="alert">{error}</p>}
        {!packs && !error && <p>Memuat paket…</p>}
        {packs?.length === 0 && <p>Belum ada paket yang dijual. Coba lagi nanti.</p>}
        {packs?.map((p) => <PackageCard key={p.id} pack={p} busy={busy === p.id} disabled={busy !== null} onBuy={buy} />)}
      </main>
    </>
  );
}
