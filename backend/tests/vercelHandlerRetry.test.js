process.env.NODE_ENV = 'test';
process.env.VERCEL = '1';
delete process.env.MONGODB_URI;

// The connection fails the first two times and works afterwards, which is the
// real sequence when Atlas is refusing the deployment's IP and then is fixed.
// A promise created once at module load would keep answering 503 for as long as
// the instance stayed warm; the handler must try again on each request instead.
let mockAttempts = 0;
jest.mock('../src/config/db', () => ({
  connectDB: jest.fn(),
  connectDBOnce: jest.fn(() => {
    mockAttempts += 1;
    if (mockAttempts <= 2) {
      return Promise.reject(new Error('SSL routines:tlsv1 alert internal error: SSL alert number 80'));
    }
    return Promise.resolve({ connection: { host: 'test', name: 'test' } });
  }),
}));

jest.mock('../src/seed/syncSampleMentors', () => ({
  syncSampleMentors: jest.fn().mockResolvedValue(undefined),
}));

const request = require('supertest');
const { connectDBOnce } = require('../src/config/db');
const handler = require('../../api/index.js');

describe('Vercel entry point — database retry', () => {
  it('answers 503 while the database is unreachable', async () => {
    const res = await request(handler).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
  });

  it('names the connection, not the network, when no MONGODB_URI is configured', async () => {
    const res = await request(handler).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body.message).toContain('MONGODB_URI');
  });

  it('keeps no driver detail in the response by default', async () => {
    const res = await request(handler).get('/api/health');
    expect(res.body.detail).toBeUndefined();
  });

  it('serves requests on a later attempt, without a redeploy or a cold start', async () => {
    const res = await request(handler).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('System operational');
    expect(connectDBOnce).toHaveBeenCalledTimes(3);
  });

  it('stops reconnecting once it has succeeded', async () => {
    await request(handler).get('/api/health');
    await request(handler).get('/api/health');
    expect(connectDBOnce).toHaveBeenCalledTimes(3);
  });
});
