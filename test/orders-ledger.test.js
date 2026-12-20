const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

const march = '15/03/2022';
const january = '30/01/2022';
const december = '28/12/2021';

function history(filters) {
  const db = { orders: [december, march, january].map(date => ({ date })) };
  return orders.list(db, filters).map(order => order.date);
}

test('default order', () => {
  assert.deepEqual(history(), [march, january, december]);
});

test('picker range', () => {
  assert.deepEqual(history({ from: '2022-01-30', to: '2022-03-15' }), [march, january]);
});

test('date keys', () => {
  for (const value of [march, '2022-03-15']) {
    assert.equal(dates.normalizeDateKey(value), '2022-03-15');
  }
});

test('fiscal rollover', () => {
  assert.equal(dates.getFiscalYear('31/03/2023'), 'FY22-23');
  assert.equal(dates.getFiscalYear('2023-04-01'), 'FY23-24');
});

function account() {
  return {
    customers: [{ id: 1, totalBilled: 2432.01, totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 1
  };
}

function checkPayment(amount, total, balance, recorded) {
  const db = account();
  const result = ledger.recordSettlement(db, 1, amount);
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, total);
  assert.equal(db.customers[0].balance, balance);
  assert.equal(db.settlements[0].amount, recorded);
}

test('numeric payment', () => {
  checkPayment(500, 1700, 732.01, 500);
});

test('string payment', () => {
  checkPayment('500', 1700, 732.01, 500);
});

for (const amount of [0, -1, 'abc', Infinity, true, [500]]) {
  test('reject ' + (amount === Infinity ? 'Infinity' : JSON.stringify(amount)), () => {
    const db = account();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, account());
  });
}

test('January picker includes only January', () => {
  assert.deepEqual(history({ from: '2022-01-01', to: '2022-01-31' }), [january]);
});

test('same date puts the higher order id first', () => {
  const db = { orders: [{ id: 1, date: march }, { id: 2, date: march }] };
  assert.deepEqual(orders.list(db).map(order => order.id), [2, 1]);
});
