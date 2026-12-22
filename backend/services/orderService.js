const crypto = require('node:crypto');
const { tx } = require('../db/tx');
const { fail } = require('./errors');
const vouchers = require('./voucherService');
const limits = require('./orderLimitService');
const packages = require('./packageService');
const payments = require('./payment/paymentManager');

const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
// null jika konfigurasi biaya belum lengkap
function estimate(price, gateway, c) {
  if (!payments.FEE_KEYS[gateway]?.every((k) => typeof c?.[k] === 'number')) return null;
  let total;
  if (gateway === 'poketo') {
    const base = clamp(price * (c.persentase_dasar / 100), c.min_fee, c.max_fee);
    total = price <= 100000 ? price + base + c.fixed_fee_lte_100k
      : (price + base) / (1 - c.percent_fee_gt_100k / 100);
  } else {
    const net = price <= 100000 ? c.processing_fee_lte_100k
      : price * (c.percent_gt_100k / 100) + c.processing_fee_gt_100k;
    total = price + Math.round(net * (1 + c.ppn_percent / 100));
  }
  total = Math.round(total);
  return { fee: total - price, total };
}

function newReferenceId(now = new Date()) {
  const day = new Date(now.getTime() + 7 * 3600e3).toISOString().slice(0, 10).replaceAll('-', ''); // WIB
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return `ONKNET-${day}-${Array.from({ length: 8 }, () => abc[crypto.randomInt(36)]).join('')}`;
}

async function catalog(db) {
  await vouchers.releaseExpiredReservations(db);
  const s = await payments.getSettings(db);
  const gw = s.active_gateway, cfg = gw && s[`${gw}_config_json`];
  return (await packages.listActiveWithStock(db)).map((p) => {
    const est = estimate(packages.effectivePrice(p), gw, cfg);
    return { id: p.id, name: p.name, price: p.price, is_promo: p.is_promo, promo_label: p.promo_label,
      promo_price: p.promo_price, stock: p.stock,
      unavailable: !gw || !est || packages.effectivePrice(p) < payments.minAmount(gw), fee: cfg?.show_fee ? est?.fee ?? null : null };
  });
}

async function createOrder(db, packageId, baseUrl, clientIp) {
  const ip = limits.ipKey(clientIp);
  await vouchers.releaseExpiredReservations(db);
  const gw = payments.gatewayFor(await payments.getSettings(db));
  const order = await tx(db, async (c) => {
    const p = (await c.query('SELECT * FROM packages WHERE id = $1 AND is_active', [packageId])).rows[0];
    if (!p) throw fail(404, 'Paket tidak tersedia.');
    const price = packages.effectivePrice(p), est = estimate(price, gw.gateway, gw.config);
    if (!est) throw fail(503, 'Biaya gateway belum dikonfigurasi.');
    if (price < gw.adapter.MIN_AMOUNT) throw fail(422, `Minimum ${gw.gateway}: Rp ${gw.adapter.MIN_AMOUNT}.`);
    await limits.assertCanOrder(c, ip);
    const row = (await c.query(
      `INSERT INTO orders (reference_id, package_id, paket_name, base_price, fee_amount,
         total_amount, payment_gateway, gateway_mode, client_ip)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [newReferenceId(), p.id, p.name, price, est.fee, est.total, gw.gateway, gw.mode, ip])).rows[0];
    await vouchers.reserve(c, p.id, row.id);
    return row;
  });
  try {
    const inv = await gw.adapter.createInvoice(gw.creds, {
      referenceId: order.reference_id, amount: order.base_price, title: order.paket_name,
      returnUrl: `${baseUrl}/order/${order.reference_id}`,
    });
    if (!inv.paymentUrl) throw fail(502, 'Gateway tidak mengembalikan paymentUrl.');
    await db.query('UPDATE orders SET gateway_invoice_id = $2 WHERE id = $1', [order.id, inv.invoiceId]);
    return { referenceId: order.reference_id, paymentUrl: inv.paymentUrl };
  } catch (e) {
    await db.query(`UPDATE vouchers SET status = 'READY', reserved_until = NULL, sold_to_order_id = NULL
      WHERE sold_to_order_id = $1 AND status = 'RESERVED'`, [order.id]);
    await db.query(`UPDATE orders SET status = 'EXPIRED' WHERE id = $1 AND status = 'PENDING'`, [order.id]);
    throw e;
  }
}

// idempoten: baris order dikunci, hanya PENDING/EXPIRED yang bisa berubah
async function settlePayment(db, referenceId, gateway, result) {
  await vouchers.releaseExpiredReservations(db);
  return tx(db, async (c) => {
    const o = (await c.query('SELECT * FROM orders WHERE reference_id = $1 AND payment_gateway = $2 FOR UPDATE',
      [referenceId, gateway])).rows[0];
    if (!o || !result.paid || !['PENDING', 'EXPIRED'].includes(o.status)) return o?.status;
    if (!(result.amount >= o.base_price)) throw fail(400, 'Nominal tidak cocok.');
    let status = 'NEEDS_MANUAL_REVIEW';
    if (o.status === 'PENDING') {
      const sold = await c.query(`UPDATE vouchers SET status = 'SOLD', reserved_until = NULL
        WHERE sold_to_order_id = $1 AND status = 'RESERVED'`, [o.id]);
      if (sold.rowCount) status = 'PAID';
    }
    const total = result.total || o.total_amount;
    await c.query(`UPDATE orders SET status = $2, paid_at = now(), total_amount = $3, fee_amount = $4
      WHERE id = $1`, [o.id, status, total, Math.max(total - o.base_price, 0)]);
    return status;
  });
}

const lastCheck = new Map();
const find = async (db, ref) => (await db.query('SELECT * FROM orders WHERE reference_id = $1', [ref])).rows[0];
async function orderStatus(db, referenceId) {
  let o = await find(db, referenceId);
  if (!o) throw fail(404, 'Order tidak ditemukan.');
  // EXPIRED ikut dicek: pembayaran telat yang webhooknya terlewat harus terdeteksi
  if (['PENDING', 'EXPIRED'].includes(o.status) && o.gateway_invoice_id && Date.now() - (lastCheck.get(o.id) || 0) > 10000) {
    lastCheck.set(o.id, Date.now());
    if (lastCheck.size > 1000) lastCheck.clear();
    try {
      const gw = payments.gatewayFor(await payments.getSettings(db), o.payment_gateway, o.gateway_mode);
      const result = await gw.adapter.checkStatus(gw.creds, o);
      if (result.paid && result.reference === referenceId) await settlePayment(db, referenceId, o.payment_gateway, result);
    } catch (e) {
      console.error('Cek status gagal:', e.message);
    }
  }
  await vouchers.releaseExpiredReservations(db);
  o = await find(db, referenceId);
  const out = { referenceId, paket: o.paket_name, status: o.status, total: o.total_amount, createdAt: o.created_at,
    secondsLeft: Math.max(0, Math.round(600 - (Date.now() - new Date(o.created_at).getTime()) / 1000)) };
  if (o.resolution) out.resolution = o.resolution;
  if (['EXPIRED', 'NEEDS_MANUAL_REVIEW'].includes(o.status)) out.waAdmin = (await payments.getSettings(db)).wa_admin;
  if (o.status === 'PAID') {
    out.voucher = (await db.query(
      `SELECT username, password FROM vouchers WHERE sold_to_order_id = $1 AND status = 'SOLD'`, [o.id])).rows[0];
  }
  return out;
}

async function dashboard(db) {
  await vouchers.releaseExpiredReservations(db);
  const s = await payments.getSettings(db);
  const q = async (sql) => (await db.query(sql)).rows;
  return {
    sandboxBanner: !!s.active_gateway && s[`${s.active_gateway}_mode`] === 'sandbox',
    summary: await q('SELECT status, payment_gateway, count(*)::int AS jumlah FROM orders GROUP BY 1, 2'),
    review: await q(`SELECT o.reference_id, o.paket_name, o.total_amount, o.payment_gateway,
      (SELECT count(*)::int FROM vouchers v WHERE v.package_id = o.package_id AND v.status = 'READY') AS ready
      FROM orders o WHERE o.status = 'NEEDS_MANUAL_REVIEW' AND o.resolved_at IS NULL ORDER BY o.id`),
    recent: await q('SELECT reference_id, paket_name, status, payment_gateway, total_amount, created_at FROM orders ORDER BY id DESC LIMIT 50'),
    stock: await q('SELECT package_id, status, count(*)::int AS jumlah FROM vouchers GROUP BY 1, 2'),
  };
}
module.exports = { estimate, newReferenceId, catalog, createOrder, settlePayment, orderStatus, dashboard };
