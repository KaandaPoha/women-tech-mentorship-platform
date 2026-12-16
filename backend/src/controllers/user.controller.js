const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get current user or specific user profile
// @route   GET /api/users/profile/:id?
// @access  Private
const getUserProfile = asyncHandler(async (req, res) => {
  const userId = req.params.id || req.user._id;
  const user = await User.findById(userId).select('-password');

  if (!user) {
    return ApiResponse.error(res, 'User not found', 404);
  }

  return ApiResponse.success(res, user, 'User profile retrieved');
});

// @desc    Update learner profile (interests, skills, career goals)
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = asyncHandler(async (req, res) => {
  const allowedUpdates = [
    'firstName',
    'lastName',
    'bio',
    'avatar',
    'interests',
    'skills',
    'careerGoals',
    'background',
  ];

  const updates = {};
  allowedUpdates.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  }).select('-password');

  return ApiResponse.success(res, updatedUser, 'Profile updated successfully');
});

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
const getAllUsers = asyncHandler(async (req, res) => {
  const { role, page = 1, limit = 20, search } = req.query;
  const query = {};

  if (role) query.role = role;
  if (search) {
    query.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    User.countDocuments(query),
  ]);

  return ApiResponse.paginated(res, users, page, limit, total, 'Users retrieved successfully');
});

// @desc    Toggle user active status (Admin only)
// @route   PATCH /api/users/:id/toggle-status
// @access  Private/Admin
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return ApiResponse.error(res, 'User not found', 404);
  }

  user.isActive = !user.isActive;
  await user.save();

  return ApiResponse.success(
    res,
    { id: user._id, isActive: user.isActive },
    `User ${user.isActive ? 'activated' : 'deactivated'} successfully`
  );
});

module.exports = {
  getUserProfile,
  updateUserProfile,
  getAllUsers,
  toggleUserStatus,
};
