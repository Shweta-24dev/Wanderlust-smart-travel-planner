import { PlannedItem } from '../models/PlannedItem.js';
import { AppError, asyncHandler, notFound } from '../utils/errors.js';
import { assertObjectId } from '../middleware/trip.js';
import { getRecommendations } from '../services/recommendationService.js';
import { getEstimateWithComparison, getReport } from '../services/budgetService.js';

const CATEGORIES = ['travel', 'accommodation', 'food', 'local_transport', 'places', 'activities'];

export const recommendations = asyncHandler(async (req, res) => {
  const category = CATEGORIES.includes(req.query.category) ? req.query.category : undefined;
  res.json({
    destination: req.trip.destination,
    cards: getRecommendations(req.trip.destination, category),
    categoryEstimates: req.trip.estimate?.byCategory ?? {},
    isEstimate: true,
    note: 'Links open provider search pages. Opening a link does not book anything, and prices are checked on the provider site.',
  });
});

export const estimate = asyncHandler(async (req, res) => {
  res.json(await getEstimateWithComparison(req.trip));
});

export const report = asyncHandler(async (req, res) => {
  res.json(await getReport(req.trip));
});

export const listPlanned = asyncHandler(async (req, res) => {
  res.json({ items: await PlannedItem.find({ trip: req.trip._id }).sort({ createdAt: -1 }) });
});

export const createPlanned = asyncHandler(async (req, res) => {
  const count = await PlannedItem.countDocuments({ trip: req.trip._id });
  if (count >= 100) throw new AppError(422, 'LIMIT_REACHED', 'You have saved the maximum number of options for this trip.');
  const item = await PlannedItem.create({ ...req.body, trip: req.trip._id });
  res.status(201).json({ item });
});

export const deletePlanned = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'Saved option');
  const item = await PlannedItem.findOneAndDelete({ _id: req.params.id, trip: req.trip._id });
  if (!item) throw notFound('Saved option');
  res.json({ ok: true });
});

// A click only records that the link was opened. It never creates a booking or an expense.
export const markClicked = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'Saved option');
  const item = await PlannedItem.findOneAndUpdate(
    { _id: req.params.id, trip: req.trip._id },
    { linkClickedAt: new Date() },
    { new: true }
  );
  if (!item) throw notFound('Saved option');
  res.json({ item });
});
