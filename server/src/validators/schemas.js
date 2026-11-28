import { z } from 'zod';
import { toPaise } from '../utils/money.js';
import { EXPENSE_CATEGORIES } from '../models/Expense.js';
import { BOOKING_TYPES } from '../models/Booking.js';
import { isAllowedHost } from '../services/linkService.js';

// Rupees from the client -> integer paise on the server.
const rupees = z.coerce
  .number({ invalid_type_error: 'Enter a number' })
  .finite('Enter a number')
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use at most 2 decimal places')
  .refine((v) => Math.abs(v) <= 100000000, 'That amount is too large');
const positiveRupees = rupees.refine((v) => v > 0, 'Must be greater than 0').transform(toPaise);
const signedRupees = rupees.transform(toPaise);

const blankToUndefined = (v) => (v === '' || v === null ? undefined : v);
const optional = (schema) => z.preprocess(blankToUndefined, schema.optional());
const dateIn = z.coerce
  .date({ invalid_type_error: 'Enter a valid date' })
  .refine((d) => d.getFullYear() >= 2000 && d.getFullYear() <= new Date().getFullYear() + 5, 'Date looks wrong');
const clearableDate = z.preprocess((v) => (v === '' ? null : v), dateIn.nullable().optional());
const text = (max, label = 'This field') => z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

export const registerSchema = z.object({
  name: text(80, 'Name'),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters').max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
});

export const profileSchema = z.object({ name: text(80, 'Name') });

export const createTripSchema = z.object({
  destination: z.string().trim().min(2, 'Enter a destination').max(100, 'Destination is too long'),
  budget: positiveRupees,
});

export const updateTripSchema = z.object({
  destination: z.string().trim().min(2, 'Enter a destination').max(100).optional(),
  preferences: z
    .object({
      startDate: clearableDate,
      endDate: clearableDate,
      travellers: z.preprocess((v) => (v === '' ? null : v), z.coerce.number().int().min(1).max(50).nullable().optional()),
      accommodationTier: z.preprocess((v) => (v === '' ? null : v), z.enum(['budget', 'mid', 'premium']).nullable().optional()),
      interests: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
    })
    .optional(),
  alertThresholds: z
    .object({
      yellow: z.coerce.number().min(1).max(99),
      orange: z.coerce.number().min(1).max(99),
      red: z.coerce.number().min(1).max(100),
    })
    .refine((t) => t.yellow < t.orange && t.orange < t.red, 'Thresholds must increase: yellow < orange < red')
    .optional(),
  status: z.literal('active').optional(),
});

export const budgetTxSchema = z
  .object({
    type: z.enum(['increase', 'adjustment']),
    amount: signedRupees,
    reason: optional(z.string().trim().max(200)),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'increase' && v.amount <= 0) ctx.addIssue({ code: 'custom', path: ['amount'], message: 'An increase must be greater than 0' });
    if (v.type === 'adjustment' && v.amount === 0) ctx.addIssue({ code: 'custom', path: ['amount'], message: 'An adjustment cannot be 0' });
  });

export const createExpenseSchema = z.object({
  title: text(120, 'Title'),
  category: z.enum(EXPENSE_CATEGORIES, { errorMap: () => ({ message: 'Choose a category' }) }),
  amount: positiveRupees,
  date: dateIn,
  note: optional(z.string().trim().max(300)),
});

export const updateExpenseSchema = z
  .object({
    title: text(120, 'Title').optional(),
    category: z.enum(EXPENSE_CATEGORIES).optional(),
    amount: positiveRupees.optional(),
    date: dateIn.optional(),
    note: z.string().trim().max(300).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const refundSchema = z.object({
  amount: positiveRupees,
  date: dateIn.default(() => new Date()),
  note: optional(z.string().trim().max(300)),
});

export const createBookingSchema = z.object({
  type: z.enum(BOOKING_TYPES, { errorMap: () => ({ message: 'Choose a booking type' }) }),
  provider: text(60, 'Provider'),
  title: text(120, 'Title'),
  amount: optional(positiveRupees),
  travelDate: optional(dateIn),
  providerBookingId: optional(z.string().trim().max(80)),
  externalUrl: optional(z.string().trim().url().startsWith('https://', 'Use an https link').max(500)),
});

export const updateBookingSchema = z
  .object({
    title: text(120, 'Title').optional(),
    amount: positiveRupees.optional(),
    travelDate: dateIn.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const paymentSchema = z.object({
  amount: positiveRupees,
  paidAt: dateIn.default(() => new Date()),
});

export const cancelBookingSchema = z.object({
  outcome: z.enum(['refunded', 'non_refundable']).optional(),
  refundAmount: optional(positiveRupees),
  refundDate: optional(dateIn),
});

export const plannedItemSchema = z.object({
  category: z.enum(['travel', 'accommodation', 'food', 'local_transport', 'places', 'activities']),
  title: text(120, 'Title'),
  provider: text(60, 'Provider'),
  externalUrl: z
    .string()
    .url()
    .startsWith('https://', 'Use an https link')
    .refine(isAllowedHost, 'That provider link is not supported'),
  estimatedCost: optional(positiveRupees),
});
