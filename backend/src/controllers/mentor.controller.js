const crypto = require('crypto');
const mongoose = require('mongoose');
const MentorProfile = require('../models/MentorProfile');
const User = require('../models/User');
const Availability = require('../models/Availability');
const Review = require('../models/Review');
const {
  searchMentors,
  searchAdminMentors,
  getApprovedMentorsForML,
  buildApprovedActiveFilter,
} = require('../services/mentorSearch.service');
const RecommendationService = require('../services/recommendation.service');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const deduplicateSchedules = (mentorUserId, availability = []) => {
  if (!Array.isArray(availability) || availability.length === 0) return [];
  const seen = new Set();
  const docs = [];
  for (const item of availability) {
    const day = parseInt(item.dayOfWeek, 10);
    const startTime = String(item.startTime || '').trim();
    const endTime = String(item.endTime || '').trim();
    if (
      Number.isNaN(day) ||
      day < 0 ||
      day > 6 ||
      !/^\d{2}:\d{2}$/.test(startTime) ||
      !/^\d{2}:\d{2}$/.test(endTime) ||
      startTime >= endTime
    ) {
      continue;
    }
    const key = `${day}-${startTime}`;
    if (seen.has(key)) continue;
    seen.add(key);
    docs.push({
      mentor: mentorUserId,
      dayOfWeek: day,
      startTime,
      endTime,
      isActive: item.isActive !== undefined ? Boolean(item.isActive) : true,
    });
  }
  return docs;
};

// @desc    Get all approved & active mentors with filtering, search & pagination
// @route   GET /api/mentors
// @access  Public
const getAllMentors = asyncHandler(async (req, res) => {
  const result = await searchMentors(req.query);
  return ApiResponse.paginated(
    res,
    result.mentors,
    result.page,
    result.limit,
    result.total,
    'Mentors retrieved successfully'
  );
});

// @desc    Submit external mentor application (creates User + pending MentorProfile + Availability)
// @route   POST /api/mentors/apply
// @access  Public
const applyAsMentor = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    email,
    password,
    avatar,
    bio,
    headline,
    jobTitle,
    company,
    yearsOfExperience,
    hourlyRate,
    linkedIn,
    website,
    expertise,
    domains,
    preferredMentoringDomains,
    skills,
    languages,
    about,
    careerGuidance,
    mentoringMode,
    availability,
  } = req.body;

  const normalizedEmail = String(email).trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return ApiResponse.error(res, 'An account with this email already exists', 400);
  }

  const resolvedBio = about || bio || '';
  const user = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: normalizedEmail,
    password,
    role: 'mentor',
    avatar: avatar ? avatar.trim() : '',
    bio: resolvedBio.slice(0, 500),
    isActive: true,
    isEmailVerified: true,
  });

  const derivedHeadline =
    (headline && headline.trim()) ||
    (jobTitle && company
      ? `${jobTitle.trim()} at ${company.trim()}`
      : jobTitle?.trim() || `${firstName.trim()} ${lastName.trim()} — ${expertise[0] || 'Tech'} Mentor`);

  let profile;
  try {
    profile = await MentorProfile.create({
      user: user._id,
      headline: derivedHeadline.slice(0, 120),
      expertise,
      domains: domains || [],
      preferredMentoringDomains: preferredMentoringDomains || [],
      skills: skills || [],
      company: company ? company.trim() : '',
      jobTitle: jobTitle ? jobTitle.trim() : '',
      yearsOfExperience: Number(yearsOfExperience) || 0,
      linkedIn: linkedIn ? linkedIn.trim() : '',
      website: website ? website.trim() : '',
      hourlyRate: Number(hourlyRate) || 0,
      languages: languages && languages.length > 0 ? languages : ['English'],
      about: resolvedBio,
      careerGuidance: careerGuidance || resolvedBio,
      mentoringMode: mentoringMode || '1-on-1 Video Call',
      isApproved: false,
      approvalStatus: 'pending',
      isActive: true,
      source: 'external',
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  let createdAvailability = [];
  const availDocs = deduplicateSchedules(user._id, availability);
  if (availDocs.length > 0) {
    createdAvailability = await Availability.insertMany(availDocs);
  }

  const populatedProfile = await MentorProfile.findById(profile._id).populate(
    'user',
    'firstName lastName email avatar bio isActive'
  );
  const token = generateToken(user._id);

  return ApiResponse.created(
    res,
    {
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        bio: user.bio,
      },
      profile: populatedProfile,
      availability: createdAvailability,
    },
    'Mentor application submitted successfully! It is now pending administrator review.'
  );
});

// @desc    Get mentor profile by ID or User ID (enforces approved/active for public learners)
// @route   GET /api/mentors/:id
// @access  Public (Optional Auth)
const getMentorById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return ApiResponse.error(res, 'Mentor not found', 404);
  }

  let profile = await MentorProfile.findById(id).populate(
    'user',
    'firstName lastName email avatar bio isActive'
  );

  if (!profile) {
    profile = await MentorProfile.findOne({ user: id }).populate(
      'user',
      'firstName lastName email avatar bio isActive'
    );
  }

  if (!profile) {
    return ApiResponse.error(res, 'Mentor not found', 404);
  }

  const isPubliclyVisible =
    profile.isApproved &&
    profile.isActive !== false &&
    profile.approvalStatus !== 'rejected' &&
    profile.user &&
    profile.user.isActive !== false;

  const isOwnerOrAdmin =
    req.user &&
    (req.user.role === 'admin' ||
      (profile.user && req.user._id.toString() === profile.user._id.toString()));

  if (!isPubliclyVisible && !isOwnerOrAdmin) {
    return ApiResponse.error(res, 'Mentor not found', 404);
  }

  const [availability, reviews] = await Promise.all([
    Availability.find({ mentor: profile.user._id, isActive: true }).sort({ dayOfWeek: 1, startTime: 1 }),
    Review.find({ mentor: profile.user._id })
      .populate('learner', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  return ApiResponse.success(
    res,
    {
      profile,
      availability,
      reviews,
    },
    'Mentor details retrieved successfully'
  );
});

// @desc    Get current logged in mentor profile
// @route   GET /api/mentors/profile/me
// @access  Private/Mentor
const getMyMentorProfile = asyncHandler(async (req, res) => {
  let profile = await MentorProfile.findOne({ user: req.user._id }).populate(
    'user',
    'firstName lastName email avatar bio isActive'
  );

  if (!profile) {
    profile = await MentorProfile.create({
      user: req.user._id,
      headline: `${req.user.firstName}'s Mentorship Profile`,
      expertise: ['Software Engineering'],
      isApproved: false,
      approvalStatus: 'pending',
      isActive: true,
      source: 'external',
    });
    profile = await profile.populate('user', 'firstName lastName email avatar bio isActive');
  }

  return ApiResponse.success(res, profile, 'My mentor profile retrieved');
});

// @desc    Create or update logged-in mentor's own profile
// @route   POST /api/mentors/profile
// @access  Private/Mentor
const createOrUpdateProfile = asyncHandler(async (req, res) => {
  const {
    headline,
    expertise,
    domains,
    preferredMentoringDomains,
    skills,
    company,
    jobTitle,
    yearsOfExperience,
    linkedIn,
    website,
    hourlyRate,
    currency,
    languages,
    about,
    careerGuidance,
    mentoringMode,
    avatar,
    bio,
  } = req.body;

  const userUpdates = {};
  if (avatar !== undefined) userUpdates.avatar = avatar;
  if (bio !== undefined) userUpdates.bio = bio;
  else if (about !== undefined) userUpdates.bio = String(about).slice(0, 500);

  if (Object.keys(userUpdates).length > 0) {
    await User.findByIdAndUpdate(req.user._id, { $set: userUpdates }, { runValidators: true });
  }

  const profileFields = {
    user: req.user._id,
    headline,
    expertise,
    domains,
    preferredMentoringDomains,
    skills,
    company,
    jobTitle,
    yearsOfExperience,
    linkedIn,
    website,
    hourlyRate,
    currency,
    languages,
    about,
    careerGuidance,
    mentoringMode,
  };

  Object.keys(profileFields).forEach(
    (key) => profileFields[key] === undefined && delete profileFields[key]
  );

  const existing = await MentorProfile.findOne({ user: req.user._id });
  if (!existing) {
    profileFields.isApproved = false;
    profileFields.approvalStatus = 'pending';
    profileFields.source = 'external';
  }

  const profile = await MentorProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: profileFields },
    { new: true, upsert: true, runValidators: true }
  ).populate('user', 'firstName lastName email avatar bio isActive');

  return ApiResponse.success(res, profile, 'Mentor profile saved successfully');
});

// @desc    Get top rated/featured approved mentors
// @route   GET /api/mentors/featured
// @access  Public
const getFeaturedMentors = asyncHandler(async (req, res) => {
  const filter = await buildApprovedActiveFilter();
  const mentors = await MentorProfile.find(filter)
    .populate('user', 'firstName lastName email avatar')
    .sort({ averageRating: -1, totalReviews: -1 })
    .limit(6);

  return ApiResponse.success(res, mentors, 'Featured mentors retrieved');
});

// @desc    Get mentor statistics
// @route   GET /api/mentors/stats/me
// @access  Private/Mentor
const getMentorStats = asyncHandler(async (req, res) => {
  const profile = await MentorProfile.findOne({ user: req.user._id });
  if (!profile) {
    return ApiResponse.error(res, 'Mentor profile not found', 404);
  }

  const reviews = await Review.find({ mentor: req.user._id });
  const totalReviews = reviews.length;
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  reviews.forEach((r) => {
    if (ratingDistribution[r.rating] !== undefined) {
      ratingDistribution[r.rating]++;
    }
  });

  return ApiResponse.success(
    res,
    {
      totalSessions: profile.totalSessions,
      averageRating: profile.averageRating,
      totalReviews,
      ratingDistribution,
    },
    'Mentor stats retrieved'
  );
});

// @desc    Get ML-powered mentor recommendations based on learner profile
// @route   GET /api/mentors/recommendations
// @access  Private (Learner or Admin)
const getRecommendedMentors = asyncHandler(async (req, res) => {
  const learner = await User.findById(req.user._id);
  const topN = parseInt(req.query.top_n, 10) || 5;

  const queryProfile = {
    interests: req.query.interests ? req.query.interests.split(',') : (learner?.interests || []),
    skills: req.query.skills ? req.query.skills.split(',') : (learner?.skills || []),
    careerGoals: req.query.careerGoals || learner?.careerGoals || '',
  };

  const results = await RecommendationService.getRecommendations(queryProfile, topN);

  return ApiResponse.success(
    res,
    results,
    `Top ${results.count} mentor recommendations generated`
  );
});

// @desc    Get non-PII approved mentors corpus for Flask ML service
// @route   GET /api/mentors/ml-corpus
// @access  Public (read-only non-PII mentor fields)
const getMLCorpus = asyncHandler(async (req, res) => {
  const mentors = await getApprovedMentorsForML();
  return ApiResponse.success(
    res,
    { count: mentors.length, mentors },
    'Approved mentor corpus retrieved'
  );
});

// ===================== ADMIN MENTOR MANAGEMENT =====================

// @desc    Get all mentors across all statuses (Admin only)
// @route   GET /api/mentors/admin/all
// @access  Private/Admin
const getAdminMentors = asyncHandler(async (req, res) => {
  const result = await searchAdminMentors(req.query);
  return res.status(200).json({
    success: true,
    message: 'Admin mentors retrieved successfully',
    data: result.mentors,
    counts: result.counts,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      pages: Math.ceil(result.total / result.limit),
    },
  });
});

// @desc    Admin manually adds a new mentor
// @route   POST /api/mentors/admin
// @access  Private/Admin
const adminCreateMentor = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    email,
    password,
    avatar,
    bio,
    headline,
    jobTitle,
    company,
    yearsOfExperience,
    hourlyRate,
    linkedIn,
    website,
    expertise,
    domains,
    preferredMentoringDomains,
    skills,
    languages,
    about,
    careerGuidance,
    mentoringMode,
    availability,
    isApproved = true,
  } = req.body;

  const normalizedEmail = String(email).trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return ApiResponse.error(res, 'An account with this email already exists', 400);
  }

  const rawPassword = password && password.length >= 6 ? password : crypto.randomBytes(12).toString('hex');
  const resolvedBio = about || bio || '';

  const user = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: normalizedEmail,
    password: rawPassword,
    role: 'mentor',
    avatar: avatar ? avatar.trim() : '',
    bio: resolvedBio.slice(0, 500),
    isActive: true,
    isEmailVerified: true,
  });

  const derivedHeadline =
    (headline && headline.trim()) ||
    (jobTitle && company
      ? `${jobTitle.trim()} at ${company.trim()}`
      : jobTitle?.trim() || `${firstName.trim()} ${lastName.trim()} — Tech Mentor`);

  let profile;
  try {
    profile = await MentorProfile.create({
      user: user._id,
      headline: derivedHeadline.slice(0, 120),
      expertise: expertise && expertise.length > 0 ? expertise : ['Software Engineering'],
      domains: domains || [],
      preferredMentoringDomains: preferredMentoringDomains || [],
      skills: skills || [],
      company: company ? company.trim() : '',
      jobTitle: jobTitle ? jobTitle.trim() : '',
      yearsOfExperience: Number(yearsOfExperience) || 0,
      linkedIn: linkedIn ? linkedIn.trim() : '',
      website: website ? website.trim() : '',
      hourlyRate: Number(hourlyRate) || 0,
      languages: languages && languages.length > 0 ? languages : ['English'],
      about: resolvedBio,
      careerGuidance: careerGuidance || resolvedBio,
      mentoringMode: mentoringMode || '1-on-1 Video Call',
      isApproved: Boolean(isApproved),
      approvalStatus: isApproved ? 'approved' : 'pending',
      isActive: true,
      source: 'admin',
      reviewedAt: isApproved ? new Date() : undefined,
      reviewedBy: isApproved ? req.user._id : undefined,
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  const availDocs = deduplicateSchedules(user._id, availability);
  if (availDocs.length > 0) {
    await Availability.insertMany(availDocs);
  }

  const populated = await MentorProfile.findById(profile._id).populate(
    'user',
    'firstName lastName email avatar bio isActive'
  );

  return ApiResponse.created(res, populated, 'Mentor created successfully');
});

// @desc    Admin edits an existing mentor profile and user details
// @route   PUT /api/mentors/admin/:id
// @access  Private/Admin
const adminUpdateMentor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return ApiResponse.error(res, 'Mentor not found', 404);
  }

  const profile = await MentorProfile.findById(id);
  if (!profile) {
    return ApiResponse.error(res, 'Mentor profile not found', 404);
  }

  const {
    firstName,
    lastName,
    avatar,
    bio,
    isActive,
    headline,
    jobTitle,
    company,
    yearsOfExperience,
    hourlyRate,
    linkedIn,
    website,
    expertise,
    domains,
    preferredMentoringDomains,
    skills,
    languages,
    about,
    careerGuidance,
    mentoringMode,
    approvalStatus,
    isApproved,
    availability,
  } = req.body;

  const userUpdates = {};
  if (firstName !== undefined) userUpdates.firstName = firstName.trim();
  if (lastName !== undefined) userUpdates.lastName = lastName.trim();
  if (avatar !== undefined) userUpdates.avatar = avatar.trim();
  if (bio !== undefined) userUpdates.bio = bio;
  if (isActive !== undefined) userUpdates.isActive = Boolean(isActive);

  if (Object.keys(userUpdates).length > 0) {
    await User.findByIdAndUpdate(profile.user, { $set: userUpdates }, { runValidators: true });
  }

  const profileUpdates = {
    headline,
    jobTitle,
    company,
    yearsOfExperience,
    hourlyRate,
    linkedIn,
    website,
    expertise,
    domains,
    preferredMentoringDomains,
    skills,
    languages,
    about,
    careerGuidance,
    mentoringMode,
    isActive,
  };

  if (approvalStatus !== undefined && ['pending', 'approved', 'rejected'].includes(approvalStatus)) {
    profileUpdates.approvalStatus = approvalStatus;
    profileUpdates.isApproved = approvalStatus === 'approved';
    profileUpdates.reviewedAt = new Date();
    profileUpdates.reviewedBy = req.user._id;
  } else if (isApproved !== undefined) {
    profileUpdates.isApproved = Boolean(isApproved);
    profileUpdates.approvalStatus = isApproved ? 'approved' : 'pending';
  }

  Object.keys(profileUpdates).forEach(
    (key) => profileUpdates[key] === undefined && delete profileUpdates[key]
  );

  const updated = await MentorProfile.findByIdAndUpdate(
    id,
    { $set: profileUpdates },
    { new: true, runValidators: true }
  ).populate('user', 'firstName lastName email avatar bio isActive');

  if (Array.isArray(availability)) {
    await Availability.deleteMany({ mentor: profile.user });
    const availDocs = deduplicateSchedules(profile.user, availability);
    if (availDocs.length > 0) {
      await Availability.insertMany(availDocs);
    }
  }

  return ApiResponse.success(res, updated, 'Mentor profile updated successfully');
});

// @desc    Approve a mentor application (Admin only)
// @route   PATCH /api/mentors/admin/:id/approve
// @access  Private/Admin
const approveMentor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return ApiResponse.error(res, 'Mentor not found', 404);
  }

  const profile = await MentorProfile.findByIdAndUpdate(
    id,
    {
      $set: {
        isApproved: true,
        approvalStatus: 'approved',
        isActive: true,
        rejectionReason: '',
        reviewedAt: new Date(),
        reviewedBy: req.user._id,
      },
    },
    { new: true }
  ).populate('user', 'firstName lastName email avatar bio isActive');

  if (!profile) {
    return ApiResponse.error(res, 'Mentor profile not found', 404);
  }

  if (profile.user) {
    await User.findByIdAndUpdate(profile.user._id, { $set: { isActive: true } });
    profile.user.isActive = true;
  }

  return ApiResponse.success(res, profile, 'Mentor approved and added to discovery & AI matching');
});

// @desc    Reject a mentor application (Admin only)
// @route   PATCH /api/mentors/admin/:id/reject
// @access  Private/Admin
const rejectMentor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return ApiResponse.error(res, 'Mentor not found', 404);
  }

  const reason = req.body?.reason ? String(req.body.reason).trim() : '';
  const profile = await MentorProfile.findByIdAndUpdate(
    id,
    {
      $set: {
        isApproved: false,
        approvalStatus: 'rejected',
        rejectionReason: reason,
        reviewedAt: new Date(),
        reviewedBy: req.user._id,
      },
    },
    { new: true }
  ).populate('user', 'firstName lastName email avatar bio isActive');

  if (!profile) {
    return ApiResponse.error(res, 'Mentor profile not found', 404);
  }

  return ApiResponse.success(res, profile, 'Mentor application rejected');
});

// @desc    Activate or deactivate a mentor profile (Admin only)
// @route   PATCH /api/mentors/admin/:id/toggle-status
// @access  Private/Admin
const toggleMentorStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return ApiResponse.error(res, 'Mentor not found', 404);
  }

  const profile = await MentorProfile.findById(id);
  if (!profile) {
    return ApiResponse.error(res, 'Mentor profile not found', 404);
  }

  const nextActive = profile.isActive === false;
  profile.isActive = nextActive;
  await profile.save();

  await User.findByIdAndUpdate(profile.user, { $set: { isActive: nextActive } });

  const populated = await MentorProfile.findById(id).populate(
    'user',
    'firstName lastName email avatar bio isActive'
  );

  return ApiResponse.success(
    res,
    populated,
    `Mentor ${nextActive ? 'activated' : 'deactivated'} successfully`
  );
});

// @desc    Delete a mentor profile and associated mentor account (Admin only)
// @route   DELETE /api/mentors/admin/:id
// @access  Private/Admin
const deleteMentor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return ApiResponse.error(res, 'Mentor not found', 404);
  }

  const profile = await MentorProfile.findById(id);
  if (!profile) {
    return ApiResponse.error(res, 'Mentor profile not found', 404);
  }

  const mentorUserId = profile.user;
  await MentorProfile.findByIdAndDelete(id);
  await Availability.deleteMany({ mentor: mentorUserId });

  const user = await User.findById(mentorUserId);
  if (user && user.role === 'mentor') {
    await User.findByIdAndDelete(mentorUserId);
  }

  return ApiResponse.success(res, { id }, 'Mentor profile deleted successfully');
});

module.exports = {
  getAllMentors,
  applyAsMentor,
  getMentorById,
  getMyMentorProfile,
  createOrUpdateProfile,
  getFeaturedMentors,
  getMentorStats,
  getRecommendedMentors,
  getMLCorpus,
  getAdminMentors,
  adminCreateMentor,
  adminUpdateMentor,
  approveMentor,
  rejectMentor,
  toggleMentorStatus,
  deleteMentor,
};
