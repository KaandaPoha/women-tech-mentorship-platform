process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../src/app');

describe('Auth request validation', () => {
  it('rejects login without a password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'someone@example.com' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
  });

  it('rejects login with an invalid email address', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: 'password123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects registration with a password shorter than 6 characters', async () => {
    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Test',
      lastName: 'User',
      email: 'new.user@example.com',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
