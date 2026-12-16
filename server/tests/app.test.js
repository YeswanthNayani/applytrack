// Tests that need no database: basic wiring, error shapes, and route protection.
const request = require('supertest');
const app = require('../src/app');

describe('App basics', () => {
  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, status: 'ok' });
  });

  test('unknown routes return a JSON 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/not found/i);
  });

  test('malformed JSON returns a friendly 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/invalid json/i);
  });

  test.each([
    ['GET', '/api/auth/me'],
    ['GET', '/api/applications'],
    ['POST', '/api/applications'],
    ['GET', '/api/stats'],
  ])('%s %s requires authentication', async (method, path) => {
    const res = await request(app)[method.toLowerCase()](path);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('a garbage token is rejected', async () => {
    const res = await request(app).get('/api/applications').set('Authorization', 'Bearer not.a.token');
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid or expired/i);
  });
});
