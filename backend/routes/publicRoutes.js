const router = require('express').Router();
const orders = require('../services/orderService');
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

module.exports = (db, config) => router
  .get('/packages', wrap(async (req, res) => res.json(await orders.catalog(db))))
  .post('/orders', wrap(async (req, res) => {
    const id = Number(req.body?.packageId);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'packageId wajib.' });
    res.status(201).json(await orders.createOrder(db, id, config.appBaseUrl, req.ip));
  }))
  .get('/orders/:referenceId', wrap(async (req, res) =>
    res.json(await orders.orderStatus(db, req.params.referenceId))));
