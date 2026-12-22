import { rupiah } from '../lib/publicApi.js';

function getMeta(pack, soldOut, promo) {
  const name = (pack.name || '').toLowerCase();
  if (soldOut) return { text: 'Habis', cls: 'badge-red', desc: 'Stok sedang habis' };
  if (promo) return { text: pack.promo_label || 'Promo', cls: 'badge-orange', desc: 'Promo spesial aktif' };
  if (name.includes('12')) return { text: 'Hemat', cls: 'badge-blue', desc: 'Aktif 12 jam nonstop' };
  if (name.includes('24')) return { text: 'Terlaris', cls: 'badge-green', desc: 'Aktif 24 jam penuh' };
  if (name.includes('7') || name.includes('minggu')) return { text: 'Mingguan', cls: 'badge-orange', desc: 'Internet 1 minggu' };
  if (name.includes('30') || name.includes('bulan')) return { text: 'Bulanan', cls: 'badge-purple', desc: 'Puas 30 hari penuh' };
  return { text: 'Hemat', cls: 'badge-blue', desc: pack.fee != null ? `Biaya layanan ${rupiah(pack.fee)}` : 'Aktifasi instan' };
}

export default function PackageCard({ pack, busy, disabled, onBuy, onCartClick }) {
  const promo = pack.is_promo && pack.promo_price;
  const price = promo ? pack.promo_price : pack.price;
  const soldOut = pack.stock === 0;
  const meta = getMeta(pack, soldOut, promo);

  return (
    <article className={soldOut ? 'pkg-card empty' : 'pkg-card'}>
      <div className="pkg-top">
        <span className="pkg-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.55a11 11 0 0 1 14.08 0" />
            <path d="M1.42 9a16 16 0 0 1 21.16 0" />
            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
            <line x1="12" y1="20" x2="12.01" y2="20" />
          </svg>
        </span>
        <span className={`pkg-badge ${meta.cls}`}>{meta.text}</span>
      </div>

      <div className="pkg-body">
        <h3>{pack.name}</h3>
        <p className="pkg-desc">{meta.desc}</p>
        <div className="pkg-price-row">
          {promo && <s>{rupiah(pack.price)}</s>}
          <b>{rupiah(price)}</b>
        </div>
      </div>

      <div className="pkg-actions">
        <button
          type="button"
          className="btn-cart"
          aria-label={`Tambah paket ${pack.name} ke keranjang`}
          onClick={() => onCartClick?.(pack)}
          disabled={soldOut || pack.unavailable}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
        </button>
        <button
          type="button"
          className="btn-buy"
          onClick={() => onBuy(pack.id)}
          disabled={disabled || soldOut || pack.unavailable}
        >
          {soldOut ? 'Habis' : pack.unavailable ? 'Tutup' : busy ? 'Memuat…' : 'Beli'}
        </button>
      </div>
    </article>
  );
}
