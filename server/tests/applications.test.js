const mongoose = require('mongoose');
const {
  app,
  request,
  connectTestDb,
  disconnectTestDb,
  clearDb,
  registerUser,
  authHeader,
  createApplication,
  daysFromNow,
  Application,
} = require('./helpers');

let alice; // the user whose data we test
let bob; // a second user, used to prove data isolation

beforeAll(async () => {
  await connectTestDb();
  await clearDb();
  alice = await registerUser({ name: 'Alice' });
  bob = await registerUser({ name: 'Bob' });
});
beforeEach(() => Application.deleteMany({}));
afterAll(disconnectTestDb);

const get = (path, token = alice.token) => request(app).get(path).set(authHeader(token));
const post = (path, body, token = alice.token) => request(app).post(path).set(authHeader(token)).send(body);
const patch = (path, body, token = alice.token) => request(app).patch(path).set(authHeader(token)).send(body);
const del = (path, token = alice.token) => request(app).delete(path).set(authHeader(token));

describe('POST /api/applications', () => {
  test('creates an application owned by the logged-in user, with defaults', async () => {
    const res = await post('/api/applications', { company: '  Acme  ', role: 'Junior Developer' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      company: 'Acme', // trimmed
      role: 'Junior Developer',
      status: 'applied', // default
      user: alice.id,
      isOverdue: false,
    });
    expect(res.body.data.appliedDate).toBeDefined(); // defaulted to now
  });

  test('a wishlist item has no applied date', async () => {
    const res = await post('/api/applications', { company: 'Acme', role: 'Dev', status: 'wishlist' });
    expect(res.status).toBe(201);
    expect(res.body.data.appliedDate).toBeUndefined();
  });

  test('ignores a "user" field in the body (cannot create data for someone else)', async () => {
    const res = await post('/api/applications', { company: 'Acme', role: 'Dev', user: bob.id });

    expect(res.status).toBe(201);
    const stored = await Application.findById(res.body.data._id);
    expect(stored.user.toString()).toBe(alice.id);
  });

  test.each([
    ['missing company', { role: 'Dev' }, 'company'],
    ['missing role', { company: 'Acme' }, 'role'],
    ['invalid status', { company: 'A', role: 'B', status: 'ghosted' }, 'status'],
    ['invalid URL', { company: 'A', role: 'B', jobUrl: 'not a url' }, 'jobUrl'],
    ['javascript: URL', { company: 'A', role: 'B', jobUrl: 'javascript:alert(1)' }, 'jobUrl'],
    ['invalid date', { company: 'A', role: 'B', followUpDate: 'yesterday-ish' }, 'followUpDate'],
  ])('rejects %s with a 400 and a field error', async (_label, body, field) => {
    const res = await post('/api/applications', body);

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
    expect(await Application.countDocuments()).toBe(0);
  });

  test('accepts an https job URL and an empty one', async () => {
    const withUrl = await post('/api/applications', { company: 'A', role: 'B', jobUrl: 'https://example.com/job' });
    const emptyUrl = await post('/api/applications', { company: 'A', role: 'B', jobUrl: '' });
    expect(withUrl.status).toBe(201);
    expect(emptyUrl.status).toBe(201);
  });
});

describe('GET /api/applications', () => {
  test('returns only the logged-in user\'s applications', async () => {
    await createApplication(alice.token, { company: 'Mine 1' });
    await createApplication(alice.token, { company: 'Mine 2' });
    await createApplication(bob.token, { company: 'Not mine' });

    const res = await get('/api/applications');

    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBe(2);
    expect(res.body.data.map((a) => a.company).sort()).toEqual(['Mine 1', 'Mine 2']);
    res.body.data.forEach((a) => expect(a.user).toBe(alice.id));
  });

  test('filters by status', async () => {
    await createApplication(alice.token, { company: 'A', status: 'wishlist' });
    await createApplication(alice.token, { company: 'B', status: 'interview' });

    const res = await get('/api/applications?status=interview');
    expect(res.body.data.map((a) => a.company)).toEqual(['B']);
  });

  test('rejects an unknown status filter', async () => {
    const res = await get('/api/applications?status=ghosted');
    expect(res.status).toBe(400);
  });

  test('searches company and role, case-insensitively', async () => {
    await createApplication(alice.token, { company: 'Google', role: 'Frontend Developer' });
    await createApplication(alice.token, { company: 'Amazon', role: 'Backend Engineer' });
    await createApplication(alice.token, { company: 'Acme Corp', role: 'Designer' });

    const byCompany = await get('/api/applications?search=goo');
    const byRole = await get('/api/applications?search=ENGINEER');

    expect(byCompany.body.data.map((a) => a.company)).toEqual(['Google']);
    expect(byRole.body.data.map((a) => a.company)).toEqual(['Amazon']);
  });

  test('search text with regex characters is matched literally and does not crash', async () => {
    await createApplication(alice.token, { company: 'C++ Experts', role: 'Dev' });

    const literal = await get('/api/applications').query({ search: 'c++' });
    const paren = await get('/api/applications').query({ search: '(' });

    expect(literal.status).toBe(200);
    expect(literal.body.data.map((a) => a.company)).toEqual(['C++ Experts']);
    expect(paren.status).toBe(200);
    expect(paren.body.pagination.total).toBe(0);
  });

  test('overdue=true returns only active applications whose follow-up date has passed', async () => {
    await createApplication(alice.token, { company: 'Overdue', followUpDate: daysFromNow(-2) });
    await createApplication(alice.token, { company: 'Future', followUpDate: daysFromNow(5) });
    await createApplication(alice.token, { company: 'No date' });
    await createApplication(alice.token, { company: 'Done', status: 'rejected', followUpDate: daysFromNow(-2) });

    const res = await get('/api/applications?overdue=true');
    expect(res.body.data.map((a) => a.company)).toEqual(['Overdue']);
    expect(res.body.data[0].isOverdue).toBe(true);
  });

  test('sorts by company name', async () => {
    await createApplication(alice.token, { company: 'Beta' });
    await createApplication(alice.token, { company: 'Alpha' });
    await createApplication(alice.token, { company: 'Gamma' });

    const res = await get('/api/applications?sort=company');
    expect(res.body.data.map((a) => a.company)).toEqual(['Alpha', 'Beta', 'Gamma']);
  });

  test('paginates results', async () => {
    await Application.insertMany(
      Array.from({ length: 25 }, (_, i) => ({
        user: new mongoose.Types.ObjectId(alice.id),
        company: `Company ${i}`,
        role: 'Dev',
      }))
    );

    const page3 = await get('/api/applications?limit=10&page=3');

    expect(page3.status).toBe(200);
    expect(page3.body.data).toHaveLength(5);
    expect(page3.body.pagination).toEqual({ page: 3, limit: 10, total: 25, totalPages: 3 });
  });

  test('rejects a limit above 100', async () => {
    const res = await get('/api/applications?limit=1000');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/applications/:id', () => {
  test('returns one application', async () => {
    const created = await createApplication(alice.token, { company: 'Solo' });
    const res = await get(`/api/applications/${created._id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.company).toBe('Solo');
  });

  test("returns 404 (not 403) for another user's application", async () => {
    const bobs = await createApplication(bob.token, { company: 'Secret' });
    const res = await get(`/api/applications/${bobs._id}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Application not found');
  });

  test('returns 400 for a malformed id and 404 for an id that does not exist', async () => {
    expect((await get('/api/applications/abc')).status).toBe(400);
    expect((await get('/api/applications/507f1f77bcf86cd799439011')).status).toBe(404);
  });
});

describe('PATCH /api/applications/:id', () => {
  test('updates only the fields sent (status-only update, as the Kanban board does)', async () => {
    const created = await createApplication(alice.token, { company: 'Acme', role: 'Dev', location: 'Remote' });
    const res = await patch(`/api/applications/${created._id}`, { status: 'interview' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'interview', company: 'Acme', role: 'Dev', location: 'Remote' });
  });

  test('can clear a follow-up date by sending null', async () => {
    const created = await createApplication(alice.token, { followUpDate: daysFromNow(3) });
    expect(created.followUpDate).toBeDefined();

    const res = await patch(`/api/applications/${created._id}`, { followUpDate: null });
    expect(res.status).toBe(200);
    expect(res.body.data.followUpDate).toBeNull();
  });

  test('isOverdue turns off once the application reaches a final status', async () => {
    const created = await createApplication(alice.token, { followUpDate: daysFromNow(-3) });
    expect(created.isOverdue).toBe(true);

    const res = await patch(`/api/applications/${created._id}`, { status: 'offer' });
    expect(res.body.data.isOverdue).toBe(false);
  });

  test('rejects an empty update, an invalid status and an invalid id', async () => {
    const created = await createApplication(alice.token);

    expect((await patch(`/api/applications/${created._id}`, {})).status).toBe(400);
    expect((await patch(`/api/applications/${created._id}`, { status: 'ghosted' })).status).toBe(400);
    expect((await patch('/api/applications/abc', { status: 'offer' })).status).toBe(400);
  });

  test("cannot update another user's application", async () => {
    const bobs = await createApplication(bob.token, { company: 'Bob Inc', status: 'applied' });
    const res = await patch(`/api/applications/${bobs._id}`, { status: 'rejected' });

    expect(res.status).toBe(404);
    const stored = await Application.findById(bobs._id);
    expect(stored.status).toBe('applied');
  });

  test('cannot change ownership by sending a "user" field', async () => {
    const created = await createApplication(alice.token);
    const res = await patch(`/api/applications/${created._id}`, { user: bob.id, status: 'offer' });

    expect(res.status).toBe(200);
    const stored = await Application.findById(created._id);
    expect(stored.user.toString()).toBe(alice.id);
    expect(stored.status).toBe('offer');
  });
});

describe('DELETE /api/applications/:id', () => {
  test('deletes an application (204) and it is gone afterwards', async () => {
    const created = await createApplication(alice.token);

    const res = await del(`/api/applications/${created._id}`);
    expect(res.status).toBe(204);
    expect((await get(`/api/applications/${created._id}`)).status).toBe(404);
  });

  test("cannot delete another user's application", async () => {
    const bobs = await createApplication(bob.token);

    const res = await del(`/api/applications/${bobs._id}`);
    expect(res.status).toBe(404);
    expect(await Application.countDocuments({ _id: bobs._id })).toBe(1);
  });

  test('deleting twice returns 404 the second time', async () => {
    const created = await createApplication(alice.token);
    await del(`/api/applications/${created._id}`);
    expect((await del(`/api/applications/${created._id}`)).status).toBe(404);
  });
});
