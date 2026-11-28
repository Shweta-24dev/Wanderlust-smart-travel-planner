import mongoose from 'mongoose';
import { Trip } from '../models/Trip.js';
import { AppError, asyncHandler, notFound } from '../utils/errors.js';

// Returns 404 (not 403) for trips the user does not own, so existence is not leaked.
export const loadOwnedTrip = asyncHandler(async (req, _res, next) => {
  const { tripId } = req.params;
  if (!mongoose.isValidObjectId(tripId)) throw notFound('Trip');
  const trip = await Trip.findOne({ _id: tripId, owner: req.user._id });
  if (!trip) throw notFound('Trip');
  req.trip = trip;
  next();
});

export function requireEditable(req, _res, next) {
  if (req.trip.status === 'completed') {
    throw new AppError(422, 'TRIP_COMPLETED', 'This trip is completed. Reopen it to make changes.');
  }
  next();
}

export function assertObjectId(id, what = 'Resource') {
  if (!mongoose.isValidObjectId(id)) throw notFound(what);
}
