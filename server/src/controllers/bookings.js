import { asyncHandler } from '../utils/errors.js';
import * as bookings from '../services/bookingService.js';
import { getSummary } from '../services/budgetService.js';

const reply = async (req, res, booking, status = 200) =>
  res.status(status).json({ booking, summary: await getSummary(req.trip) });

export const list = asyncHandler(async (req, res) => {
  res.json({ bookings: await bookings.listBookings(req.trip) });
});

export const listMine = asyncHandler(async (req, res) => {
  res.json({ bookings: await bookings.listUserBookings(req.user._id) });
});

export const create = asyncHandler(async (req, res) =>
  reply(req, res, await bookings.createBooking(req.trip, req.body), 201));

export const update = asyncHandler(async (req, res) =>
  reply(req, res, await bookings.updateBooking(req.trip, req.params.id, req.body)));

export const pay = asyncHandler(async (req, res) =>
  reply(req, res, await bookings.recordPayment(req.trip, req.params.id, req.body), 201));

export const removePayment = asyncHandler(async (req, res) =>
  reply(req, res, await bookings.removePayment(req.trip, req.params.id)));

export const cancel = asyncHandler(async (req, res) =>
  reply(req, res, await bookings.cancelBooking(req.trip, req.params.id, req.body)));
