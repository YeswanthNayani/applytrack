const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const {
  app,
  request,
  connectTestDb,
  disconnectTestDb,
  clearDb,
  registerUser,
  authHeader,
  User,
} = require('./helpers');

beforeAll(connectTestDb);
beforeEach(clearDb);
afterAll(disconnectTestDb);

const validBody = { name: 'Yeswanth', email: 'yash@example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  test('creates a user and returns a token without exposing the password', async () => {
    const res = await request(app).post('/api/auth/register').send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ name: 'Yeswanth', email: 'yash@example.com' });
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('stores a bcrypt hash, never the plain password', async () => {
    await request(app).post('/api/auth/register').send(validBody);

    const stored = await User.findOne({ email: validBody.email }).select('+password');
    expect(stored.password).not.toBe(validBody.password);
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });

  test('trims and lowercases the email, so login works with any casing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, email: '  Mixed@Example.COM ' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('mixed@example.com');

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'MIXED@example.com', password: validBody.password });
    expect(login.status).toBe(200);
  });

  test('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(validBody);
    const res = await request(app).post('/api/auth/register').send(validBody);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
    expect(await User.countDocuments()).toBe(1);
  });

  test('returns field-level errors for an empty body', async () => {
    const res = await request(app).post('/api/auth/register').send({});

    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field).sort();
    expect(fields).toEqual(['email', 'name', 'password']);
  });

  test('rejects an invalid email and a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Yash', email: 'not-an-email', password: '123' });

    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
    expect(await User.countDocuments()).toBe(0);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validBody);
  });

  test('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validBody.email, password: validBody.password });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('wrong password and unknown email give the same 401 message', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: validBody.email, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'secret123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });

  test('requires email and password', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  test('returns the current user for a valid token', async () => {
    const { token, credentials } = await registerUser();
    const res = await request(app).get('/api/auth/me').set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(credentials.email);
  });

  test('rejects an expired token', async () => {
    const { id } = await registerUser();
    const expired = jwt.sign({ id }, env.jwtSecret, { expiresIn: -10 });

    const res = await request(app).get('/api/auth/me').set(authHeader(expired));
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid or expired/i);
  });

  test('rejects a token signed with a different secret', async () => {
    const { id } = await registerUser();
    const forged = jwt.sign({ id }, 'some-other-secret');

    const res = await request(app).get('/api/auth/me').set(authHeader(forged));
    expect(res.status).toBe(401);
  });

  test('rejects a valid token whose user was deleted', async () => {
    const { id, token } = await registerUser();
    await User.findByIdAndDelete(id);

    const res = await request(app).get('/api/auth/me').set(authHeader(token));
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/no longer exists/i);
  });

  test('rejects a token for an id that never existed', async () => {
    const ghost = jwt.sign({ id: new mongoose.Types.ObjectId().toString() }, env.jwtSecret);
    const res = await request(app).get('/api/auth/me').set(authHeader(ghost));
    expect(res.status).toBe(401);
  });
});
