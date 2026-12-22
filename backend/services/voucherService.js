const { tx } = require('../db/tx');
const { fail } = require('./errors');

function parseBulk(text, mode = 'single') {
  const seen = new Set(), rows = [];
  let duplicates = 0, invalid = 0;
  for (const line of String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    let username = line, password = null;
    if (mode === 'member') {
      const parts = line.split('|').map((s) => s.trim());
      if (parts.length !== 2 || !parts[0] || !parts[1]) { invalid++; continue; }
      [username, password] = parts;
    } else if (line.includes('|')) { invalid++; continue; }
    if (seen.has(username)) { duplicates++; continue; }
    seen.add(username);
    rows.push({ username, password });
  }
  return { rows, duplicates, invalid };
}

async function addBulk(db, packageId, text, mode) {
  const parsed = parseBulk(text, mode);
  if (!parsed.rows.length) return { added: 0, duplicates: parsed.duplicates, invalid: parsed.invalid };
  return tx(db, async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(727002)'); // antre antar-input bulk
    const pkg = await c.query('SELECT 1 FROM packages WHERE id = $1', [packageId]);
    if (!pkg.rowCount) throw fail(404, 'Paket tidak ditemukan.');
    let added = 0;
    for (const r of parsed.rows) {
      // lapis 1: cek aplikasi; lapis 2: UNIQUE di database
      const q = await c.query(
        `INSERT INTO vouchers (package_id, username, password)
         SELECT $1::bigint, $2::text, $3::text
         WHERE NOT EXISTS (SELECT 1 FROM vouchers WHERE username = $2::text)
         ON CONFLICT DO NOTHING`, [packageId, r.username, r.password]);
      added += q.rowCount;
    }
    return { added, duplicates: parsed.duplicates + parsed.rows.length - added, invalid: parsed.invalid };
  });
}

// order dikunci lebih dulu (sama seperti settlement) agar tidak deadlock
const releaseExpiredReservations = (db) => db.query(
  `WITH o AS (SELECT o.id FROM orders o JOIN vouchers v ON v.sold_to_order_id = o.id
     WHERE o.status = 'PENDING' AND v.status = 'RESERVED' AND v.reserved_until < now()
     FOR UPDATE OF o SKIP LOCKED),
   e AS (UPDATE orders SET status = 'EXPIRED' WHERE id IN (SELECT id FROM o) RETURNING id)
   UPDATE vouchers SET status = 'READY', reserved_until = NULL, sold_to_order_id = NULL
   WHERE status = 'RESERVED' AND sold_to_order_id IN (SELECT id FROM e)`);

async function reserve(c, packageId, orderId) {
  const q = await c.query(
    `UPDATE vouchers SET status = 'RESERVED', sold_to_order_id = $2,
       reserved_until = now() + interval '12 minutes'
     WHERE id = (SELECT id FROM vouchers WHERE package_id = $1 AND status = 'READY'
       ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED)`, [packageId, orderId]);
  if (!q.rowCount) throw fail(409, 'STOK HABIS');
}
module.exports = { parseBulk, addBulk, releaseExpiredReservations, reserve };
