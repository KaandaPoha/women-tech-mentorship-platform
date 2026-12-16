const express = require('express');
const router = express.Router();
const {
  createNewBooking,
  getMyBookings,
  getBookingById,
  updateStatus,
} = require('../controllers/booking.controller');
const {
  createBookingValidator,
  updateBookingStatusValidator,
} = require('../validators/booking.validator');
const { validate } = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');

router.post('/', protect, createBookingValidator, validate, createNewBooking);
router.get('/', protect, getMyBookings);
router.get('/:id', protect, getBookingById);
router.patch('/:id/status', protect, updateBookingStatusValidator, validate, updateStatus);

module.exports = router;
