const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'T7', name: 'Tea', hsn: '0902', price: 50, stock, reserved };
}

function line({ id, sku, name, hsn, price }, qty) {
  return { id, sku, name, hsn, price, qty };
}

function check(p, qty) {
  return inventory.check([p], [line(p, qty)]).ok;
}

test('accepts the last unit', () => {
  assert.equal(check(product(1, 0), 1), true);
});

test('rejects two when one is sellable', () => {
  assert.equal(check(product(1, 0), 2), false);
});

test('CURRENT BEHAVIOUR: check accepts zero', () => {
  assert.equal(check(product(1, 0), 0), true);
});

test('accepts the last unreserved unit', () => {
  const p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(check(p, 2), false);
  assert.equal(check(p, 1), true);
});

test('cancellation restores physical stock', () => {
  const p = product(6, 3);
  const order = { id: 12, status: 'pending', paymentMode: 'cash', items: [line(p, 2)] };
  const db = { products: [p], orders: [order] };
  const counts = () => [p.stock, p.reserved];

  assert.deepEqual(counts(), [6, 3]);
  inventory.reserve(db.products, order.items);
  assert.deepEqual(counts(), [4, 3]);
  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.deepEqual(counts(), [6, 3]);
});

test('accepts exactly three and restores them once', () => {
  const p = product(6, 3);
  const order = { id: 13, status: 'pending', paymentMode: 'cash', items: [line(p, 3)] };
  const db = { products: [p], orders: [order] };

  assert.equal(check(p, 3), true);
  inventory.reserve(db.products, order.items);
  assert.deepEqual([p.stock, p.reserved], [3, 3]);
  assert.equal(check(p, 1), false);
  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.deepEqual([p.stock, p.reserved], [6, 3]);
  assert.equal(orders.cancel(db, order.id).ok, false);
  assert.deepEqual([p.stock, p.reserved], [6, 3]);
});

test('limits repeated lines to sellable stock', () => {
  const p = product(6, 3);
  assert.equal(inventory.check([p], [line(p, 2), line(p, 2)]).ok, false);
  assert.equal(inventory.check([p], [line(p, 2), line(p, 1)]).ok, true);
});
