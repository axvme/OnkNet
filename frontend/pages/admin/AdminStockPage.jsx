import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout.jsx';
import { api, useLoad, rupiah } from '../../lib/api.js';

export default function AdminStockPage() {
  const packs = useLoad('/packages');
  const [f, setF] = useState({ packageId: '', mode: 'single', text: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const r = await api('/stock', { method: 'POST', body: f });
      setResult(r);
      if (!r.invalid) setF({ ...f, text: '' });
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <AdminLayout title="Stok Massal" error={error || packs.error}>
      <div className="adm-stk-head">
        <h2 className="adm-stk-title">Input Stok Massal</h2>
        <p className="adm-stk-subtitle">
          Validasi anti-duplikat 2 lapis otomatis melewati kode ganda.
        </p>
      </div>

      {result && (
        <div role="status" className="adm-stk-alert">
          <span className="material-symbols-outlined adm-stk-alert-icon" aria-hidden="true">
            check_circle
          </span>
          <span className="adm-stk-alert-text">
            {result.added} kode voucher ditambahkan, {result.duplicates} duplikat dilewati
            {result.invalid > 0 &&
              `, ${result.invalid} baris formatnya salah (periksa dan kirim ulang)`}
            .
          </span>
        </div>
      )}

      <form className="adm-stk-card" onSubmit={submit} aria-label="Form Input Stok Massal">
        <div className="adm-stk-field">
          <label htmlFor="stock-package" className="adm-stk-label">
            Pilih Paket Voucher
          </label>
          <select
            id="stock-package"
            className="adm-stk-select"
            value={f.packageId}
            onChange={set('packageId')}
            required
          >
            <option value="">Pilih paket</option>
            {packs.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {rupiah(p.price)}
                {p.is_active ? '' : ' (nonaktif)'}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-stk-field">
          <span className="adm-stk-label">Format Input</span>
          <div className="adm-stk-mode-grid">
            <button
              type="button"
              id="mode-single"
              aria-pressed={f.mode === 'single'}
              className={`adm-stk-mode-btn ${
                f.mode === 'single' ? 'adm-stk-mode-btn--active' : 'adm-stk-mode-btn--inactive'
              }`}
              onClick={() => setF({ ...f, mode: 'single' })}
            >
              Single Code
            </button>
            <button
              type="button"
              id="mode-member"
              aria-pressed={f.mode === 'member'}
              className={`adm-stk-mode-btn ${
                f.mode === 'member' ? 'adm-stk-mode-btn--active' : 'adm-stk-mode-btn--inactive'
              }`}
              onClick={() => setF({ ...f, mode: 'member' })}
            >
              Member (User | Pass)
            </button>
          </div>
        </div>

        <div className="adm-stk-field">
          <label htmlFor="voucher-lines" className="adm-stk-label">
            {f.mode === 'single'
              ? 'Daftar Kode Voucher (1 baris = 1 kode)'
              : 'Daftar Akun Member (Username | Password)'}
          </label>
          <textarea
            id="voucher-lines"
            rows="6"
            className="adm-stk-textarea"
            value={f.text}
            onChange={set('text')}
            required
            placeholder={
              f.mode === 'single'
                ? 'ALFA-8K9M2P\nALFA-4R7W1Q\nALFA-9N3C6V\nALFA-2X5H8L'
                : 'user01 | rahasia1\nuser02 | rahasia2'
            }
          />
        </div>

        <div className="adm-stk-actions">
          <button
            type="button"
            className="adm-stk-btn-cancel"
            disabled={busy}
            onClick={() => {
              setF({ ...f, text: '' });
              setError('');
              setResult(null);
            }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
            <span>Batal</span>
          </button>
          <button type="submit" className="adm-stk-btn-save" disabled={busy}>
            <span className="material-symbols-outlined" aria-hidden="true">save</span>
            <span>{busy ? 'Menyimpan…' : 'Simpan Stok Voucher'}</span>
          </button>
        </div>
      </form>

      <section className="adm-stk-info">
        <span className="material-symbols-outlined adm-stk-info-icon" aria-hidden="true">
          info
        </span>
        <p className="adm-stk-info-text">
          Voucher berstatus SOLD tetap tersimpan sebagai arsip audit, tidak dihapus, dan tidak dapat dijual ulang.
        </p>
      </section>
    </AdminLayout>
  );
}
