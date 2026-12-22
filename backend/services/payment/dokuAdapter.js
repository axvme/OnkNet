const crypto = require('node:crypto');
const { safeEqual } = require('../cryptoService');
const { fail } = require('../errors');
const BASE = { sandbox: 'https://api-sandbox.doku.com', production: 'https://api.doku.com' };

function sign(creds, { requestId, timestamp, target, body }) {
  let text = `Client-Id:${creds.clientId}\nRequest-Id:${requestId}\n`
    + `Request-Timestamp:${timestamp}\nRequest-Target:${target}`;
  if (body !== undefined) text += `\nDigest:${crypto.createHash('sha256').update(body).digest('base64')}`;
  return `HMACSHA256=${crypto.createHmac('sha256', creds.secretKey).update(text).digest('base64')}`;
}
async function call(creds, target, body) {
  const requestId = crypto.randomUUID();
  const timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const res = await fetch(BASE[creds.mode] + target, {
    method: body ? 'POST' : 'GET', body, signal: AbortSignal.timeout(10000),
    headers: {
      'Client-Id': creds.clientId, 'Request-Id': requestId, 'Request-Timestamp': timestamp,
      'Content-Type': 'application/json',
      Signature: sign(creds, { requestId, timestamp, target, body }),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw fail(502, `DOKU ${res.status}`);
  return json;
}
const parseWebhook = (b) => ({
  paid: b.transaction?.status === 'SUCCESS', reference: b.order?.invoice_number,
  amount: Number(b.order?.amount), total: Number(b.order?.amount),
});
async function createInvoice(creds, { referenceId, amount, returnUrl }) {
  const json = await call(creds, '/checkout/v1/payment', JSON.stringify({
    order: { amount, invoice_number: referenceId, callback_url: returnUrl },
    payment: { payment_due_date: 10, payment_method_types: ['QRIS'] },
  }));
  return { invoiceId: referenceId, paymentUrl: json.response?.payment?.url };
}
const checkStatus = async (creds, order) =>
  parseWebhook(await call(creds, `/orders/v1/status/${order.reference_id}`));
function verifyWebhook(creds, rawBody, headers) {
  if (headers['client-id'] !== creds.clientId) return false;
  const expected = sign(creds, {
    requestId: headers['request-id'], timestamp: headers['request-timestamp'],
    target: '/api/webhooks/doku', body: rawBody,
  });
  return safeEqual(headers.signature || '', expected);
}
const referenceOf = (b) => b?.order?.invoice_number;
module.exports = { MIN_AMOUNT: 1, sign, createInvoice, checkStatus, verifyWebhook, referenceOf, parseWebhook };
