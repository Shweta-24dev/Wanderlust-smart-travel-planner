import mongoose from 'mongoose';
import { env } from './env.js';
import { User } from '../models/User.js';
import { Trip } from '../models/Trip.js';
import { BudgetTransaction } from '../models/BudgetTransaction.js';
import { Expense } from '../models/Expense.js';
import { Booking } from '../models/Booking.js';
import { PlannedItem } from '../models/PlannedItem.js';

export async function connectDb() {
  await mongoose.connect(env.mongoUri);
  const models = [User, Trip, BudgetTransaction, Expense, Booking, PlannedItem];
  // syncIndexes makes the real indexes match the schema (schema edits are not applied automatically).
  await Promise.all(models.map((m) => (env.isProd ? m.init() : m.syncIndexes())));
  console.log('MongoDB connected');
}
