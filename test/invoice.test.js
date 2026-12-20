const test = require('node:test');
const assert = require('node:assert').strict;
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const mixed = [
  { name: 'Rice', price: 100, qty: 2, hsn: '1006', gstRate: null },
  { name: 'Ghee', price: 400, qty: 1, hsn: '0405', gstRate: null }
];
const tea = { name: 'Tea', price: 280, qty: 2, hsn: '0902', gstRate: 18 };
const capped = [{ ...tea, qty: 8 }];

function check(items, coupon, expected, billedTotal) {
  const bill = pricing.computeTotals(items, coupon);
  const figures = invoice.computeInvoiceFigures({ items, coupon });
  assert.equal(bill.total, billedTotal);
  const { subtotal, discount, tax, cgst, sgst, total, rows } = figures;
  assert.deepEqual({ subtotal, discount, tax, cgst, sgst, total,
    lines: rows.map(row => [row.hsn, row.gstPercent, row.lineTax])
  }, expected);
}

test('#1001 uses 5% and 12% HSN slabs', () => {
  check(mixed, null, {
    subtotal: 600, discount: 0, tax: 58, cgst: 29, sgst: 29, total: 658,
    lines: [['1006', 5, 10], ['0405', 12, 48]]
  }, 658);
});

test('#1002 applies SAVE10 before GST', () => {
  check([tea], 'SAVE10', {
    subtotal: 560, discount: 56, tax: 90.72, cgst: 45.36, sgst: 45.36, total: 594.72,
    lines: [['0902', 18, 90.72]]
  }, 594.72);
});

test('#1004 honours the SAVE10 cap', () => {
  check(capped, 'SAVE10', {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2,
    lines: [['0902', 18, 376.2]]
  }, 2466.2);
});

test('#1008 charges 18% without a coupon', () => {
  check([tea, { name: 'Coffee', price: 100, qty: 1, hsn: '0901', gstRate: 18 }], null, {
    subtotal: 660, discount: 0, tax: 118.8, cgst: 59.4, sgst: 59.4, total: 778.8,
    lines: [['0902', 18, 100.8], ['0901', 18, 18]]
  }, 778.8);
});

test('Mixed GST matches checkout after capped SAVE10', () => {
  const items = [
    { ...mixed[0], price: 560, gstRate: 0.05 },
    { ...mixed[1], price: 1120 }
  ];
  const coupon = 'SAVE10';
  const bill = pricing.computeTotals(items, coupon);
  const figures = invoice.computeInvoiceFigures({ items, coupon });
  for (const key of ['subtotal', 'discount', 'tax', 'cgst', 'sgst', 'total']) {
    assert.equal(figures[key], bill[key], key);
  }
  assert.deepEqual(
    figures.rows.map(row => [row.hsn, row.gstPercent, row.line, row.lineTax]),
    bill.lines.map(line => [line.hsn, line.gstPercent, line.gross, line.tax])
  );
});
