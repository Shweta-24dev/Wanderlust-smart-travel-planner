
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (!server) return;

  const closed = new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });

  server.closeAllConnections?.();
  await closed;
});

async function request(path, options = {}) {
  return fetch(`${baseUrl}${path}`, options);
}

test('health endpoint responds successfully', async () => {
  const response = await request('/api/health');

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test('protected profile endpoint rejects unauthenticated requests', async () => {
  const response = await request('/api/v1/auth/me');

  assert.equal(response.status, 401);
});

test('trip list rejects unauthenticated requests', async () => {
  const response = await request('/api/v1/trips');

  assert.equal(response.status, 401);
});

test('trip expenses reject unauthenticated requests', async () => {
  const response = await request('/api/v1/trips/test-trip-id/expenses');

  assert.equal(response.status, 401);
});

test('registration rejects an invalid email', async () => {
  const response = await request('/api/v1/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'API Test User',
      email: 'not-an-email',
      password: 'ValidPass123!',
    }),
  });

  assert.equal(response.status, 400);

  const body = await response.json();
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});
