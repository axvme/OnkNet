import { rupiah } from '../lib/publicApi.js';

export default function PackageCard({ pack, busy, disabled, onBuy }) {
  const promo = pack.is_promo && pack.promo_price;
  const price = promo ? pack.promo_price : pack.price;
  const soldOut = pack.stock === 0;
  return (
    <article className={soldOut ? 'ticket empty' : 'ticket'}>
      <div className="ticket-top">
        <h2>{pack.name}</h2>
        <div className="price">{promo && <s>{rupiah(pack.price)}</s>}<b>{rupiah(price)}</b></div>
      </div>
      {pack.is_promo && <p className="promo"><mark>PROMO</mark> {pack.promo_label}</p>}
      {pack.fee != null && <p className="fee">Perkiraan biaya layanan {rupiah(pack.fee)}, total {rupiah(price + pack.fee)}</p>}
      <button onClick={() => onBuy(pack.id)} disabled={disabled || soldOut || pack.unavailable}>
        {soldOut ? 'STOK HABIS' : pack.unavailable ? 'BELUM TERSEDIA' : busy ? 'Membuka pembayaran…' : 'BELI SEKARANG'}
      </button>
    </article>
  );
}
