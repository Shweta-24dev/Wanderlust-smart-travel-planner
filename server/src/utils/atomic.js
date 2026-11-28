import mongoose from 'mongoose';
import { env } from '../config/env.js';

/**
 * Runs fn(session) inside a MongoDB transaction when USE_TRANSACTIONS=true.
 * Without a replica set, fn(null) runs without a transaction, so services add
 * their own compensation for the few multi-step writes.
 */
export async function atomic(fn) {
  if (!env.useTransactions) return fn(null);
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
