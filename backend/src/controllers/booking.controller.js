const Booking = require('../models/Booking');
const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const {
  isSlotAvailable,
  createBooking,
  confirmBooking,
  completeBooking,
} = require('../services/booking.service');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const {
  getOrCreateWallet,
  chargeBookingPayment,
  refundBookingPayment,
} = require('../services/wallet.service');
const { issueCertificateForBooking } = require('../services/certificate.service');

const sameUser = (a, b) => String(a?._id || a) === String(b?._id || b);

// @desc    Create a new booking request
// @route   POST /api/bookings
// @access  Private/Learner
const createNewBooking = asyncHandler(async (req, res) => {
  const { mentorId, date, startTime, endTime, topic, message } = req.body;

  if (req.user._id.toString() === mentorId) {
    return ApiResponse.error(res, 'You cannot book a mentorship session with yourself', 400);
  }

  const mentor = await User.findById(mentorId);
  if (!mentor || mentor.role !== 'mentor' || !mentor.isActive) {
    return ApiResponse.error(res, 'Target mentor not found or inactive', 404);
  }

  const mentorProfile = await MentorProfile.findOne({ user: mentorId });
  if (
    !mentorProfile ||
    !mentorProfile.isApproved ||
    mentorProfile.isActive === false ||
    mentorProfile.approvalStatus === 'rejected'
  ) {
    return ApiResponse.error(res, 'Target mentor is not currently approved for bookings', 400);
  }

  // Check slot availability
  const available = await isSlotAvailable(mentorId, date, startTime, endTime);
  if (!available) {
    return ApiResponse.error(res, 'Selected time slot is no longer available', 409);
  }

  // Verify the learner can cover the mentor's hourly rate before creating the request.
  const sessionAmount = Number(mentorProfile.hourlyRate) || 0;
  const currency = mentorProfile.currency || 'USD';
  if (sessionAmount > 0) {
    const wallet = await getOrCreateWallet(req.user._id, currency);
    if (wallet.balance < sessionAmount) {
      return ApiResponse.error(
        res,
        `Insufficient wallet balance. This session costs $${sessionAmount.toFixed(2)} but your wallet has $${wallet.balance.toFixed(2)}. Please add funds to your wallet.`,
        402
      );
    }
  }

  const booking = await createBooking(
    {
      learner: req.user._id,
      mentor: mentorId,
      date,
      startTime,
      endTime,
      topic,
      message,
      status: 'pending',
      amount: sessionAmount,
      currency,
    },
    req.user,
    mentor
  );

  try {
    await chargeBookingPayment(booking);
  } catch (paymentError) {
    await Booking.findByIdAndDelete(booking._id);
    return ApiResponse.error(res, paymentError.message, paymentError.statusCode || 402);
  }

  return ApiResponse.created(res, booking, 'Booking requested successfully');
});

// @desc    Get user's bookings (learner or mentor)
// @route   GET /api/bookings
// @access  Private
const getMyBookings = asyncHandler(async (req, res) => {
  const { status, role } = req.query;
  const filter = {};

  if (req.user.role === 'mentor' && role !== 'as_learner') {
    filter.mentor = req.user._id;
  } else {
    filter.learner = req.user._id;
  }

  if (status) {
    filter.status = status;
  }

  const bookings = await Booking.find(filter)
    .populate('learner', 'firstName lastName email avatar')
    .populate('mentor', 'firstName lastName email avatar')
    .sort({ date: -1, startTime: -1 });

  return ApiResponse.success(res, bookings, 'Bookings retrieved successfully');
});

// @desc    Get booking details by ID
// @route   GET /api/bookings/:id
// @access  Private
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('learner', 'firstName lastName email avatar')
    .populate('mentor', 'firstName lastName email avatar');

  if (!booking) {
    return ApiResponse.error(res, 'Booking not found', 404);
  }

  // Ensure requester is learner, mentor, or admin
  const isParticipant =
    booking.learner._id.toString() === req.user._id.toString() ||
    booking.mentor._id.toString() === req.user._id.toString() ||
    req.user.role === 'admin';

  if (!isParticipant) {
    return ApiResponse.error(res, 'Not authorized to view this booking', 403);
  }

  return ApiResponse.success(res, booking, 'Booking retrieved successfully');
});

// @desc    Update booking status (confirm, complete, reject, cancel)
// @route   PATCH /api/bookings/:id/status
// @access  Private (booking's mentor or admin; learner may cancel)
const updateStatus = asyncHandler(async (req, res) => {
  const { status, cancellationReason, meetingLink } = req.body;
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return ApiResponse.error(res, 'Booking not found', 404);
  }

  const isMentor = sameUser(booking.mentor, req.user._id);
  const isLearner = sameUser(booking.learner, req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isMentor && !isLearner && !isAdmin) {
    return ApiResponse.error(res, 'Not authorized to update this booking', 403);
  }

  if (status === 'confirmed') {
    if (!isMentor && !isAdmin) {
      return ApiResponse.error(res, 'Only the mentor can confirm this booking', 403);
    }

    // Idempotent: clicking Accept twice (or in a stale tab) must not look like a failure.
    if (booking.status === 'confirmed') {
      return ApiResponse.success(res, booking, 'Booking is already confirmed');
    }
    if (booking.status === 'completed') {
      return ApiResponse.success(res, booking, 'Booking is already completed');
    }
    if (booking.status !== 'pending') {
      return ApiResponse.error(res, 'Only pending bookings can be confirmed', 400);
    }

    try {
      const confirmed = await confirmBooking(booking, req.user, { meetingLink });
      return ApiResponse.success(res, confirmed, 'Booking marked as confirmed');
    } catch (confirmError) {
      return ApiResponse.error(
        res,
        confirmError.message || 'Could not confirm this booking',
        confirmError.statusCode || 400
      );
    }
  }

  if (status === 'completed') {
    if (!isMentor && !isAdmin) {
      return ApiResponse.error(res, 'Only the mentor can complete this booking', 403);
    }

    // Idempotent: completing an already-completed session returns its certificate again.
    if (booking.status === 'completed') {
      const existingCertificate = await issueCertificateForBooking(booking);
      return ApiResponse.success(
        res,
        booking,
        `Booking is already completed${existingCertificate ? ` — certificate ${existingCertificate.certificateId} issued` : ''}`
      );
    }
    if (booking.status !== 'confirmed') {
      return ApiResponse.error(res, 'Only confirmed sessions can be marked as completed', 400);
    }

    const { certificate, booking: completedBooking } = await completeBooking(booking);
    return ApiResponse.success(
      res,
      completedBooking,
      `Booking marked as completed${certificate ? ` — certificate ${certificate.certificateId} issued` : ''}`
    );
  }

  if (status === 'cancelled' || status === 'rejected') {
    if (status === 'rejected' && !isMentor && !isAdmin) {
      return ApiResponse.error(res, 'Only the mentor can decline this request', 403);
    }

    if (!['pending', 'confirmed'].includes(booking.status)) {
      if (booking.status === status) {
        return ApiResponse.success(res, booking, `Booking is already ${status}`);
      }
      return ApiResponse.error(res, 'Only pending or confirmed bookings can be cancelled', 400);
    }

    // Atomic transition so two clicks cannot both cancel/refund the same session.
    const cancelled = await Booking.findOneAndUpdate(
      { _id: booking._id, status: { $in: ['pending', 'confirmed'] } },
      {
        $set: {
          status,
          cancelledBy: req.user._id,
          ...(cancellationReason ? { cancellationReason } : {}),
        },
      },
      { new: true }
    );

    if (!cancelled) {
      const current = await Booking.findById(booking._id);
      if (current?.status === status) {
        return ApiResponse.success(res, current, `Booking is already ${status}`);
      }
      return ApiResponse.error(res, 'Only pending or confirmed bookings can be cancelled', 400);
    }

    // Refund paid sessions back to the learner's wallet.
    await refundBookingPayment(cancelled);

    return ApiResponse.success(res, cancelled, `Booking marked as ${status}`);
  }

  return ApiResponse.error(res, `Unsupported status transition: ${status}`, 400);
});

module.exports = {
  createNewBooking,
  getMyBookings,
  getBookingById,
  updateStatus,
};
