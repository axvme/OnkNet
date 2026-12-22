import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout.jsx';
import { api, useLoad, rupiah } from '../../lib/api.js';
const EMPTY = { name: '', price: '', sort_order: 0, is_active: true, is_promo: false, promo_label: '', promo_price: '' };

export default function AdminPackagesPage() {
  const packs = useLoad('/packages');
  const [f, setF] = useState(EMPTY);
  const [error, setError] = useState('');
  const input = (k, props) => <input value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} />;
  const check = (k, label) => <label className="check"><input type="checkbox" checked={f[k]}
    onChange={(e) => setF({ ...f, [k]: e.target.checked })} />{label}</label>;
  async function save(path, method, body, done) {
    setError('');
    try { await api(path, { method, body }); done?.(); await packs.reload(); }
    catch (e) { setError(e.message); }
  }
  function submit(e) {
    e.preventDefault();
    const body = { ...f, price: Number(f.price), sort_order: Number(f.sort_order),
      promo_price: f.promo_price ? Number(f.promo_price) : null, promo_label: f.promo_label || null };
    save(f.id ? `/packages/${f.id}` : '/packages', f.id ? 'PATCH' : 'POST', body, () => setF(EMPTY));
  }
  return (
    <AdminLayout title="Paket voucher" error={error || packs.error}>
      <form onSubmit={submit}>
        <h2>{f.id ? `Ubah ${f.name}` : 'Tambah paket'}</h2>
        <label>Nama{input('name', { required: true })}</label>
        <label>Harga (Rp){input('price', { type: 'number', min: 1, step: 1, required: true })}</label>
        <label>Urutan{input('sort_order', { type: 'number', step: 1 })}</label>
        {check('is_active', 'Aktif')}
        {check('is_promo', 'Promo')}
        {f.is_promo && <>
          <label>Keterangan promo{input('promo_label', { placeholder: 'Promo Akhir Tahun' })}</label>
          <label>Harga promo (opsional){input('promo_price', { type: 'number', min: 1, step: 1 })}</label>
        </>}
        <button>{f.id ? 'Simpan perubahan' : 'Tambah paket'}</button>
        {f.id && <button type="button" className="link" onClick={() => setF(EMPTY)}>Batal</button>}
      </form>
      {packs.data?.map((p) => (
        <section className="row" key={p.id}>
          <b>{p.name}{p.is_promo && <mark>PROMO</mark>}</b>
          <span>{p.is_promo && p.promo_price ? <><s>{rupiah(p.price)}</s> {rupiah(p.promo_price)}</> : rupiah(p.price)}
            {!p.is_active && ', nonaktif'}</span>
          <div>
            <button className="link" onClick={() => { setF(p); scrollTo(0, 0); }}>Ubah</button>
            <button className="link" onClick={() => save(`/packages/${p.id}`, 'PATCH', { is_active: !p.is_active })}>
              {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </div>
        </section>
      ))}
    </AdminLayout>
  );
}
