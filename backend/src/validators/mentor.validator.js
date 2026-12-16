const { body } = require('express-validator');

const optionalUrlValidator = (field, label) =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage(`${label} must be a valid URL starting with http:// or https://`);

const mentorProfileFieldsValidator = [
  body('headline')
    .optional()
    .trim()
    .isLength({ max: 120 }).withMessage('Headline cannot exceed 120 characters'),
  body('expertise')
    .isArray({ min: 1 }).withMessage('At least one area of expertise is required'),
  body('expertise.*')
    .isString().trim().notEmpty().withMessage('Each expertise item must be a non-empty string'),
  body('skills')
    .optional()
    .isArray().withMessage('Skills must be an array'),
  body('skills.*')
    .optional()
    .isString().trim().withMessage('Each skill must be a string'),
  body('domains')
    .optional()
    .isArray().withMessage('Domains must be an array'),
  body('preferredMentoringDomains')
    .optional()
    .isArray().withMessage('Preferred mentoring domains must be an array'),
  body('company')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Company name cannot exceed 100 characters'),
  body('jobTitle')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Job title cannot exceed 100 characters'),
  body('yearsOfExperience')
    .optional()
    .isInt({ min: 0, max: 80 }).withMessage('Years of experience must be a valid non-negative number'),
  body('hourlyRate')
    .optional()
    .isFloat({ min: 0 }).withMessage('Hourly rate must be a non-negative number'),
  body('about')
    .optional()
    .isLength({ max: 2000 }).withMessage('Professional bio cannot exceed 2000 characters'),
  body('bio')
    .optional()
    .isLength({ max: 2000 }).withMessage('Bio cannot exceed 2000 characters'),
  body('languages')
    .optional()
    .isArray().withMessage('Languages must be an array'),
  optionalUrlValidator('linkedIn', 'LinkedIn profile'),
  optionalUrlValidator('avatar', 'Profile photo URL'),
  optionalUrlValidator('website', 'Website'),
];

const availabilityArrayValidator = [
  body('availability')
    .optional()
    .isArray().withMessage('Availability must be an array of time windows'),
  body('availability.*.dayOfWeek')
    .optional()
    .isInt({ min: 0, max: 6 }).withMessage('Day of week must be between 0 (Sunday) and 6 (Saturday)'),
  body('availability.*.startTime')
    .optional()
    .matches(/^\d{2}:\d{2}$/).withMessage('Start time must be in HH:MM format'),
  body('availability.*.endTime')
    .optional()
    .matches(/^\d{2}:\d{2}$/).withMessage('End time must be in HH:MM format'),
];

const mentorProfileValidator = [
  body('headline')
    .trim()
    .notEmpty().withMessage('Professional headline is required')
    .isLength({ max: 120 }).withMessage('Headline cannot exceed 120 characters'),
  ...mentorProfileFieldsValidator.slice(1),
];

const mentorApplicationValidator = [
  body('firstName')
    .trim()
    .notEmpty().withMessage('First name is required')
    .isLength({ max: 50 }).withMessage('First name cannot exceed 50 characters'),
  body('lastName')
    .trim()
    .notEmpty().withMessage('Last name is required')
    .isLength({ max: 50 }).withMessage('Last name cannot exceed 50 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required')
    .isEmail().withMessage('Please enter a valid email address'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('company')
    .trim()
    .notEmpty().withMessage('Company or organization is required')
    .isLength({ max: 100 }).withMessage('Company name cannot exceed 100 characters'),
  body('yearsOfExperience')
    .notEmpty().withMessage('Years of experience is required')
    .isInt({ min: 0, max: 80 }).withMessage('Years of experience must be a valid non-negative number'),
  body('about')
    .optional({ values: 'falsy' })
    .isLength({ max: 2000 }).withMessage('Professional bio cannot exceed 2000 characters'),
  ...mentorProfileFieldsValidator,
  ...availabilityArrayValidator,
];

const adminCreateMentorValidator = [
  body('firstName')
    .trim()
    .notEmpty().withMessage('First name is required')
    .isLength({ max: 50 }).withMessage('First name cannot exceed 50 characters'),
  body('lastName')
    .trim()
    .notEmpty().withMessage('Last name is required')
    .isLength({ max: 50 }).withMessage('Last name cannot exceed 50 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required')
    .isEmail().withMessage('Please enter a valid email address'),
  body('password')
    .optional({ values: 'falsy' })
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ...mentorProfileFieldsValidator,
  ...availabilityArrayValidator,
];

const adminUpdateMentorValidator = [
  body('firstName')
    .optional()
    .trim()
    .notEmpty().withMessage('First name cannot be empty')
    .isLength({ max: 50 }).withMessage('First name cannot exceed 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .notEmpty().withMessage('Last name cannot be empty')
    .isLength({ max: 50 }).withMessage('Last name cannot exceed 50 characters'),
  body('expertise')
    .optional()
    .isArray({ min: 1 }).withMessage('At least one area of expertise is required'),
  ...mentorProfileFieldsValidator.filter((_v, i) => i !== 1 && i !== 2),
  ...availabilityArrayValidator,
];

module.exports = {
  mentorProfileValidator,
  mentorApplicationValidator,
  adminCreateMentorValidator,
  adminUpdateMentorValidator,
};
