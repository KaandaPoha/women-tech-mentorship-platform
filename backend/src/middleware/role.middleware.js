const ApiResponse = require('../utils/apiResponse');

/**
 * Restrict access to specific roles.
 * @param  {...string} roles - Allowed roles (e.g., 'admin', 'mentor')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.error(res, 'Not authenticated', 401);
    }

    if (!roles.includes(req.user.role)) {
      return ApiResponse.error(
        res,
        `Role '${req.user.role}' is not authorized to access this resource`,
        403
      );
    }

    next();
  };
};

module.exports = { authorize };
