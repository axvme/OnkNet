const { fail } = require('./errors');
const FIELDS = ['name', 'price', 'is_promo', 'promo_label', 'promo_price', 'is_active', 'sort_order'];
const effectivePrice = (p) => (p.is_promo && p.promo_price ? p.promo_price : p.price);

const list = async (db) => (await db.query('SELECT * FROM packages ORDER BY sort_order, id')).rows;
const listActiveWithStock = async (db) => (await db.query(
  `SELECT p.*, count(v.id)::int AS stock FROM packages p
   LEFT JOIN vouchers v ON v.package_id = p.id AND v.status = 'READY'
   WHERE p.is_active GROUP BY p.id ORDER BY p.sort_order, p.id`)).rows;

function clean(input, partial) {
  const d = Object.fromEntries(FIELDS.filter((f) => input[f] !== undefined).map((f) => [f, input[f]]));
  if (!partial && (d.name === undefined || d.price === undefined)) throw fail(400, 'name dan price wajib.');
  if (d.name !== undefined && !String(d.name).trim()) throw fail(400, 'name kosong.');
  for (const f of ['price', 'promo_price']) {
    if (d[f] === undefined || (f === 'promo_price' && d[f] === null)) continue;
    if (!Number.isInteger(d[f]) || d[f] <= 0) throw fail(400, `${f} harus bilangan bulat > 0.`);
  }
  return d;
}
// nama kolom berasal dari FIELDS, bukan dari input
async function create(db, input) {
  const d = clean(input, false), k = Object.keys(d);
  const sql = `INSERT INTO packages (${k}) VALUES (${k.map((_, i) => `$${i + 1}`)}) RETURNING *`;
  return (await db.query(sql, Object.values(d))).rows[0];
}
async function update(db, id, input) {
  const d = clean(input, true), k = Object.keys(d);
  if (!k.length) throw fail(400, 'Tidak ada perubahan.');
  const sql = `UPDATE packages SET ${k.map((f, i) => `${f} = $${i + 2}`)} WHERE id = $1 RETURNING *`;
  const row = (await db.query(sql, [id, ...Object.values(d)])).rows[0];
  if (!row) throw fail(404, 'Paket tidak ditemukan.');
  return row;
}
module.exports = { effectivePrice, list, listActiveWithStock, create, update };
