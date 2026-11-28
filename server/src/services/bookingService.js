import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { Expense } from '../models/Expense.js';
import { Trip } from '../models/Trip.js';
import { atomic } from '../utils/atomic.js';
import { AppError, notFound } from '../utils/errors.js';
import { assertObjectId } from '../middleware/trip.js';
import { createRefundRecord } from './expenseService.js';

const CATEGORY_FOR = {
  flight: 'travel', train: 'travel', bus: 'travel',
  stay: 'accommodation', activity: 'activities', transport: 'local_transport', other: 'misc',
};

export const createBooking = (trip, data) =>
  Booking.create({ ...data, trip: trip._id, status: 'confirmed', confirmationSource: 'user_reported' });

export const listBookings = (trip) => Booking.find({ trip: trip._id }).sort({ createdAt: -1 });

export async function listUserBookings(userId) {
  const trips = await Trip.find({ owner: userId }).select('destination status');
  const byId = new Map(trips.map((t) => [String(t._id), t]));
  const bookings = await Booking.find({ trip: { $in: trips.map((t) => t._id) } }).sort({ createdAt: -1 });
  return bookings.map((b) => ({
    ...b.toJSON(),
    tripInfo: { id: String(b.trip), destination: byId.get(String(b.trip))?.destination, status: byId.get(String(b.trip))?.status },
  }));
}

async function findBooking(trip, id) {
  assertObjectId(id, 'Booking');
  const booking = await Booking.findOne({ _id: id, trip: trip._id });
  if (!booking) throw notFound('Booking');
  return booking;
}

export async function updateBooking(trip, id, patch) {
  const booking = await findBooking(trip, id);
  if (booking.status === 'cancelled') throw new AppError(422, 'BOOKING_CANCELLED', 'A cancelled booking cannot be edited.');
  const paid = booking.payment?.amount ?? 0;
  if (patch.amount !== undefined && patch.amount < paid) {
    throw new AppError(422, 'AMOUNT_BELOW_PAID', 'The booking amount cannot be lower than what is already paid.', {
      amount: 'Lower than the amount already paid.',
    });
  }
  booking.set(patch);
  await booking.save();
  return booking;
}

async function explainPaymentFailure(trip, bookingId, amount) {
  const b = await Booking.findOne({ _id: bookingId, trip: trip._id });
  if (!b) return notFound('Booking');
  if (b.status === 'cancelled') return new AppError(422, 'BOOKING_CANCELLED', 'This booking is cancelled, so a payment cannot be recorded.');
  if (b.payment?.amount) return new AppError(409, 'ALREADY_PAID', 'A payment is already recorded for this booking.');
  if (Number.isFinite(b.amount) && amount > b.amount) {
    return new AppError(400, 'VALIDATION_ERROR', 'The payment cannot be more than the booking amount.', {
      amount: 'More than the booking amount. Edit the booking amount first if fees were added.',
    });
  }
  return new AppError(409, 'CONFLICT', 'The payment could not be recorded. Please refresh and try again.');
}

// Claims the booking atomically (no payment yet, not cancelled, amount not exceeded),
// then creates exactly one expense. Two simultaneous requests cannot both succeed.
export async function recordPayment(trip, bookingId, { amount, paidAt }) {
  assertObjectId(bookingId, 'Booking');
  const expenseId = new mongoose.Types.ObjectId();
  await atomic(async (session) => {
    const booking = await Booking.findOneAndUpdate(
      {
        _id: bookingId, trip: trip._id, status: 'confirmed',
        'payment.amount': { $exists: false },
        $or: [{ amount: null }, { amount: { $gte: amount } }],
      },
      { $set: { payment: { amount, paidAt, expense: expenseId } } },
      { new: true, session }
    );
    if (!booking) throw await explainPaymentFailure(trip, bookingId, amount);
    try {
      await Expense.create(
        [{
          _id: expenseId, trip: trip._id, booking: booking._id, kind: 'expense',
          title: booking.title, category: CATEGORY_FOR[booking.type], amount, date: paidAt,
          source: 'booking_reported', note: `Payment for booking with ${booking.provider}`,
        }],
        { session }
      );
    } catch (err) {
      if (!session) await Booking.updateOne({ _id: booking._id }, { $unset: { payment: 1 } });
      throw err;
    }
  });
  return Booking.findById(bookingId);
}

// Removing a payment voids its expense and frees the booking to record a payment again.
export async function removePayment(trip, bookingId) {
  const booking = await findBooking(trip, bookingId);
  if (booking.status === 'cancelled') throw new AppError(422, 'BOOKING_CANCELLED', 'This booking is cancelled.');
  if (!booking.payment?.amount) throw new AppError(422, 'NO_PAYMENT', 'This booking has no recorded payment.');
  await atomic(async (session) => {
    await Expense.updateOne({ _id: booking.payment.expense }, { status: 'void' }, { session });
    await Booking.updateOne({ _id: booking._id }, { $unset: { payment: 1 } }, { session });
  });
  return Booking.findById(booking._id);
}

// Cancelling never erases spending. A paid booking must say whether the money came back.
export async function cancelBooking(trip, bookingId, { outcome, refundAmount, refundDate }) {
  const booking = await findBooking(trip, bookingId);
  if (booking.status === 'cancelled') throw new AppError(409, 'ALREADY_CANCELLED', 'This booking is already cancelled.');

  const paid = booking.payment?.amount ?? 0;
  let finalOutcome = 'no_payment';
  let original = null;
  let refund = 0;

  if (paid > 0) {
    if (!outcome) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Choose whether the payment was refunded.', {
        outcome: 'Choose refunded or non-refundable.',
      });
    }
    finalOutcome = outcome;
    original = await Expense.findOne({ _id: booking.payment.expense, kind: 'expense', status: 'active' });
    if (!original) throw new AppError(422, 'PAYMENT_RECORD_MISSING', 'The payment record for this booking is missing.');
    if (outcome === 'refunded') {
      refund = refundAmount ?? paid;
      if (refund > original.amount) {
        throw new AppError(400, 'VALIDATION_ERROR', 'A refund cannot be more than the amount paid.', {
          refundAmount: 'More than the amount paid.',
        });
      }
    }
  }

  await atomic(async (session) => {
    const claimed = await Booking.findOneAndUpdate(
      { _id: booking._id, status: 'confirmed' },
      { $set: { status: 'cancelled', 'cancellation.cancelledAt': new Date(), 'cancellation.outcome': finalOutcome } },
      { new: true, session }
    );
    if (!claimed) throw new AppError(409, 'ALREADY_CANCELLED', 'This booking is already cancelled.');
    if (finalOutcome === 'refunded') {
      try {
        const rec = await createRefundRecord(original, { amount: refund, date: refundDate, note: 'Booking cancelled' }, session);
        await Booking.updateOne({ _id: booking._id }, { $set: { 'cancellation.refund': rec._id } }, { session });
      } catch (err) {
        if (!session) {
          await Booking.updateOne(
            { _id: booking._id },
            { $set: { status: 'confirmed' }, $unset: { cancellation: 1 } }
          );
        }
        throw err;
      }
    }
  });
  return Booking.findById(booking._id);
}
