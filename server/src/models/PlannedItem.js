import './index.js';
import mongoose from 'mongoose';
const { Schema } = mongoose;

// "Selected", not "booked". A link click only sets linkClickedAt.
const plannedItemSchema = new Schema(
  {
    trip: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    category: {
      type: String,
      enum: ['travel', 'accommodation', 'food', 'local_transport', 'places', 'activities'],
      required: true,
    },
    title: { type: String, required: true, maxlength: 120 },
    provider: { type: String, required: true, maxlength: 60 },
    externalUrl: { type: String, required: true, maxlength: 500 },
    estimatedCost: Number, // paise, optional, always an estimate
    linkClickedAt: Date,
  },
  { timestamps: true }
);

export const PlannedItem = mongoose.model('PlannedItem', plannedItemSchema);
