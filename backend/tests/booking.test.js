process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/womentech_mentorship_jest_booking';

jest.mock('../src/services/email.service', () => ({
  sendEmail: jest.fn().mockResolvedValue(undefined),
  sendBookingConfirmation: jest.fn().mockResolvedValue(undefined),
  sendBookingNotification: jest.fn().mockResolvedValue(undefined),
  sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
}));

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Booking = require('../src/models/Booking');
const Certificate = require('../src/models/Certificate');
const generateToken = require('../src/utils/generateToken');
const { sendBookingConfirmation } = require('../src/services/email.service');

describe('Booking accept flow', () => {
  let mentor;
  let learner;
  let otherMentor;
  let adminUser;
  let mentorToken;
  let otherMentorToken;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();

    mentor = await User.create({
      firstName: 'Ada',
      lastName: 'Mentor',
      email: 'mentor.accept@test.local',
      password: 'password123',
      role: 'mentor',
    });
    learner = await User.create({
      firstName: 'Grace',
      lastName: 'Learner',
      email: 'learner.accept@test.local',
      password: 'password123',
      role: 'learner',
    });
    otherMentor = await User.create({
      firstName: 'Katherine',
      lastName: 'Other',
      email: 'mentor.other@test.local',
      password: 'password123',
      role: 'mentor',
    });

    adminUser = await User.create({
      firstName: 'Admin',
      lastName: 'Oversight',
      email: 'admin.oversight@test.local',
      password: 'password123',
      role: 'admin',
    });

    mentorToken = generateToken(mentor._id);
    otherMentorToken = generateToken(otherMentor._id);
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    await Booking.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  const createPendingBooking = () =>
    Booking.create({
      learner: learner._id,
      mentor: mentor._id,
      date: new Date(Date.now() + 24 * 60 * 60 * 1000),
      startTime: '10:00',
      endTime: '11:00',
      topic: 'Accept flow test',
      status: 'pending',
      amount: 0,
      currency: 'USD',
    });

  const accept = (bookingId, token) =>
    request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'confirmed' });

  const complete = (bookingId, token) =>
    request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' });

  it('accepts a pending request and moves it to confirmed', async () => {
    const booking = await createPendingBooking();
    const res = await accept(booking._id, mentorToken);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Booking marked as confirmed');
    expect(res.body.data.status).toBe('confirmed');

    const stored = await Booking.findById(booking._id);
    expect(stored.status).toBe('confirmed');
    expect(sendBookingConfirmation).toHaveBeenCalledTimes(1);
  });

  it('is idempotent on a second accept and does not resend the confirmation email', async () => {
    const booking = await createPendingBooking();

    await accept(booking._id, mentorToken);
    const second = await accept(booking._id, mentorToken);

    expect(second.status).toBe(200);
    expect(second.body.success).toBe(true);
    expect(second.body.message).toBe('Booking is already confirmed');
    expect(second.body.data.status).toBe('confirmed');
    expect(sendBookingConfirmation).toHaveBeenCalledTimes(1);
  });

  it('blocks a different mentor from accepting the request', async () => {
    const booking = await createPendingBooking();
    const res = await accept(booking._id, otherMentorToken);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);

    const stored = await Booking.findById(booking._id);
    expect(stored.status).toBe('pending');
  });

  it('does not accept a request that was already declined', async () => {
    const booking = await createPendingBooking();
    booking.status = 'rejected';
    await booking.save();

    const res = await accept(booking._id, mentorToken);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);

    const stored = await Booking.findById(booking._id);
    expect(stored.status).toBe('rejected');
  });

  it('lets the mentor complete an accepted session and issues a certificate', async () => {
    const booking = await createPendingBooking();
    await accept(booking._id, mentorToken);

    const res = await complete(booking._id, mentorToken);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/certificate/i);
    expect(res.body.data.status).toBe('completed');

    const stored = await Booking.findById(booking._id);
    expect(stored.status).toBe('completed');

    const certificate = await Certificate.findOne({ booking: booking._id });
    expect(certificate).not.toBeNull();
    expect(certificate.learner.toString()).toBe(learner._id.toString());
  });

  it('is idempotent when completing an already completed session', async () => {
    const booking = await createPendingBooking();
    await accept(booking._id, mentorToken);
    await complete(booking._id, mentorToken);

    const second = await complete(booking._id, mentorToken);

    expect(second.status).toBe(200);
    expect(second.body.success).toBe(true);
    expect(second.body.message).toMatch(/already completed/i);
    expect(await Certificate.countDocuments({ booking: booking._id })).toBe(1);
  });

  it('refuses to complete a session that is still pending', async () => {
    const booking = await createPendingBooking();
    const res = await complete(booking._id, mentorToken);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Certificate.countDocuments({ booking: booking._id })).toBe(0);
  });

  it('blocks a learner from completing their own session', async () => {
    const booking = await createPendingBooking();
    await accept(booking._id, mentorToken);

    const learnerToken = generateToken(learner._id);
    const res = await complete(booking._id, learnerToken);

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/only the mentor/i);

    const stored = await Booking.findById(booking._id);
    expect(stored.status).toBe('confirmed');
  });

  it('blocks a different mentor from completing the session', async () => {
    const booking = await createPendingBooking();
    await accept(booking._id, mentorToken);

    const res = await complete(booking._id, otherMentorToken);

    expect(res.status).toBe(403);

    const stored = await Booking.findById(booking._id);
    expect(stored.status).toBe('confirmed');
  });

  it('lets an admin confirm and complete a session from the oversight console', async () => {
    const booking = await createPendingBooking();
    const adminToken = generateToken(adminUser._id);

    const confirmed = await accept(booking._id, adminToken);
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.status).toBe('confirmed');

    const completed = await complete(booking._id, adminToken);
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe('completed');
    expect(await Certificate.countDocuments({ booking: booking._id })).toBe(1);
  });
});
