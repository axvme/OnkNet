import { rupiah } from '../lib/publicApi.js';

function getBadge(pack, soldOut, promo) {
  if (soldOut) return { text: 'Habis', cls: 'badge-red' };
  if (promo) return { text: pack.promo_label || 'Promo', cls: 'badge-orange' };
  const name = (pack.name || '').toLowerCase();
  if (name.includes('24') || name.includes('hari')) return { text: 'Terlaris', cls: 'badge-green' };
  if (name.includes('30') || name.includes('bulan')) return { text: 'Bulanan', cls: 'badge-purple' };
  if (name.includes('7') || name.includes('minggu')) return { text: 'Mingguan', cls: 'badge-orange' };
  return { text: 'Hemat', cls: 'badge-blue' };
}

export default function PackageCard({ pack, busy, disabled, onBuy, onCartClick }) {
  const promo = pack.is_promo && pack.promo_price;
  const price = promo ? pack.promo_price : pack.price;
  const soldOut = pack.stock === 0;
  const badge = getBadge(pack, soldOut, promo);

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
        <span className={`pkg-badge ${badge.cls}`}>{badge.text}</span>
      </div>

      <div className="pkg-body">
        <h3>{pack.name}</h3>
        {pack.fee != null && <p className="pkg-desc">Biaya layanan {rupiah(pack.fee)}</p>}
        <div className="pkg-price-row">
          {promo && <s>{rupiah(pack.price)}</s>}
          <b>{rupiah(price)}</b>
        </div>
      </div>

      <div className="pkg-actions">
        <button
          type="button"
          className="btn-cart"
          aria-label={`Tambah ${pack.name} ke keranjang`}
          onClick={() => onCartClick?.(pack)}
          disabled={soldOut || pack.unavailable}
          title="Keranjang (segera hadir)"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
