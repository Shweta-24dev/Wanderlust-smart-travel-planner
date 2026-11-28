import './index.js';
import mongoose from 'mongoose';
const { Schema } = mongoose;

const tripSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    destination: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['planning', 'active', 'completed'], default: 'planning' },

    // Optional refinements. Never required to create a trip.
    preferences: {
      startDate: Date,
      endDate: Date,
      travellers: { type: Number, min: 1, max: 50 },
      accommodationTier: { type: String, enum: ['budget', 'mid', 'premium'] },
      interests: [String],
    },

    alertThresholds: {
      yellow: { type: Number, default: 50 },
      orange: { type: Number, default: 75 },
      red: { type: Number, default: 90 },
    },

    // Labelled snapshot: { total, byCategory, basis, assumptions, isEstimate, generatedAt, ... }
    estimate: Schema.Types.Mixed,

    completedAt: Date,
    reopenCount: { type: Number, default: 0 },
    lastReopenedAt: Date,
  },
  { timestamps: true }
);

tripSchema.index({ owner: 1, status: 1, createdAt: -1 });

export const Trip = mongoose.model('Trip', tripSchema);
