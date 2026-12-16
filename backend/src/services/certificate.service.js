const crypto = require('crypto');
const Certificate = require('../models/Certificate');

const calculateHours = (startTime, endTime) => {
  if (!startTime || !endTime) return 1;
  const [startH, startM] = String(startTime).split(':').map(Number);
  const [endH, endM] = String(endTime).split(':').map(Number);
  if ([startH, startM, endH, endM].some((n) => Number.isNaN(n))) return 1;
  const minutes = endH * 60 + endM - (startH * 60 + startM);
  if (minutes <= 0) return 1;
  return Math.round((minutes / 60) * 2) / 2;
};

const generateCertificateId = () =>
  `WT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

/**
 * Issue a certificate for a completed booking (idempotent — one certificate per booking).
 */
const issueCertificateForBooking = async (booking) => {
  const existing = await Certificate.findOne({ booking: booking._id });
  if (existing) return existing;

  try {
    return await Certificate.create({
      certificateId: generateCertificateId(),
      learner: booking.learner,
      mentor: booking.mentor,
      booking: booking._id,
      sessionTopic: booking.topic,
      sessionDate: booking.date,
      hours: calculateHours(booking.startTime, booking.endTime),
      issuedAt: new Date(),
    });
  } catch (error) {
    // A concurrent completion already issued this certificate.
    if (error.code === 11000) {
      return Certificate.findOne({ booking: booking._id });
    }
    throw error;
  }
};

module.exports = { issueCertificateForBooking, calculateHours, generateCertificateId };
