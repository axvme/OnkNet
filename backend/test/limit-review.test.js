const test = require('node:test');
const assert = require('node:assert');
const limits = require('../services/orderLimitService');
const review = require('../services/reviewService');

// database tiruan: menguji keputusan, bukan SQL
const fake = (answer) => {
  const c = { query: async (sql) => answer(sql), release() {} };
  return { ...c, connect: async () => c };
};
const order = (extra) => ({ id: 1, package_id: 1, status: 'NEEDS_MANUAL_REVIEW', resolved_at: null, ...extra });

test('kunci IP', () => {
  assert.equal(limits.ipKey('::ffff:10.0.0.1'), '10.0.0.1');
  assert.equal(limits.ipKey('2001:db8:1:2:aaaa::1'), '2001:db8:1:2::/64');
});
test('batas order', async () => {
  const db = (pending, unpaid) => fake(() => ({ rows: [{ pending, unpaid }] }));
  await limits.assertCanOrder(db(2, 5), 'x');
  await assert.rejects(limits.assertCanOrder(db(3, 3), 'x'), { status: 429 });
  await assert.rejects(limits.assertCanOrder(db(0, 6), 'x'), { status: 429 });
});
test('berikan voucher', async () => {
  const db = (o, stock) => fake((sql) => (sql.startsWith('SELECT') ? { rows: [o] } : { rowCount: stock }));
  assert.equal((await review.giveVoucher(db(order(), 1), 'r')).status, 'PAID');
  await assert.rejects(review.giveVoucher(db(order(), 0), 'r'), { status: 409 });
  await assert.rejects(review.giveVoucher(db(order({ resolved_at: new Date() }), 1), 'r'), { status: 409 });
  await assert.rejects(review.giveVoucher(db(order({ status: 'PAID' }), 1), 'r'), { status: 409 });
});
