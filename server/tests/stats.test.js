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

let alice;
let bob;

beforeAll(async () => {
  await connectTestDb();
  await clearDb();
  alice = await registerUser({ name: 'Alice' });
  bob = await registerUser({ name: 'Bob' });
});
beforeEach(() => Application.deleteMany({}));
afterAll(disconnectTestDb);

const getStats = (token = alice.token) => request(app).get('/api/stats').set(authHeader(token));

describe('GET /api/stats', () => {
  test('a user with no applications gets zeros in a stable shape', async () => {
    const res = await getStats();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 0,
      active: 0,
      byStatus: { wishlist: 0, applied: 0, interview: 0, offer: 0, rejected: 0 },
      overdueFollowUps: 0,
      appliedLast30Days: 0,
    });
  });

  test('counts per status, active, overdue and recent applications correctly', async () => {
    await createApplication(alice.token, { company: 'A1', status: 'applied' }); // applied today
    await createApplication(alice.token, { company: 'A2', status: 'applied', appliedDate: daysFromNow(-60) }); // too old
    await createApplication(alice.token, {
      company: 'I1',
      status: 'interview',
      appliedDate: daysFromNow(-5),
      followUpDate: daysFromNow(-1), // overdue
    });
    await createApplication(alice.token, {
      company: 'O1',
      status: 'offer',
      appliedDate: daysFromNow(-2),
      followUpDate: daysFromNow(-1), // past, but an offer is final, so NOT overdue
    });
    await createApplication(alice.token, { company: 'W1', status: 'wishlist' }); // no applied date

    const res = await getStats();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 5,
      active: 4, // wishlist + applied + interview
      byStatus: { wishlist: 1, applied: 2, interview: 1, offer: 1, rejected: 0 },
      overdueFollowUps: 1,
      appliedLast30Days: 3, // A1, I1, O1
    });
  });

  test("never counts another user's applications", async () => {
    await createApplication(alice.token, { company: 'Mine' });
    await createApplication(bob.token, { company: 'Bob 1' });
    await createApplication(bob.token, { company: 'Bob 2', status: 'offer' });

    const res = await getStats();
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.byStatus.offer).toBe(0);
  });

  test('moving a card changes the stats', async () => {
    const created = await createApplication(alice.token, { status: 'applied' });
    await request(app)
      .patch(`/api/applications/${created._id}`)
      .set(authHeader(alice.token))
      .send({ status: 'interview' });

    const res = await getStats();
    expect(res.body.data.byStatus).toMatchObject({ applied: 0, interview: 1 });
  });
});
