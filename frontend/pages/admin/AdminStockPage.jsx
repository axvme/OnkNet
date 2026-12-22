import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout.jsx';
import { api, useLoad } from '../../lib/api.js';

export default function AdminStockPage() {
  const packs = useLoad('/packages');
  const [f, setF] = useState({ packageId: '', mode: 'single', text: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(''); setResult(null);
    try {
      const r = await api('/stock', { method: 'POST', body: f });
      setResult(r);
      if (!r.invalid) setF({ ...f, text: '' });
    } catch (err) { setError(err.message); }
    setBusy(false);
  }
  return (
    <AdminLayout title="Tambah stok voucher" error={error || packs.error}>
      {result && <p className="alert green" role="status">
        {result.added} kode voucher ditambahkan, {result.duplicates} duplikat dilewati
        {result.invalid > 0 && `, ${result.invalid} baris formatnya salah (periksa dan kirim ulang)`}.
      </p>}
      <form onSubmit={submit}>
        <label>Paket<select value={f.packageId} onChange={set('packageId')} required>
          <option value="">Pilih paket</option>
          {packs.data?.map((p) => <option key={p.id} value={p.id}>{p.name}{p.is_active ? '' : ' (nonaktif)'}</option>)}
        </select></label>
        <label>Mode<select value={f.mode} onChange={set('mode')}>
          <option value="single">Kode voucher (1 baris 1 kode)</option>
          <option value="member">Member (Username | Password)</option>
        </select></label>
        <label>Daftar voucher<textarea rows="12" value={f.text} onChange={set('text')} required
          placeholder={f.mode === 'single' ? 'ABCD1234\nEFGH5678' : 'user01 | rahasia1\nuser02 | rahasia2'} /></label>
        <button disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan voucher'}</button>
      </form>
    </AdminLayout>
  );
}
