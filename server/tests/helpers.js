const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Application = require('../src/models/Application');

// Connect to the test database and refuse to continue if it is not clearly a test database.
const connectTestDb = async () => {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 15000 });
  if (!mongoose.connection.name.endsWith('_test')) {
    const name = mongoose.connection.name;
    await mongoose.disconnect();
    throw new Error(`Refusing to run tests on database "${name}" (name must end with _test)`);
  }
};

const disconnectTestDb = () => mongoose.disconnect();

const clearDb = () => Promise.all([User.deleteMany({}), Application.deleteMany({})]);

let counter = 0;

// Registers a fresh user through the real API and returns what a test needs.
const registerUser = async (overrides = {}) => {
  counter += 1;
  const credentials = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'secret123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(credentials);
  if (res.status !== 201) {
    throw new Error(`registerUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { id: res.body.data.user._id, token: res.body.data.token, credentials };
};

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

// Creates an application through the real API; returns the created document (JSON).
const createApplication = async (token, body = {}) => {
  const res = await request(app)
    .post('/api/applications')
    .set(authHeader(token))
    .send({ company: 'Acme', role: 'Developer', ...body });
  if (res.status !== 201) {
    throw new Error(`createApplication failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data;
};

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

module.exports = {
  app,
  request,
  connectTestDb,
  disconnectTestDb,
  clearDb,
  registerUser,
  authHeader,
  createApplication,
  daysFromNow,
  User,
  Application,
};
