process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/womentech_mentorship_jest_password';
process.env.JWT_SECRET = 'test_secret_for_password_cost';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

jest.setTimeout(60000);

/**
 * Login speed is dominated by the bcrypt cost, and the cost is stored in the hash
 * itself — so lowering the setting does nothing for accounts that already have a
 * hash. These tests pin both halves: new hashes use the cheaper cost, and an old
 * hash is rewritten the first time its owner logs in.
 */
describe('Password hashing cost', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('hashes a new account at 10 rounds', async () => {
    const user = await User.create({
      firstName: 'Cost',
      lastName: 'Check',
      email: 'cost@test.local',
      password: 'password123',
    });

    const stored = await User.findById(user._id).select('+password');
    expect(bcrypt.getRounds(stored.password)).toBe(10);
  });

  it('upgrades a hash made at the old cost when that user logs in', async () => {
    // Written straight into the collection so the model's hook does not re-hash it.
    const oldHash = await bcrypt.hash('password123', 12);
    await User.collection.insertOne({
      firstName: 'Old',
      lastName: 'Hash',
      email: 'old.hash@test.local',
      password: oldHash,
      role: 'learner',
      isActive: true,
      isEmailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(bcrypt.getRounds(oldHash)).toBe(12);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'old.hash@test.local', password: 'password123' });
    expect(res.status).toBe(200);

    const stored = await User.findOne({ email: 'old.hash@test.local' }).select('+password');
    expect(bcrypt.getRounds(stored.password)).toBe(10);
    // The password still has to be the same one afterwards.
    expect(await bcrypt.compare('password123', stored.password)).toBe(true);
  });

  it('does not touch the hash when the password is wrong', async () => {
    const before = await User.findOne({ email: 'old.hash@test.local' }).select('+password');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'old.hash@test.local', password: 'wrong-password' });
    expect(res.status).toBe(401);

    const after = await User.findOne({ email: 'old.hash@test.local' }).select('+password');
    expect(after.password).toBe(before.password);
  });
});