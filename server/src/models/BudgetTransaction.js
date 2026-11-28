import './index.js';
import mongoose from 'mongoose';
const { Schema } = mongoose;

// Append-only ledger of the allocated budget. Never edited.
const budgetTxSchema = new Schema(
  {
    trip: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    type: { type: String, enum: ['initial', 'increase', 'adjustment'], required: true },
    amount: { type: Number, required: true }, // paise. adjustment may be negative
    reason: { type: String, maxlength: 200 },
  },
  { timestamps: true }
);

// Exactly one initial budget per trip.
budgetTxSchema.index(
  { trip: 1, type: 1 },
  { unique: true, partialFilterExpression: { type: 'initial' } }
);

export const BudgetTransaction = mongoose.model('BudgetTransaction', budgetTxSchema);
