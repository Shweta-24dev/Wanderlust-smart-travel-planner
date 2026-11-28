import { Trip } from '../models/Trip.js';
import { BudgetTransaction } from '../models/BudgetTransaction.js';
import { Expense } from '../models/Expense.js';
import { Booking } from '../models/Booking.js';
import { PlannedItem } from '../models/PlannedItem.js';
import { atomic } from '../utils/atomic.js';
import { AppError } from '../utils/errors.js';
import { buildEstimate } from './recommendationService.js';

// The trip and its initial budget are created together, or not at all.
export async function createTrip({ ownerId, destination, budget }) {
  const estimate = buildEstimate({ destination });
  return atomic(async (session) => {
    const [trip] = await Trip.create([{ owner: ownerId, destination, estimate }], { session });
    try {
      await BudgetTransaction.create([{ trip: trip._id, type: 'initial', amount: budget }], { session });
    } catch (err) {
      if (!session) await Trip.deleteOne({ _id: trip._id }); // no transaction: undo by hand
      throw err;
    }
    return trip;
  });
}

export async function updateTrip(trip, { destination, preferences, alertThresholds, status }) {
  if (destination) trip.destination = destination;
  if (preferences) {
    for (const [key, value] of Object.entries(preferences)) {
      if (value === undefined) continue;
      trip.set(`preferences.${key}`, value === null ? undefined : value); // null clears the field
    }
    const { startDate, endDate } = trip.preferences || {};
    if (startDate && endDate && endDate < startDate) {
      throw new AppError(400, 'VALIDATION_ERROR', 'End date must be on or after the start date.', {
        'preferences.endDate': 'End date must be on or after the start date.',
      });
    }
  }
  if (alertThresholds) trip.set('alertThresholds', alertThresholds);
  if (status === 'active' && trip.status === 'planning') trip.status = 'active';

  if (destination || preferences) {
    trip.estimate = buildEstimate({ destination: trip.destination, preferences: trip.preferences });
    trip.markModified('estimate');
  }
  await trip.save();
  return trip;
}

export async function completeTrip(trip) {
  if (trip.status === 'completed') throw new AppError(409, 'ALREADY_COMPLETED', 'This trip is already completed.');
  trip.status = 'completed';
  trip.completedAt = new Date();
  await trip.save();
  return trip;
}

// Reopening always returns the trip to "active".
export async function reopenTrip(trip) {
  if (trip.status !== 'completed') throw new AppError(409, 'NOT_COMPLETED', 'Only completed trips can be reopened.');
  trip.status = 'active';
  trip.completedAt = undefined;
  trip.reopenCount = (trip.reopenCount || 0) + 1;
  trip.lastReopenedAt = new Date();
  await trip.save();
  return trip;
}

// MVP rule: only trips that are still being planned can be deleted.
export async function deleteTrip(trip) {
  if (trip.status !== 'planning') {
    throw new AppError(422, 'TRIP_NOT_DELETABLE', 'Only trips that are still in planning can be deleted.');
  }
  await atomic(async (session) => {
    const q = { trip: trip._id };
    await Expense.deleteMany(q, { session });
    await Booking.deleteMany(q, { session });
    await PlannedItem.deleteMany(q, { session });
    await BudgetTransaction.deleteMany(q, { session });
    await Trip.deleteOne({ _id: trip._id }, { session });
  });
}
