const crypto = require('node:crypto');
const { safeEqual } = require('../cryptoService');
const { fail } = require('../errors');
const BASE = 'https://poketo.id/api/v1';
const MIN_AMOUNT = 10000; // batas minimum tagihan Poketo

async function call(path, creds, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: { Authorization: `Bearer ${creds.secretKey}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw fail(502, `Poketo ${res.status}: ${body.error?.code || 'error'}`);
  return body.data;
}
const normalize = (d) => ({
  paid: d.status === 'paid', reference: d.referenceId, amount: d.amount, total: d.totalAmount,
});

async function createInvoice(creds, { referenceId, amount, title, returnUrl }) {
  const d = await call('/invoices', creds, { method: 'POST', body: JSON.stringify({
    referenceId, amount, title, expiresInMinutes: 10,
    ...(returnUrl.startsWith('https://') && { redirectUrl: returnUrl }),
  }) });
  return { invoiceId: d.id, paymentUrl: d.paymentUrl };
}
const checkStatus = async (creds, order) =>
  normalize(await call(`/invoices/${encodeURIComponent(order.gateway_invoice_id)}`, creds));

function verifyWebhook(creds, rawBody, headers, now = Date.now()) {
  const p = Object.fromEntries(String(headers['poketo-signature'] || '').split(',').map((s) => s.split('=')));
  if (!p.t || !p.v1 || Math.abs(now / 1000 - Number(p.t)) > 300) return false;
  const expected = crypto.createHmac('sha256', creds.webhookSecret)
    .update(`${p.t}.`).update(rawBody).digest('hex');
  return safeEqual(p.v1, expected);
}
const referenceOf = (body) => body?.data?.referenceId;
const parseWebhook = (body) => ({ ...normalize(body.data || {}), paid: body.type === 'invoice.paid' });
module.exports = { MIN_AMOUNT, createInvoice, checkStatus, verifyWebhook, referenceOf, parseWebhook };
