
import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

test('connects only to the dedicated test database', async () => {
  assert.equal(process.env.NODE_ENV, 'test');
  assert.equal(process.env.USE_TRANSACTIONS, 'false');

  const uri = process.env.MONGODB_URI;
  assert.ok(uri, 'MONGODB_URI must be set');

  const parsedUri = new URL(uri);
  const databaseName = parsedUri.pathname.replace(/^\/+/, '');

  assert.equal(databaseName, 'wanderlust_test_db');

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });

    assert.equal(
      mongoose.connection.name,
      'wanderlust_test_db',
      'Connected to an unexpected database'
    );
  } finally {
    await mongoose.disconnect();
  }
});
