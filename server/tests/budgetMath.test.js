import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSummary, alertLevel } from '../src/utils/budgetMath.js';

const R = (rupees) => rupees * 100;
const exp = (id, category, rupees, extra = {}) => ({ _id: id, kind: 'expense', status: 'active', category, amount: R(rupees), ...extra });

test('spec example: 70,000 + 5,000 - 35,000 = 40,000 remaining', () => {
  const s = computeSummary({
    budgetTxs: [{ type: 'initial', amount: R(70000) }, { type: 'increase', amount: R(5000) }],
    expenses: [exp('a', 'travel', 18000), exp('b', 'accommodation', 12000), exp('c', 'food', 2000), exp('d', 'local_transport', 3000)],
  });
  assert.equal(s.allocated, R(75000));
  assert.equal(s.actual, R(35000));
  assert.equal(s.remaining, R(40000));
});

test('saving another expense does not subtract earlier ones again', () => {
  const base = { budgetTxs: [{ type: 'initial', amount: R(10000) }] };
  const one = computeSummary({ ...base, expenses: [exp('a', 'food', 1000)] });
  const two = computeSummary({ ...base, expenses: [exp('a', 'food', 1000), exp('b', 'food', 500)] });
  assert.equal(one.remaining, R(9000));
  assert.equal(two.remaining, R(8500));
});

test('partial payment: unpaid commitment is amount minus paid', () => {
  const s = computeSummary({
    budgetTxs: [{ type: 'initial', amount: R(70000) }],
    expenses: [exp('pay', 'accommodation', 3000, { booking: 'h' }), exp('o', 'food', 5000)],
    bookings: [{ status: 'confirmed', amount: R(10000), payment: { amount: R(3000) } }],
  });
  assert.equal(s.actual, R(8000));
  assert.equal(s.remaining, R(62000));
  assert.equal(s.unpaidCommitments, R(7000));
  assert.equal(s.projectedRemaining, R(55000));
});

test('refund reduces net spending and is not a budget increase', () => {
  const s = computeSummary({
    budgetTxs: [{ type: 'initial', amount: R(20000) }],
    expenses: [exp('a', 'travel', 8000), { _id: 'r', kind: 'refund', status: 'active', category: 'travel', refundOf: 'a', amount: R(3000) }],
  });
  assert.equal(s.actual, R(5000));
  assert.equal(s.allocated, R(20000));
  assert.equal(s.byCategory.travel, R(5000));
});

test('refund is ignored when its original expense is voided', () => {
  const s = computeSummary({
    budgetTxs: [{ type: 'initial', amount: R(20000) }],
    expenses: [
      { ...exp('a', 'travel', 8000), status: 'void' },
      { _id: 'r', kind: 'refund', status: 'active', category: 'travel', refundOf: 'a', amount: R(3000) },
    ],
  });
  assert.equal(s.actual, 0);
});

test('cancelled bookings and unknown amounts are not unpaid commitments', () => {
  const s = computeSummary({
    budgetTxs: [{ type: 'initial', amount: R(1000) }],
    bookings: [{ status: 'cancelled', amount: R(500) }, { status: 'confirmed' }],
  });
  assert.equal(s.unpaidCommitments, 0);
  assert.equal(s.unknownAmountBookings, 1);
});

test('zero or missing budget never divides by zero', () => {
  const s = computeSummary({ expenses: [exp('a', 'food', 100)] });
  assert.equal(s.percentUsed, null);
  assert.equal(s.alertLevel, 'unknown');
  assert.ok(Number.isFinite(s.remaining));
});

test('alert thresholds', () => {
  assert.equal(alertLevel(10), 'green');
  assert.equal(alertLevel(50), 'yellow');
  assert.equal(alertLevel(75), 'orange');
  assert.equal(alertLevel(90), 'red');
  assert.equal(alertLevel(120), 'red');
  assert.equal(alertLevel(60, { yellow: 70 }), 'green');
});
