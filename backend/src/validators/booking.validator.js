const { body } = require('express-validator');

const createBookingValidator = [
  body('mentorId')
    .notEmpty().withMessage('Mentor ID is required')
    .isMongoId().withMessage('Invalid Mentor ID'),
  body('date')
    .notEmpty().withMessage('Date is required')
    .isISO8601().withMessage('Date must be a valid date'),
  body('startTime')
    .notEmpty().withMessage('Start time is required')
    .matches(/^\d{2}:\d{2}$/).withMessage('Start time must be HH:MM format'),
  body('endTime')
    .notEmpty().withMessage('End time is required')
    .matches(/^\d{2}:\d{2}$/).withMessage('End time must be HH:MM format'),
  body('topic')
    .trim()
    .notEmpty().withMessage('Topic is required')
    .isLength({ max: 200 }).withMessage('Topic cannot exceed 200 characters'),
  body('message')
    .optional()
    .isLength({ max: 500 }).withMessage('Message cannot exceed 500 characters'),
];

const updateBookingStatusValidator = [
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(['confirmed', 'completed', 'cancelled', 'rejected'])
    .withMessage('Invalid status value'),
  body('cancellationReason')
    .optional()
    .isLength({ max: 500 }).withMessage('Cancellation reason cannot exceed 500 characters'),
];

module.exports = { createBookingValidator, updateBookingStatusValidator };
