process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/womentech_mentorship_jest_vercel';
process.env.JWT_SECRET = 'test_secret_for_the_vercel_entry_point';

jest.mock('../src/services/email.service', () => ({
  sendEmail: jest.fn().mockResolvedValue(undefined),
  sendBookingConfirmation: jest.fn().mockResolvedValue(undefined),
  sendBookingNotification: jest.fn().mockResolvedValue(undefined),
  sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
}));

const mongoose = require('mongoose');
const request = require('supertest');
const User = require('../src/models/User');
const handler = require('../../api/index.js');

/**
 * api/index.js is what Vercel runs. It is a plain (req, res) handler, so passing it
 * to supertest is the same thing the platform does.
 *
 * The URLs below are the two shapes a request can arrive in, and both must work:
 *
 *   /api/auth/login            the original path, as the platform passes it through
 *   /api?path=auth%2Flogin     the rewrite destination plus the captured segments,
 *                              which is what vercel.json's `/api/:path*` -> `/api`
 *                              produces (Vercel compiles it to `/api?path=$1`)
 */
jest.setTimeout(60000);

describe('Vercel entry point', () => {
  const credentials = { email: 'routing.admin@test.local', password: 'password123' };
  let token;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();
    await User.create({
      firstName: 'Route',
      lastName: 'Admin',
      ...credentials,
      role: 'admin',
    });

    // The function's first call counts the sample mentors into the database and
    // hashes a password for each one. Do that here, so the tests below measure
    // routing rather than a five-second warm-up.
    await request(handler).get('/api/health');
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('serves the original path unchanged', async () => {
    const res = await request(handler).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('System operational');
  });

  it('serves a path that arrived as the rewrite destination', async () => {
    const res = await request(handler).get('/api?path=health');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('System operational');
  });

  it('logs in through the rewritten destination, the shape the deployment sends', async () => {
    const res = await request(handler).post('/api?path=auth%2Flogin').send(credentials);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.token).toBe('string');
    token = res.body.data.token;
  });

  it('logs in when the original path is preserved', async () => {
    const res = await request(handler).post('/api/auth/login').send(credentials);
    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe('string');
  });

  it('keeps query parameters that were not part of the captured path', async () => {
    const res = await request(handler).get('/api?path=mentors&limit=2');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
  });

  it('reaches an authenticated route two segments deep', async () => {
    const res = await request(handler)
      .get('/api?path=admin%2Foverview')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('answers an unknown route with the API JSON 404, not an HTML page', async () => {
    const res = await request(handler).get('/api?path=nope');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Route /api/nope not found');
  });

  it('treats an empty or "undefined" capture as the /api root', async () => {
    for (const url of ['/api', '/api?path=', '/api?path=undefined']) {
      const res = await request(handler).get(url);
      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Route /api not found');
    }
  });
});