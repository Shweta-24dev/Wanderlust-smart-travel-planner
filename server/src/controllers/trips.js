import { Trip } from '../models/Trip.js';
import { asyncHandler } from '../utils/errors.js';
import * as tripService from '../services/tripService.js';
import { getSummary, getSummariesForTrips } from '../services/budgetService.js';

export const createTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.createTrip({ ownerId: req.user._id, ...req.body });
  res.status(201).json({ trip, summary: await getSummary(trip) });
});

export const listTrips = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (['planning', 'active', 'completed'].includes(req.query.status)) filter.status = req.query.status;
  const trips = await Trip.find(filter).sort({ createdAt: -1 }).limit(100);
  const summaries = await getSummariesForTrips(trips);
  res.json({ trips: trips.map((t, i) => ({ ...t.toJSON(), summary: summaries[i] })) });
});

export const getTrip = asyncHandler(async (req, res) => {
  res.json({ trip: req.trip, summary: await getSummary(req.trip) });
});

export const updateTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.updateTrip(req.trip, req.body);
  res.json({ trip, summary: await getSummary(trip) });
});

export const completeTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.completeTrip(req.trip);
  res.json({ trip, summary: await getSummary(trip) });
});

export const reopenTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.reopenTrip(req.trip);
  res.json({ trip, summary: await getSummary(trip) });
});

export const deleteTrip = asyncHandler(async (req, res) => {
  await tripService.deleteTrip(req.trip);
  res.json({ ok: true });
});
