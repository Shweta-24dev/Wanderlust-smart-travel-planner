import './index.js';
import mongoose from 'mongoose';
const { Schema } = mongoose;

export const BOOKING_TYPES = ['flight', 'train', 'bus', 'stay', 'activity', 'transport', 'other'];

const bookingSchema = new Schema(
  {
    trip: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    type: { type: String, enum: BOOKING_TYPES, required: true },
    provider: { type: String, required: true, trim: true, maxlength: 60 },
    providerBookingId: { type: String, trim: true, maxlength: 80 },
    externalUrl: { type: String, maxlength: 500 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    travelDate: Date,
    amount: Number, // total booking price in paise; may be unknown
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    confirmationSource: { type: String, enum: ['user_reported', 'integration'], required: true },

    // MVP: one recorded payment per booking. It may be less than `amount`.
    payment: {
      amount: Number,
      paidAt: Date,
      expense: { type: Schema.Types.ObjectId, ref: 'Expense' },
    },

    cancellation: {
      cancelledAt: Date,
      outcome: { type: String, enum: ['no_payment', 'refunded', 'non_refundable'] },
      refund: { type: Schema.Types.ObjectId, ref: 'Expense' },
    },
  },
  { timestamps: true }
);

// Only enforced when a provider supplies a real booking id (a plain unique index would
// collide on every booking that has none).
bookingSchema.index(
  { provider: 1, providerBookingId: 1 },
  { unique: true, partialFilterExpression: { providerBookingId: { $type: 'string' } } }
);

export const Booking = mongoose.model('Booking', bookingSchema);
