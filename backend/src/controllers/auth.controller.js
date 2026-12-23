const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const authUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  bio: user.bio,
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return ApiResponse.error(res, 'An account with this email already exists', 400);
  }

  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    role: role || 'learner',
  });

  // If user registered as a mentor, initialize a pending mentor profile skeleton
  if (user.role === 'mentor') {
    await MentorProfile.create({
      user: user._id,
      headline: `${firstName} ${lastName} — Mentor Applicant`,
      expertise: ['Software Engineering'],
      skills: [],
      jobTitle: '',
      company: '',
      yearsOfExperience: 0,
      about: '',
      isApproved: false,
      approvalStatus: 'pending',
      isActive: true,
      source: 'external',
    });
  }

  const token = generateToken(user._id);

  return ApiResponse.created(
    res,
    {
      token,
      user: authUser(user),
    },
    'User registered successfully'
  );
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    return ApiResponse.error(res, 'Invalid credentials', 401);
  }

  if (!user.isActive) {
    return ApiResponse.error(res, 'Your account has been deactivated', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return ApiResponse.error(res, 'Invalid credentials', 401);
  }

  // An account whose hash was made at an older cost would keep paying it on every
  // login. The plain password is only in hand here, so this is the one moment it can
  // be rewritten without asking the user for anything. A failed save must not block
  // a login that has already been authenticated.
  if (user.needsPasswordRehash()) {
    user.password = password;
    await user.save().catch((err) => console.warn('Password rehash skipped:', err.message));
  }

  const token = generateToken(user._id);

  return ApiResponse.success(
    res,
    {
      token,
      user: authUser(user),
    },
    'Login successful'
  );
});

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  let mentorProfile = null;

  if (user.role === 'mentor') {
    mentorProfile = await MentorProfile.findOne({ user: user._id });
  }

  return ApiResponse.success(
    res,
    {
      user: authUser(user),
      mentorProfile,
    },
    'Current user profile retrieved'
  );
});

// @desc    Update user details
// @route   PUT /api/auth/updatedetails
// @access  Private
const updateDetails = asyncHandler(async (req, res) => {
  const fieldsToUpdate = {
    firstName: req.body.firstName,
    lastName: req.body.lastName,
    avatar: req.body.avatar,
    bio: req.body.bio,
  };

  Object.keys(fieldsToUpdate).forEach(
    (key) => fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]
  );

  const updatedUser = await User.findByIdAndUpdate(req.user._id, fieldsToUpdate, {
    new: true,
    runValidators: true,
  });

  return ApiResponse.success(
    res,
    {
      user: authUser(updatedUser),
    },
    'Profile details updated successfully'
  );
});

// @desc    Update user password
// @route   PUT /api/auth/updatepassword
// @access  Private
const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return ApiResponse.error(res, 'Please provide both current and new password', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return ApiResponse.error(res, 'Current password is incorrect', 401);
  }

  user.password = newPassword;
  await user.save();

  const token = generateToken(user._id);
  return ApiResponse.success(res, { token }, 'Password updated successfully');
});

module.exports = {
  register,
  login,
  getMe,
  updateDetails,
  updatePassword,
};
