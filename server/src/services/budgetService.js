// The only place financial totals are calculated. Controllers never do maths.
import { BudgetTransaction } from '../models/BudgetTransaction.js';
import { Expense } from '../models/Expense.js';
import { Booking } from '../models/Booking.js';
import { computeSummary } from '../utils/budgetMath.js';
import { AppError } from '../utils/errors.js';
import { compareEstimate } from './recommendationService.js';

const thresholdsOf = (trip) => {
  const t = trip.alertThresholds;
  return t ? { yellow: t.yellow, orange: t.orange, red: t.red } : undefined;
};

export async function getSummary(trip) {
  const q = { trip: trip._id };
  const [budgetTxs, expenses, bookings] = await Promise.all([
    BudgetTransaction.find(q).lean(),
    Expense.find(q).lean(),
    Booking.find(q).lean(),
  ]);
  return computeSummary({ budgetTxs, expenses, bookings, thresholds: thresholdsOf(trip) });
}

// One round of queries for many trips (used by My Trips and My Budget).
export async function getSummariesForTrips(trips) {
  if (!trips.length) return [];
  const ids = trips.map((t) => t._id);
  const q = { trip: { $in: ids } };
  const [txs, exps, bks] = await Promise.all([
    BudgetTransaction.find(q).lean(),
    Expense.find(q).lean(),
    Booking.find(q).lean(),
  ]);
  const group = (list) => {
    const m = new Map();
    for (const x of list) {
      const k = String(x.trip);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(x);
    }
    return m;
  };
  const gTx = group(txs), gEx = group(exps), gBk = group(bks);
  return trips.map((t) => {
    const k = String(t._id);
    return computeSummary({
      budgetTxs: gTx.get(k) || [],
      expenses: gEx.get(k) || [],
      bookings: gBk.get(k) || [],
      thresholds: thresholdsOf(t),
    });
  });
}

export const listBudgetTransactions = (trip) =>
  BudgetTransaction.find({ trip: trip._id }).sort({ createdAt: 1 });

export async function addBudgetTransaction(trip, { type, amount, reason }) {
  const { allocated } = await getSummary(trip);
  if (allocated + amount <= 0) {
    throw new AppError(422, 'BUDGET_NOT_POSITIVE', 'The total budget must stay above 0.', {
      amount: 'This would bring the total budget to 0 or below.',
    });
  }
  return BudgetTransaction.create({ trip: trip._id, type, amount, reason });
}

export async function getEstimateWithComparison(trip) {
  const { allocated } = await getSummary(trip);
  return { estimate: trip.estimate ?? null, comparison: compareEstimate(trip.estimate, allocated) };
}

export async function getReport(trip) {
  const q = { trip: trip._id };
  const [summary, budgetTransactions, expenses, bookings] = await Promise.all([
    getSummary(trip),
    BudgetTransaction.find(q).sort({ createdAt: 1 }),
    Expense.find(q).sort({ date: 1, createdAt: 1 }),
    Booking.find(q).sort({ createdAt: 1 }),
  ]);
  return {
    trip,
    summary,
    budgetTransactions,
    expenses, // every record, including voided ones, so the history stays explainable
    bookings,
    estimate: trip.estimate ?? null,
    notes: [
      'This report only includes records saved in Wanderlust. Spending that was never recorded is not shown.',
      'Estimated costs are planning figures, not live prices.',
    ],
    generatedAt: new Date(),
  };
}
