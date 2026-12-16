const Availability = require('../models/Availability');
const Booking = require('../models/Booking');
const { generateSlots } = require('../utils/slotGenerator');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get mentor's availability and bookable slots for a date
// @route   GET /api/availability/:mentorId
// @access  Public
const getMentorAvailability = asyncHandler(async (req, res) => {
  const { mentorId } = req.params;
  const { date } = req.query; // optional YYYY-MM-DD

  const schedules = await Availability.find({ mentor: mentorId, isActive: true }).sort({
    dayOfWeek: 1,
    startTime: 1,
  });

  if (!date) {
    return ApiResponse.success(res, { schedules }, 'Mentor schedule retrieved');
  }

  // If a specific date is requested, calculate available time slots for that day
  const targetDate = new Date(date);
  const dayOfWeek = targetDate.getUTCDay();

  const matchingSchedules = schedules.filter((s) => s.dayOfWeek === dayOfWeek);

  // Find existing bookings on this date for this mentor
  const startOfDay = new Date(date);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const existingBookings = await Booking.find({
    mentor: mentorId,
    date: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ['pending', 'confirmed'] },
  });

  const bookedTimeSlots = new Set(
    existingBookings.map((b) => `${b.startTime}-${b.endTime}`)
  );

  const availableSlots = [];
  matchingSchedules.forEach((schedule) => {
    const slots = generateSlots(schedule.startTime, schedule.endTime, 30);
    slots.forEach((slot) => {
      const slotKey = `${slot.start}-${slot.end}`;
      availableSlots.push({
        startTime: slot.start,
        endTime: slot.end,
        isBooked: bookedTimeSlots.has(slotKey),
      });
    });
  });

  return ApiResponse.success(
    res,
    {
      schedules: matchingSchedules,
      date,
      dayOfWeek,
      slots: availableSlots,
    },
    'Available slots retrieved'
  );
});

// @desc    Save/replace mentor availability schedule
// @route   POST /api/availability
// @access  Private/Mentor
const setAvailability = asyncHandler(async (req, res) => {
  const { schedules } = req.body; // array of { dayOfWeek, startTime, endTime }

  if (!Array.isArray(schedules)) {
    return ApiResponse.error(res, 'Schedules must be an array of time slots', 400);
  }

  // Delete previous active availability and insert new
  await Availability.deleteMany({ mentor: req.user._id });

  const formattedSchedules = schedules.map((item) => ({
    mentor: req.user._id,
    dayOfWeek: item.dayOfWeek,
    startTime: item.startTime,
    endTime: item.endTime,
    isActive: item.isActive !== undefined ? item.isActive : true,
  }));

  const created = await Availability.insertMany(formattedSchedules);

  return ApiResponse.success(res, created, 'Availability updated successfully');
});

// @desc    Delete single availability schedule
// @route   DELETE /api/availability/:id
// @access  Private/Mentor
const deleteAvailabilitySlot = asyncHandler(async (req, res) => {
  const slot = await Availability.findOneAndDelete({
    _id: req.params.id,
    mentor: req.user._id,
  });

  if (!slot) {
    return ApiResponse.error(res, 'Availability slot not found', 404);
  }

  return ApiResponse.success(res, null, 'Availability slot removed');
});

module.exports = {
  getMentorAvailability,
  setAvailability,
  deleteAvailabilitySlot,
};
