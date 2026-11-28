# Wanderlust

Smart travel planning and budget management. Enter a destination and an approximate budget, get an
estimate and provider links, record real bookings and expenses, and watch the remaining budget.

**Stack:** MongoDB, Express, React (TypeScript, Vite), Node.js, Tailwind CSS, Leaflet/OpenStreetMap.

## Quick start

Requirements: Node 18+ and a MongoDB database (local or Atlas).

```bash
npm run install:all
cp server/.env.example server/.env      # then edit MONGODB_URI and JWT_SECRET
npm run dev                             # API on :5000, web app on :5173
```

Open http://localhost:5173.

Run the budget unit tests (no database needed): `npm test`.

### Transactions

Creating a trip, recording a booking payment, cancelling a booking, and deleting a trip each write to
several collections. With `USE_TRANSACTIONS=true` they run in a MongoDB transaction. This needs a replica
set. Atlas always has one. For local MongoDB, start `mongod --replSet rs0` and run `rs.initiate()` once.

With `USE_TRANSACTIONS=false` (the default for easy local setup) each service undoes its own partial
writes if a step fails. Use `true` in production.

### Production

```bash
npm run build
NODE_ENV=production JWT_SECRET=<long random value> MONGODB_URI=<uri> USE_TRANSACTIONS=true npm start
```

The server then serves the built React app from `client/dist`. Never commit `.env`.

## Project layout

```
server/src
  config/        env, database connection
  models/        User, Trip, BudgetTransaction, Expense, Booking, PlannedItem
  middleware/    auth, loadOwnedTrip, requireEditable, validate, error handler
  validators/    zod schemas (rupees in, integer paise out)
  services/      budgetService (ALL money maths), tripService, expenseService,
                 bookingService, recommendationService, linkService
  controllers/   thin request/response handlers
  routes/        one file, every endpoint
  utils/         budgetMath (pure, unit-tested), atomic, money, errors
server/tests     budgetMath.test.js
client/src
  pages/         Explore, Auth, MyTrips, MyBudget, MyBookings, Profile,
                 TripLayout, TripPlan, TripBudget, TripBookings, TripReport
  components/    Layout, ui (BudgetMeter and shared pieces), DestinationMap
```

## Rules the code enforces

| Rule | Where |
|---|---|
| Money is integer paise; rupees only at the edges | `utils/money.js`, `validators/schemas.js` |
| `allocated = initial + increases + adjustments` | `utils/budgetMath.js` |
| `actual = spent - refunded`, `remaining = allocated - actual` | `utils/budgetMath.js` |
| `unpaid = max(0, booking amount - paid)`, `projected = remaining - unpaid` | `utils/budgetMath.js` |
| Totals are derived from records, never stored | `services/budgetService.js` |
| A refund counts only while its original expense is active | `utils/budgetMath.js`, `expenseService.voidExpense` |
| Trip and initial budget are created together | `tripService.createTrip` |
| One expense per booking payment (atomic claim + unique index, 409 on duplicates) | `bookingService.recordPayment`, `models/Expense.js` |
| Cancelling never erases spending | `bookingService.cancelBooking` |
| Completed trips are read-only; reopening always returns to "active" | `requireEditable`, `tripService.reopenTrip` |
| Only trips in planning can be deleted (cascade) | `tripService.deleteTrip` |
| Another user's trip returns 404 | `middleware/trip.js` |
| A link click never creates a booking or expense | `controllers/plan.js` |
| Estimates carry basis, assumptions and timestamp, and are labelled | `recommendationService.js`, UI |

## API (all under `/api/v1`, cookie auth)

```
POST   /auth/register | /auth/login | /auth/logout      GET/PATCH /auth/me
POST   /trips          GET /trips[?status=]             GET /bookings   (all my bookings)

GET    /trips/:tripId                 PATCH (preferences, thresholds, status: active)   DELETE (planning only)
POST   /trips/:tripId/complete        POST /trips/:tripId/reopen
GET    /trips/:tripId/budget          GET/POST /trips/:tripId/budget/transactions
GET    /trips/:tripId/expenses        POST    PATCH /:id    POST /:id/void    POST /:id/refund
GET    /trips/:tripId/bookings        POST    PATCH /:id    POST /:id/payment    DELETE /:id/payment    POST /:id/cancel
GET    /trips/:tripId/recommendations GET /estimate    GET /report
GET/POST /trips/:tripId/planned-items   DELETE /:id   POST /:id/click
```

Errors always look like `{ "error": { "code", "message", "fields?" } }`.
Statuses: 400 validation, 401 signed out, 404 not found or not yours, 409 duplicate, 422 rule violation, 429 rate limited.

## Honest limits

- **Estimates are placeholders.** `server/src/data/destinationProfiles.json` holds rough planning figures I
  wrote for six destinations plus a general default. Replace them with numbers you have researched before
  showing this to real users. They are always shown as estimates, never as live prices.
- **Booking links are search pages.** Providers control their URL formats, so nothing is preselected.
  There is no provider integration yet, so every booking is user-reported. The `confirmationSource` and
  `providerBookingId` fields are ready for a real integration later.
- **One payment and one refund per booking/expense** in this MVP. Add a Payment collection when you need more.
- **The map** centres on the destination using OpenStreetMap's Nominatim. Attraction markers are not included yet.
- This was written without running it against a live database or a browser. Run `npm test`, then try the
  flows in the checklist below before trusting it.

## Test checklist

Create a trip with only destination and budget; refresh and confirm it persists; open another user's
trip ID (expect not found); add expenses and check remaining after each; increase the budget; report a
booking, record a part payment, check "booked, not yet paid"; try recording the payment twice (expect a
conflict message); refund an expense; cancel a paid booking both ways; complete, try to edit (blocked),
reopen; delete a planning trip; check the layout on a phone-sized screen.

## Verification status

The automated budget and API tests have been run, and the
application has undergone manual authentication, trip,
booking, expense, and frontend preview checks.

External database connectivity and production deployment
should be verified separately.
