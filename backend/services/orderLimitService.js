const { fail } = require('./errors');

// IPv6 dikelompokkan per /64 agar tidak mudah diakali dengan ganti alamat
function ipKey(ip = '') {
  const v = ip.replace(/^::ffff:(?=\d+\.)/i, '');
  if (!v.includes(':')) return v;
  const [head, tail] = v.split('::');
  const a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  const full = tail === undefined ? a : [...a, ...Array(8 - a.length - b.length).fill('0'), ...b];
  return `${full.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':')}::/64`;
}

// dipanggil di dalam transaksi; order yang sudah dibayar tidak dihitung
async function assertCanOrder(c, ip) {
  const maxPending = Number(process.env.ORDER_MAX_PENDING_PER_IP) || 3;
  const maxUnpaid = Number(process.env.ORDER_MAX_UNPAID_PER_HOUR) || 6;
  await c.query('SELECT pg_advisory_xact_lock(727003, hashtext($1))', [ip]);
  const { pending, unpaid } = (await c.query(
    `SELECT count(*) FILTER (WHERE status = 'PENDING')::int AS pending, count(*)::int AS unpaid
     FROM orders WHERE client_ip = $1 AND created_at > now() - interval '1 hour'
       AND (status = 'PENDING' OR (status = 'EXPIRED' AND gateway_invoice_id IS NOT NULL))`, [ip])).rows[0];
  if (pending >= maxPending) throw fail(429, 'Masih ada pesanan yang belum dibayar. Selesaikan dulu atau tunggu 12 menit.');
  if (unpaid >= maxUnpaid) throw fail(429, 'Terlalu banyak pesanan tidak dibayar. Coba lagi dalam 1 jam.');
}
module.exports = { ipKey, assertCanOrder };
