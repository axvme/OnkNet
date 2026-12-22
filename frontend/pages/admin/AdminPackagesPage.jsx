import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout.jsx';
import { api, useLoad, rupiah } from '../../lib/api.js';

const EMPTY = {
  name: '',
  price: '',
  sort_order: 0,
  is_active: true,
  is_promo: false,
  promo_label: '',
  promo_price: '',
};

export default function AdminPackagesPage() {
  const packs = useLoad('/packages');
  const [f, setF] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const input = (k, props) => (
    <input
      value={f[k] ?? ''}
      onChange={(e) => setF({ ...f, [k]: e.target.value })}
      {...props}
    />
  );

  async function save(path, method, body, done) {
    setError('');
    try {
      await api(path, { method, body });
      done?.();
      await packs.reload();
    } catch (e) {
      setError(e.message);
    }
  }

  function submit(e) {
    e.preventDefault();
    const body = {
      ...f,
      price: Number(f.price),
      sort_order: Number(f.sort_order),
      promo_price: f.promo_price ? Number(f.promo_price) : null,
      promo_label: f.promo_label || null,
    };
    save(
      f.id ? `/packages/${f.id}` : '/packages',
      f.id ? 'PATCH' : 'POST',
      body,
      () => {
        setF(EMPTY);
        setShowForm(false);
      }
    );
  }

  const isEdit = Boolean(f.id);
  const list = packs.data ?? [];

  return (
    <AdminLayout title="Kelola Paket" error={error || packs.error}>
      <div className="adm-pkg-page-head">
        <div className="adm-pkg-page-head-text">
          <h2 className="adm-pkg-page-title">Kelola Paket</h2>
          <p className="adm-pkg-page-subtitle">Stok terhubung aman via package_id.</p>
        </div>
        <button
          type="button"
          className="adm-pkg-add-btn"
          onClick={() => {
            setF(EMPTY);
            setShowForm(true);
            scrollTo(0, 0);
          }}
        >
          <span className="material-symbols-outlined" aria-hidden="true">add</span>
          <span>Tambah Paket</span>
        </button>
      </div>

      {showForm && (
        <form
          className="adm-pkg-editor"
          onSubmit={submit}
          aria-label={isEdit ? 'Editor Paket Promo' : 'Editor Paket Baru'}
        >
          <div className="adm-pkg-editor-head">
            <span className="adm-pkg-editor-title">
              {isEdit ? f.name : 'Paket Baru'}
            </span>
            <span
              className={`adm-pkg-mode-badge ${
                isEdit ? 'adm-pkg-mode-badge--edit' : 'adm-pkg-mode-badge--add'
              }`}
            >
              {isEdit ? 'Mode Edit' : 'Mode Tambah'}
            </span>
          </div>

          <div className="adm-pkg-grid-2">
            <div className="adm-pkg-field">
              <label htmlFor="pkg-name" className="adm-pkg-label">Nama Paket</label>
              {input('name', {
                id: 'pkg-name',
                type: 'text',
                placeholder: 'Contoh: 6 JAM',
                className: 'adm-pkg-input',
                required: true,
              })}
            </div>
            <div className="adm-pkg-field">
              <label htmlFor="pkg-price" className="adm-pkg-label">Harga Normal (Rp)</label>
              {input('price', {
                id: 'pkg-price',
                type: 'number',
                min: 1,
                step: 1,
                placeholder: 'Contoh: 2000',
                className: 'adm-pkg-input adm-pkg-input--num',
                required: true,
              })}
            </div>
          </div>

          <div className="adm-pkg-promo-box">
            <div className="adm-pkg-promo-head">
              <div className="adm-pkg-promo-text">
                <span className="adm-pkg-promo-title">Sakelar PROMO</span>
                <span className="adm-pkg-promo-desc">Tampilkan badge &amp; harga coret</span>
              </div>
              <button
                type="button"
                id="promo-toggle"
                role="switch"
                aria-checked={Boolean(f.is_promo)}
                aria-label="Aktifkan promo"
                className={`adm-pkg-switch ${f.is_promo ? 'adm-pkg-switch--on-primary' : ''}`}
                onClick={() => setF({ ...f, is_promo: !f.is_promo })}
              >
                <span className="adm-pkg-switch-thumb" />
              </button>
            </div>

            {f.is_promo && (
              <div className="adm-pkg-grid-2">
                <div className="adm-pkg-field">
                  <label htmlFor="promo-label" className="adm-pkg-label">Label Promo</label>
                  {input('promo_label', {
                    id: 'promo-label',
                    type: 'text',
                    placeholder: 'Promo Akhir Tahun',
                    className: 'adm-pkg-input adm-pkg-input--sm',
                  })}
                </div>
                <div className="adm-pkg-field">
                  <label htmlFor="promo-price" className="adm-pkg-label">Harga Promo (Rp)</label>
                  {input('promo_price', {
                    id: 'promo-price',
                    type: 'number',
                    min: 1,
                    step: 1,
                    placeholder: '4000',
                    className: 'adm-pkg-input adm-pkg-input--sm adm-pkg-input--num',
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="adm-pkg-grid-2 adm-pkg-grid-2--center">
            <div className="adm-pkg-field">
              <label htmlFor="pkg-order" className="adm-pkg-label">Urutan</label>
              {input('sort_order', {
                id: 'pkg-order',
                type: 'number',
                step: 1,
                className: 'adm-pkg-input adm-pkg-input--num',
              })}
            </div>
            <div className="adm-pkg-field">
              <span className="adm-pkg-label">Paket Aktif</span>
              <div className="adm-pkg-active-box">
                <span className="adm-pkg-active-text">
                  {f.is_active ? 'Aktif' : 'Nonaktif'}
                </span>
                <button
                  type="button"
                  id="pkg-active-toggle"
                  role="switch"
                  aria-checked={Boolean(f.is_active)}
                  aria-label="Status paket aktif"
                  className={`adm-pkg-switch adm-pkg-switch--sm ${
                    f.is_active ? 'adm-pkg-switch--on-success' : ''
                  }`}
                  onClick={() => setF({ ...f, is_active: !f.is_active })}
                >
                  <span className="adm-pkg-switch-thumb--sm" />
                </button>
              </div>
            </div>
          </div>

          <div className="adm-pkg-actions">
            <button
              type="button"
              className="adm-pkg-btn-cancel"
              onClick={() => {
                setF(EMPTY);
                setShowForm(false);
              }}
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
              <span>Batal</span>
            </button>
            <button type="submit" className="adm-pkg-btn-save">
              <span className="material-symbols-outlined" aria-hidden="true">save</span>
              <span>{isEdit ? 'Simpan Perubahan' : 'Simpan Paket'}</span>
            </button>
          </div>
        </form>
      )}

      <section className="adm-pkg-list-section" aria-label="Daftar Paket Aktif">
        <h3 className="adm-pkg-list-title">Daftar Paket ({list.length})</h3>

        <div className="adm-pkg-list">
          {list.map((p) => (
            <article
              key={p.id}
              className={`adm-pkg-item ${showForm && f.id === p.id ? 'adm-pkg-item--editing' : ''}`}
            >
              <div className="adm-pkg-item-info">
                <div className="adm-pkg-item-name-row">
                  <span className="adm-pkg-item-name">{p.name}</span>
                  {p.is_promo && <span className="adm-pkg-promo-badge">PROMO</span>}
                </div>
                <span className="adm-pkg-item-meta">
                  {p.is_promo && p.promo_price
                    ? `${rupiah(p.promo_price)} (Normal ${rupiah(p.price)})`
                    : `${rupiah(p.price)} • Urutan #${p.sort_order}`}
                </span>
              </div>

              <div className="adm-pkg-item-actions">
                <button
                  type="button"
                  className="adm-pkg-edit-btn"
                  onClick={() => {
                    setF({
                      ...EMPTY,
                      ...p,
                      promo_label: p.promo_label ?? '',
                      promo_price: p.promo_price ?? '',
                    });
                    setShowForm(true);
                    scrollTo(0, 0);
                  }}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">edit</span>
                  <span>Ubah</span>
                </button>
                <button
                  type="button"
                  aria-pressed={Boolean(p.is_active)}
                  className={`adm-pkg-status-btn ${
                    p.is_active
                      ? 'adm-pkg-status-btn--active'
                      : 'adm-pkg-status-btn--inactive'
                  }`}
                  onClick={() =>
                    save(`/packages/${p.id}`, 'PATCH', { is_active: !p.is_active })
                  }
                >
                  {p.is_active ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </AdminLayout>
  );
}
