const router = require('express').Router();
const auth = require('../middlewares/authMiddleware');
const packages = require('../services/packageService');
const vouchers = require('../services/voucherService');
const orders = require('../services/orderService');
const review = require('../services/reviewService');
const payments = require('../services/payment/paymentManager');
const send = (fn) => (req, res, next) => fn(req).then((out) => res.json(out)).catch(next);

module.exports = (db) => router
  .post('/login', auth.login)
  .post('/logout', auth.logout)
  .use(auth.requireAdmin)
  .get('/dashboard', send(() => orders.dashboard(db)))
  .post('/orders/:referenceId/give-voucher', send((req) => review.giveVoucher(db, req.params.referenceId)))
  .post('/orders/:referenceId/resolve', send((req) =>
    review.resolve(db, req.params.referenceId, req.body?.resolution)))
  .get('/packages', send(() => packages.list(db)))
  .post('/packages', send((req) => packages.create(db, req.body || {})))
  .patch('/packages/:id(\\d+)', send((req) => packages.update(db, req.params.id, req.body || {})))
  .post('/stock', send((req) =>
    vouchers.addBulk(db, Number(req.body?.packageId), req.body?.text || '', req.body?.mode)))
  .get('/settings', send(async () => payments.masked(await payments.getSettings(db))))
  .put('/settings', send((req) => payments.saveSettings(db, req.body || {})));
