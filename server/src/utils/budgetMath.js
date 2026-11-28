// Pure financial maths. No database or framework imports, so it is easy to unit test.
// Everything is in integer paise.

export const EXPENSE_CATEGORIES = [
  'travel', 'accommodation', 'food', 'local_transport', 'activities', 'shopping', 'misc',
];

export function alertLevel(percentUsed, thresholds = {}) {
  const t = { yellow: 50, orange: 75, red: 90, ...thresholds };
  if (percentUsed === null || percentUsed === undefined || Number.isNaN(percentUsed)) return 'unknown';
  if (percentUsed >= 100 || percentUsed >= t.red) return 'red';
  if (percentUsed >= t.orange) return 'orange';
  if (percentUsed >= t.yellow) return 'yellow';
  return 'green';
}

const num = (v) => (Number.isFinite(v) ? v : 0);
const total = (list) => list.reduce((s, x) => s + num(x.amount), 0);

/**
 * allocated  = initial + increases + adjustments
 * actual     = spent - refunded            (net, active records only)
 * remaining  = allocated - actual
 * unpaid     = sum over confirmed bookings of max(0, amount - paid)
 * projected  = remaining - unpaid
 */
export function computeSummary({ budgetTxs = [], expenses = [], bookings = [], thresholds } = {}) {
  const initial = total(budgetTxs.filter((t) => t.type === 'initial'));
  const increases = total(budgetTxs.filter((t) => t.type === 'increase'));
  const adjustments = total(budgetTxs.filter((t) => t.type === 'adjustment'));
  const allocated = initial + increases + adjustments;

  const active = expenses.filter((e) => e.status === 'active');
  const spentList = active.filter((e) => e.kind === 'expense');
  const activeIds = new Set(spentList.map((e) => String(e._id)));
  // A refund only counts while its original expense is active.
  const refundList = active.filter((e) => e.kind === 'refund' && activeIds.has(String(e.refundOf)));

  const spent = total(spentList);
  const refunded = total(refundList);
  const actual = spent - refunded;
  const remaining = allocated - actual;

  const byCategory = {};
  for (const c of EXPENSE_CATEGORIES) {
    byCategory[c] =
      total(spentList.filter((e) => e.category === c)) - total(refundList.filter((e) => e.category === c));
  }

  let unpaidCommitments = 0;
  let unknownAmountBookings = 0;
  for (const b of bookings.filter((x) => x.status === 'confirmed')) {
    if (Number.isFinite(b.amount)) {
      unpaidCommitments += Math.max(0, b.amount - num(b.payment?.amount));
    } else {
      unknownAmountBookings += 1;
    }
  }

  const percentUsed = allocated > 0 ? (actual / allocated) * 100 : null;

  return {
    initial, increases, adjustments, allocated,
    spent, refunded, actual, remaining,
    unpaidCommitments, projectedRemaining: remaining - unpaidCommitments,
    unknownAmountBookings,
    percentUsed,
    alertLevel: alertLevel(percentUsed, thresholds),
    overBudget: remaining < 0,
    byCategory,
  };
}
