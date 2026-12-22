const { tx } = require('../db/tx');
const { fail } = require('./errors');

// baris order dikunci: klik ganda tidak memberi dua voucher
async function lockOpenReview(c, referenceId) {
  const o = (await c.query('SELECT * FROM orders WHERE reference_id = $1 FOR UPDATE', [referenceId])).rows[0];
  if (!o) throw fail(404, 'Order tidak ditemukan.');
  if (o.status !== 'NEEDS_MANUAL_REVIEW' || o.resolved_at) throw fail(409, 'Order ini sudah ditangani.');
  return o;
}

const giveVoucher = (db, referenceId) => tx(db, async (c) => {
  const o = await lockOpenReview(c, referenceId);
  const sold = await c.query(
    `UPDATE vouchers SET status = 'SOLD', sold_to_order_id = $2
     WHERE id = (SELECT id FROM vouchers WHERE package_id = $1 AND status = 'READY'
       ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED)`, [o.package_id, o.id]);
  if (!sold.rowCount) throw fail(409, 'Stok paket ini habis. Tambah stok atau lakukan refund.');
  await c.query(`UPDATE orders SET status = 'PAID', resolved_at = now(), resolution = 'VOUCHER_GIVEN'
    WHERE id = $1`, [o.id]);
  return { referenceId, status: 'PAID' };
});

// hanya mencatat; refund uang dilakukan di dashboard gateway
const resolve = (db, referenceId, resolution) => tx(db, async (c) => {
  if (!['HANDLED', 'REFUNDED'].includes(resolution)) throw fail(400, 'resolution tidak valid.');
  const o = await lockOpenReview(c, referenceId);
  await c.query('UPDATE orders SET resolved_at = now(), resolution = $2 WHERE id = $1', [o.id, resolution]);
  return { referenceId, resolution };
});
module.exports = { giveVoucher, resolve };
