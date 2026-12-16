const MentorProfile = require('../models/MentorProfile');
const User = require('../models/User');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseListParam = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.flatMap((v) => String(v).split(',')).map((s) => s.trim()).filter(Boolean);
  }
  return String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

const buildApprovedActiveFilter = async () => {
  const activeUsers = await User.find({ isActive: true, role: 'mentor' }).select('_id');
  const activeUserIds = activeUsers.map((u) => u._id);

  return {
    user: { $in: activeUserIds },
    isApproved: true,
    isActive: { $ne: false },
    $or: [{ approvalStatus: 'approved' }, { approvalStatus: { $exists: false } }],
  };
};

/**
 * Search approved & active mentors by keyword, expertise, skills, experience, rating, etc.
 */
const searchMentors = async (query = {}) => {
  const {
    search,
    expertise,
    skills,
    minRating,
    maxRate,
    minExperience,
    maxExperience,
    language,
    page = 1,
    limit = 12,
    sortBy = 'averageRating',
    sortOrder = 'desc',
  } = query;

  const baseFilter = await buildApprovedActiveFilter();
  const andClauses = [baseFilter];

  // Keyword search across mentor profile fields and mentor user names
  if (search && String(search).trim()) {
    const trimmed = String(search).trim();
    const regex = new RegExp(escapeRegex(trimmed), 'i');

    const matchingUsers = await User.find({
      isActive: true,
      role: 'mentor',
      $or: [{ firstName: regex }, { lastName: regex }],
    }).select('_id');
    const matchingUserIds = matchingUsers.map((u) => u._id);

    andClauses.push({
      $or: [
        { user: { $in: matchingUserIds } },
        { headline: regex },
        { company: regex },
        { jobTitle: regex },
        { expertise: regex },
        { skills: regex },
        { domains: regex },
        { about: regex },
      ],
    });
  }

  // Filter by expertise (supports comma-separated or array, case-insensitive)
  const expertiseTerms = parseListParam(expertise);
  if (expertiseTerms.length > 0) {
    andClauses.push({
      expertise: { $in: expertiseTerms.map((term) => new RegExp(escapeRegex(term), 'i')) },
    });
  }

  // Filter by skills (supports comma-separated or array, case-insensitive)
  const skillTerms = parseListParam(skills);
  if (skillTerms.length > 0) {
    andClauses.push({
      skills: { $in: skillTerms.map((term) => new RegExp(escapeRegex(term), 'i')) },
    });
  }

  // Filter by minimum rating
  if (minRating !== undefined && minRating !== '') {
    const parsedRating = parseFloat(minRating);
    if (!Number.isNaN(parsedRating)) {
      andClauses.push({ averageRating: { $gte: parsedRating } });
    }
  }

  // Filter by max hourly rate
  if (maxRate !== undefined && maxRate !== '') {
    const parsedRate = parseFloat(maxRate);
    if (!Number.isNaN(parsedRate)) {
      andClauses.push({ hourlyRate: { $lte: parsedRate } });
    }
  }

  // Filter by experience range
  if (minExperience !== undefined && minExperience !== '') {
    const parsedMinExp = parseInt(minExperience, 10);
    if (!Number.isNaN(parsedMinExp)) {
      andClauses.push({ yearsOfExperience: { $gte: parsedMinExp } });
    }
  }

  if (maxExperience !== undefined && maxExperience !== '') {
    const parsedMaxExp = parseInt(maxExperience, 10);
    if (!Number.isNaN(parsedMaxExp)) {
      andClauses.push({ yearsOfExperience: { $lte: parsedMaxExp } });
    }
  }

  // Filter by language
  const languageTerms = parseListParam(language);
  if (languageTerms.length > 0) {
    andClauses.push({
      languages: { $in: languageTerms.map((term) => new RegExp(escapeRegex(term), 'i')) },
    });
  }

  const filter = andClauses.length === 1 ? andClauses[0] : { $and: andClauses };

  const allowedSortFields = ['averageRating', 'yearsOfExperience', 'hourlyRate', 'createdAt', 'totalSessions'];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'averageRating';
  const sort = { [safeSortBy]: sortOrder === 'asc' ? 1 : -1, createdAt: -1 };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [mentors, total] = await Promise.all([
    MentorProfile.find(filter)
      .populate('user', 'firstName lastName email avatar bio isActive')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    MentorProfile.countDocuments(filter),
  ]);

  return { mentors, total, page: pageNum, limit: limitNum };
};

/**
 * Admin mentor search — returns mentors across all approval and active statuses.
 */
const searchAdminMentors = async (query = {}) => {
  const {
    search,
    approvalStatus,
    isActive,
    source,
    expertise,
    skills,
    minExperience,
    page = 1,
    limit = 15,
  } = query;

  const andClauses = [];

  if (approvalStatus && ['pending', 'approved', 'rejected'].includes(approvalStatus)) {
    andClauses.push({ approvalStatus });
  }

  if (isActive === 'true' || isActive === true) {
    andClauses.push({ isActive: { $ne: false } });
  } else if (isActive === 'false' || isActive === false) {
    andClauses.push({ isActive: false });
  }

  if (source && ['sample', 'external', 'admin'].includes(source)) {
    andClauses.push({ source });
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    const matchingUsers = await User.find({
      $or: [{ firstName: regex }, { lastName: regex }, { email: regex }],
    }).select('_id');
    const matchingUserIds = matchingUsers.map((u) => u._id);

    andClauses.push({
      $or: [
        { user: { $in: matchingUserIds } },
        { headline: regex },
        { company: regex },
        { jobTitle: regex },
        { expertise: regex },
        { skills: regex },
      ],
    });
  }

  const expertiseTerms = parseListParam(expertise);
  if (expertiseTerms.length > 0) {
    andClauses.push({
      expertise: { $in: expertiseTerms.map((term) => new RegExp(escapeRegex(term), 'i')) },
    });
  }

  const skillTerms = parseListParam(skills);
  if (skillTerms.length > 0) {
    andClauses.push({
      skills: { $in: skillTerms.map((term) => new RegExp(escapeRegex(term), 'i')) },
    });
  }

  if (minExperience !== undefined && minExperience !== '') {
    const parsedMinExp = parseInt(minExperience, 10);
    if (!Number.isNaN(parsedMinExp)) {
      andClauses.push({ yearsOfExperience: { $gte: parsedMinExp } });
    }
  }

  const filter = andClauses.length > 0 ? { $and: andClauses } : {};
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [mentors, total, pendingCount, approvedCount, rejectedCount, inactiveCount] = await Promise.all([
    MentorProfile.find(filter)
      .populate('user', 'firstName lastName email avatar bio isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    MentorProfile.countDocuments(filter),
    MentorProfile.countDocuments({ approvalStatus: 'pending' }),
    MentorProfile.countDocuments({ approvalStatus: 'approved', isApproved: true, isActive: { $ne: false } }),
    MentorProfile.countDocuments({ approvalStatus: 'rejected' }),
    MentorProfile.countDocuments({ isActive: false }),
  ]);

  return {
    mentors,
    total,
    page: pageNum,
    limit: limitNum,
    counts: {
      pending: pendingCount,
      approved: approvedCount,
      rejected: rejectedCount,
      inactive: inactiveCount,
    },
  };
};

/**
 * Retrieve all approved and active mentors from MongoDB formatted for the ML recommender.
 * Does NOT include sensitive user PII like email or password.
 */
const getApprovedMentorsForML = async () => {
  const filter = await buildApprovedActiveFilter();

  const profiles = await MentorProfile.find(filter)
    .populate('user', 'firstName lastName avatar bio isActive')
    .sort({ averageRating: -1, createdAt: -1 });

  return profiles
    .filter((m) => m.user && m.user.isActive !== false)
    .map((m) => {
      const fullName = `${m.user.firstName || ''} ${m.user.lastName || ''}`.trim() || 'Tech Mentor';
      return {
        _id: m._id.toString(),
        mentor_id: m._id.toString(),
        user_id: m.user._id.toString(),
        sample_mentor_id: m.sampleMentorId || null,
        source: m.source || 'external',
        name: fullName,
        avatar: m.user.avatar || '',
        linkedIn: m.linkedIn || '',
        job_title: m.jobTitle || m.headline || 'Tech Mentor',
        company: m.company || '',
        professional_domain: (m.domains && m.domains[0]) || (m.expertise && m.expertise[0]) || 'Technology',
        areas_of_expertise: (m.expertise || []).join(', '),
        technical_skills: (m.skills || []).join(', '),
        career_guidance: m.careerGuidance || m.about || m.user.bio || '',
        preferred_mentoring_domains: (m.preferredMentoringDomains || m.domains || []).join(', '),
        mentoring_mode: m.mentoringMode || '1-on-1 Video Call',
        languages: (m.languages || ['English']).join(', '),
        years_of_experience: Number(m.yearsOfExperience) || 0,
        hourly_rate: Number(m.hourlyRate) || 0,
        average_rating: Number(m.averageRating) || 0,
        total_reviews: Number(m.totalReviews) || 0,
        updated_at: m.updatedAt ? m.updatedAt.toISOString() : '',
      };
    });
};

module.exports = {
  searchMentors,
  searchAdminMentors,
  getApprovedMentorsForML,
  buildApprovedActiveFilter,
};
