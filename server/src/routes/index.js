import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import { loadOwnedTrip, requireEditable } from '../middleware/trip.js';
import { validate } from '../middleware/validate.js';
import * as S from '../validators/schemas.js';
import * as auth from '../controllers/auth.js';
import * as trips from '../controllers/trips.js';
import * as budget from '../controllers/budget.js';
import * as expenses from '../controllers/expenses.js';
import * as bookings from '../controllers/bookings.js';
import * as plan from '../controllers/plan.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please wait a few minutes and try again.' } },
});

/* ---------- Auth ---------- */
router.post('/auth/register', authLimiter, validate(S.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(S.loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', requireAuth, auth.me);
router.patch('/auth/me', requireAuth, validate(S.profileSchema), auth.updateMe);

/* ---------- Trips (collection) ---------- */
router.post('/trips', requireAuth, validate(S.createTripSchema), trips.createTrip);
router.get('/trips', requireAuth, trips.listTrips);
router.get('/bookings', requireAuth, bookings.listMine); // My Bookings across all trips

/* ---------- Everything under one trip: authenticated, owned, then scoped ---------- */
const trip = Router({ mergeParams: true });

trip.get('/', trips.getTrip);
trip.patch('/', requireEditable, validate(S.updateTripSchema), trips.updateTrip);
trip.delete('/', trips.deleteTrip); // service only allows trips in planning
trip.post('/complete', trips.completeTrip);
trip.post('/reopen', trips.reopenTrip);

// Budget
trip.get('/budget', budget.getBudget);
trip.get('/budget/transactions', budget.listTransactions);
trip.post('/budget/transactions', requireEditable, validate(S.budgetTxSchema), budget.addTransaction);

// Expenses
trip.get('/expenses', expenses.list);
trip.post('/expenses', requireEditable, validate(S.createExpenseSchema), expenses.create);
trip.patch('/expenses/:id', requireEditable, validate(S.updateExpenseSchema), expenses.update);
trip.post('/expenses/:id/void', requireEditable, expenses.voidOne);
trip.post('/expenses/:id/refund', requireEditable, validate(S.refundSchema), expenses.refund);

// Bookings
trip.get('/bookings', bookings.list);
trip.post('/bookings', requireEditable, validate(S.createBookingSchema), bookings.create);
trip.patch('/bookings/:id', requireEditable, validate(S.updateBookingSchema), bookings.update);
trip.post('/bookings/:id/payment', requireEditable, validate(S.paymentSchema), bookings.pay);
trip.delete('/bookings/:id/payment', requireEditable, bookings.removePayment);
trip.post('/bookings/:id/cancel', requireEditable, validate(S.cancelBookingSchema), bookings.cancel);

// Planning
trip.get('/recommendations', plan.recommendations);
trip.get('/estimate', plan.estimate);
trip.get('/report', plan.report);
trip.get('/planned-items', plan.listPlanned);
trip.post('/planned-items', requireEditable, validate(S.plannedItemSchema), plan.createPlanned);
trip.delete('/planned-items/:id', requireEditable, plan.deletePlanned);
trip.post('/planned-items/:id/click', plan.markClicked);

router.use('/trips/:tripId', requireAuth, loadOwnedTrip, trip);

export default router;
