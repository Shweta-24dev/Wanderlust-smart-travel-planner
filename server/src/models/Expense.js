import './index.js';
import mongoose from 'mongoose';
const { Schema } = mongoose;

export const EXPENSE_CATEGORIES = [
  'travel', 'accommodation', 'food', 'local_transport', 'activities', 'shopping', 'misc',
];

const expenseSchema = new Schema(
  {
    trip: { type: Schema.Types.ObjectId, ref: 'Trip', required: true },
    kind: { type: String, enum: ['expense', 'refund'], default: 'expense' },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
    amount: { type: Number, required: true, min: 1 }, // paise, always positive; `kind` sets direction
    date: { type: Date, required: true },
    note: { type: String, maxlength: 300 },
    refundOf: { type: Schema.Types.ObjectId, ref: 'Expense' },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    source: { type: String, enum: ['manual', 'booking_integration', 'booking_reported'], default: 'manual' },
    status: { type: String, enum: ['active', 'void'], default: 'active' },
  },
  { timestamps: true }
);

expenseSchema.index({ trip: 1, date: -1 });
// One active expense per booking payment.
expenseSchema.index(
  { booking: 1 },
  { unique: true, partialFilterExpression: { kind: 'expense', status: 'active', booking: { $type: 'objectId' } } }
);
// One active refund per expense (MVP).
expenseSchema.index(
  { refundOf: 1 },
  { unique: true, partialFilterExpression: { kind: 'refund', status: 'active' } }
);

export const Expense = mongoose.model('Expense', expenseSchema);
