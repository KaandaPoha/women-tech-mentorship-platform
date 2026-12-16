const Booking = require('../models/Booking');
const MentorProfile = require('../models/MentorProfile');
const { sendBookingConfirmation, sendBookingNotification } = require('./email.service');
const { releaseBookingEarning } = require('./wallet.service');
const { issueCertificateForBooking } = require('./certificate.service');

/**
 * Check if a time slot is already booked for a mentor on a given date.
 */
const isSlotAvailable = async (mentorId, date, startTime, endTime) => {
  const conflict = await Booking.findOne({
    mentor: mentorId,
    date,
    startTime,
    endTime,
    status: { $in: ['pending', 'confirmed'] },
  });
  return !conflict;
};

/**
 * Create a new booking and send notifications.
 */
const createBooking = async (bookingData, learner, mentor) => {
  const booking = await Booking.create(bookingData);

  // Send notification email to mentor
  try {
    const dateStr = new Date(bookingData.date).toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    await sendBookingNotification(
      mentor.email,
      `${learner.firstName} ${learner.lastName}`,
      dateStr,
      `${bookingData.startTime} - ${bookingData.endTime}`,
      bookingData.topic
    );
  } catch (err) {
    console.error('Failed to send booking notification email:', err.message);
  }

  return booking;
};

/**
 * Confirm a booking and notify the learner.
 */
const confirmBooking = async (booking, mentorUser, options = {}) => {
  // Atomically move pending -> confirmed so double-clicks and stale tabs cannot fail.
  const update = { status: 'confirmed' };
  if (options.meetingLink) update.meetingLink = options.meetingLink;

  const confirmed = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'pending' },
    { $set: update },
    { new: true }
  );

  // Another request may have confirmed it first. Return the current state, but do not
  // send the confirmation email again for a transition this call did not perform.
  if (!confirmed) {
    const existing = await Booking.findById(booking._id);
    if (!existing) {
      const error = new Error('Booking not found');
      error.statusCode = 404;
      throw error;
    }
    if (existing.status !== 'confirmed') {
      const error = new Error('Only pending bookings can be confirmed');
      error.statusCode = 400;
      throw error;
    }
    return existing;
  }

  try {
    const learner = await require('../models/User').findById(confirmed.learner);
    if (learner?.email) {
      const dateStr = new Date(confirmed.date).toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      });
      await sendBookingConfirmation(
        learner.email,
        `${mentorUser.firstName} ${mentorUser.lastName}`,
        dateStr,
        `${confirmed.startTime} - ${confirmed.endTime}`
      );
    }
  } catch (err) {
    console.error('Failed to send confirmation email:', err.message);
  }

  return confirmed;
};

/**
 * Complete a booking, release mentor earnings and issue the learner's certificate.
 */
const completeBooking = async (booking) => {
  // Atomically move confirmed -> completed so double-clicks cannot double-count a session.
  const completed = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { $set: { status: 'completed' } },
    { new: true }
  );

  if (!completed) {
    const current = await Booking.findById(booking._id);
    // Never issue a certificate for a session that was not actually completed.
    const certificate =
      current && current.status === 'completed' ? await issueCertificateForBooking(current) : null;
    return { booking: current || booking, certificate };
  }

  await MentorProfile.findOneAndUpdate(
    { user: completed.mentor },
    { $inc: { totalSessions: 1 } }
  );

  // Release escrowed earnings to the mentor's wallet (paid sessions only).
  await releaseBookingEarning(completed);

  // Auto-issue a shareable certificate of completion.
  const certificate = await issueCertificateForBooking(completed);

  return { booking: completed, certificate };
};

module.exports = { isSlotAvailable, createBooking, confirmBooking, completeBooking };
