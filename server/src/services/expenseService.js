import { Expense, EXPENSE_CATEGORIES } from '../models/Expense.js';
import { atomic } from '../utils/atomic.js';
import { AppError, notFound } from '../utils/errors.js';
import { assertObjectId } from '../middleware/trip.js';

const LINKED = 'This expense is a booking payment. Change it from the Bookings tab.';

export async function createExpense(trip, data) {
  return Expense.create({ ...data, trip: trip._id, kind: 'expense', source: 'manual' });
}

export async function listExpenses(trip, query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(query.limit, 10) || 100));
  const filter = { trip: trip._id, kind: 'expense' };
  if (query.status !== 'all') filter.status = 'active';
  if (EXPENSE_CATEGORIES.includes(query.category)) filter.category = query.category;
  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;
  if ((from && !Number.isNaN(+from)) || (to && !Number.isNaN(+to))) {
    filter.date = {};
    if (from && !Number.isNaN(+from)) filter.date.$gte = from;
    if (to && !Number.isNaN(+to)) filter.date.$lte = to;
  }

  const [items, total] = await Promise.all([
    Expense.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Expense.countDocuments(filter),
  ]);
  const refunds = await Expense.find({
    trip: trip._id, kind: 'refund', status: 'active', refundOf: { $in: items.map((i) => i._id) },
  });
  const refundBy = new Map(refunds.map((r) => [String(r.refundOf), r]));
  return {
    items: items.map((i) => ({ ...i.toJSON(), refund: refundBy.get(String(i._id))?.toJSON() ?? null })),
    total, page, limit,
  };
}

async function findActive(trip, id, kind) {
  assertObjectId(id, 'Expense');
  const filter = { _id: id, trip: trip._id, status: 'active' };
  if (kind) filter.kind = kind;
  const doc = await Expense.findOne(filter);
  if (!doc) throw notFound('Expense');
  return doc;
}

export async function updateExpense(trip, id, patch) {
  const expense = await findActive(trip, id, 'expense');
  if (expense.booking) throw new AppError(422, 'EXPENSE_LINKED_TO_BOOKING', LINKED);
  const refund = await Expense.findOne({ refundOf: expense._id, kind: 'refund', status: 'active' });
  if (patch.amount !== undefined && refund && patch.amount < refund.amount) {
    throw new AppError(422, 'AMOUNT_BELOW_REFUND', 'The amount cannot be lower than what was already refunded.', {
      amount: 'Lower than the refunded amount.',
    });
  }
  return atomic(async (session) => {
    expense.set(patch);
    await expense.save({ session });
    if (patch.category && refund) {
      refund.category = patch.category; // a refund always shares its original's category
      await refund.save({ session });
    }
    return expense;
  });
}

// Voiding an expense also voids its refund, so net spending never goes negative.
export async function voidExpense(trip, id) {
  const record = await findActive(trip, id);
  if (record.kind === 'expense' && record.booking) throw new AppError(422, 'EXPENSE_LINKED_TO_BOOKING', LINKED);
  await atomic(async (session) => {
    record.status = 'void';
    await record.save({ session });
    if (record.kind === 'expense') {
      await Expense.updateMany(
        { refundOf: record._id, kind: 'refund', status: 'active' },
        { status: 'void' },
        { session }
      );
    }
  });
  return record;
}

export async function createRefundRecord(original, { amount, date, note }, session = null) {
  if (amount > original.amount) {
    throw new AppError(400, 'VALIDATION_ERROR', 'A refund cannot be more than the original amount.', {
      amount: 'More than the original amount.',
    });
  }
  const [refund] = await Expense.create(
    [{
      trip: original.trip, kind: 'refund', refundOf: original._id,
      category: original.category, title: `Refund: ${original.title}`,
      amount, date: date ?? new Date(), note, source: original.source,
    }],
    { session }
  );
  return refund;
}

export async function refundExpense(trip, id, data) {
  const original = await findActive(trip, id, 'expense');
  if (original.booking) {
    throw new AppError(422, 'USE_BOOKING_CANCEL', 'Refunds for booking payments are recorded by cancelling the booking.');
  }
  return createRefundRecord(original, data); // a second refund hits the unique index -> 409
}
