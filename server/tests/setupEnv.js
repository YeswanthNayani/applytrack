// Runs once before every test file (see "jest.setupFiles" in package.json).
require('dotenv').config();

if (!process.env.MONGO_URI) {
  throw new Error('MONGO_URI is not set. Create server/.env first (copy .env.example).');
}

// SAFETY: tests delete data, so they must never run on your real database.
// We keep the same cluster and credentials but switch to a separate database called "applytrack_test".
const url = new URL(process.env.MONGO_URI);
url.pathname = '/applytrack_test';
process.env.MONGO_URI = url.toString();

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';
// Jest sets NODE_ENV=test itself, which also turns off request logging and the auth rate limiter.
