const express = require('express');
const orders = require('../services/orderService');
const payments = require('../services/payment/paymentManager');

module.exports = (db) => {
  const router = express.Router();
  router.use(express.raw({ type: '*/*', limit: '100kb' }));
  for (const name of ['poketo', 'doku']) {
    const adapter = require(`../services/payment/${name}Adapter`);
    router.post(`/${name}`, async (req, res, next) => {
      try {
        let body;
        try { body = JSON.parse(req.body); } catch { return res.sendStatus(401); }
        const ref = adapter.referenceOf(body);
        const order = (await db.query('SELECT gateway_mode FROM orders WHERE reference_id = $1 AND payment_gateway = $2',
          [ref || '', name])).rows[0];
        // isi body hanya dipakai memilih mode; dipercaya setelah signature lolos
        let gw;
        try { gw = payments.gatewayFor(await payments.getSettings(db), name, order?.gateway_mode); }
        catch (e) { if (e.status === 503) return res.sendStatus(401); throw e; }
        if (!adapter.verifyWebhook(gw.creds, req.body, req.headers)) return res.sendStatus(401);
        if (order) await orders.settlePayment(db, ref, name, adapter.parseWebhook(body));
        res.sendStatus(200);
      } catch (e) {
        next(e); // non-2xx agar gateway mengirim ulang
      }
    });
  }
  return router;
};
