const { validationResult } = require('express-validator');
const ApiResponse = require('../utils/apiResponse');

/**
 * Middleware that checks express-validator results and returns 400 if invalid.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    return ApiResponse.error(res, 'Validation failed', 400, messages);
  }
  next();
};

module.exports = { validate };
