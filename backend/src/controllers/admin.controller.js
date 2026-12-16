const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const Booking = require('../models/Booking');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const Certificate = require('../models/Certificate');
const Conversation = require('../models/Conversation');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Platform-wide overview for the admin dashboard
// @route   GET /api/admin/overview
// @access  Private/Admin
const getOverview = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalLearners,
    totalMentors,
    activeMentors,
    pendingMentors,
    totalBookings,
    pendingBookings,
    completedBookings,
    totalCertificates,
    totalConversations,
    walletAgg,
    paidAgg,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'learner' }),
    User.countDocuments({ role: 'mentor' }),
    MentorProfile.countDocuments({ isApproved: true, isActive: true }),
    MentorProfile.countDocuments({ approvalStatus: 'pending' }),
    Booking.countDocuments({}),
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ status: 'completed' }),
    Certificate.countDocuments({}),
    Conversation.countDocuments({}),
    Wallet.aggregate([
      {
        $group: {
          _id: null,
          totalBalance: { $sum: '$balance' },
          totalDeposited: { $sum: '$totalDeposited' },
          totalEarned: { $sum: '$totalEarned' },
          totalSpent: { $sum: '$totalSpent' },
          totalWithdrawn: { $sum: '$totalWithdrawn' },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { paymentStatus: 'paid', status: 'completed' } },
      {
        $group: {
          _id: null,
          grossVolume: { $sum: '$amount' },
          platformFees: { $sum: '$platformFee' },
          mentorPayouts: { $sum: '$mentorEarning' },
        },
      },
    ]),
  ]);

  const wallets = walletAgg[0] || {
    totalBalance: 0,
    totalDeposited: 0,
    totalEarned: 0,
    totalSpent: 0,
    totalWithdrawn: 0,
  };
  const paid = paidAgg[0] || { grossVolume: 0, platformFees: 0, mentorPayouts: 0 };

  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

  return ApiResponse.success(
    res,
    {
      users: {
        total: totalUsers,
        learners: totalLearners,
        mentors: totalMentors,
        activeMentors,
        pendingMentors,
      },
      sessions: {
        total: totalBookings,
        pending: pendingBookings,
        completed: completedBookings,
      },
      certificates: totalCertificates,
      conversations: totalConversations,
      finances: {
        walletBalances: round2(wallets.totalBalance),
        totalDeposited: round2(wallets.totalDeposited),
        totalEarned: round2(wallets.totalEarned),
        totalSpent: round2(wallets.totalSpent),
        totalWithdrawn: round2(wallets.totalWithdrawn),
        grossSessionVolume: round2(paid.grossVolume),
        platformFees: round2(paid.platformFees),
        mentorPayouts: round2(paid.mentorPayouts),
      },
    },
    'Admin overview retrieved'
  );
});

// @desc    All bookings across the platform
// @route   GET /api/admin/bookings
// @access  Private/Admin
const getAllBookings = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('learner', 'firstName lastName email avatar')
      .populate('mentor', 'firstName lastName email avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return ApiResponse.paginated(res, bookings, page, limit, total, 'All bookings retrieved');
});

// @desc    All wallets with platform totals
// @route   GET /api/admin/wallets
// @access  Private/Admin
const getAllWallets = asyncHandler(async (req, res) => {
  const wallets = await Wallet.find()
    .populate('user', 'firstName lastName email role avatar')
    .sort({ balance: -1 })
    .limit(300);

  const summaryAgg = await Wallet.aggregate([
    {
      $group: {
        _id: null,
        totalBalance: { $sum: '$balance' },
        totalDeposited: { $sum: '$totalDeposited' },
        totalEarned: { $sum: '$totalEarned' },
        totalSpent: { $sum: '$totalSpent' },
        totalWithdrawn: { $sum: '$totalWithdrawn' },
      },
    },
  ]);

  const recentTransactions = await Transaction.find()
    .populate('user', 'firstName lastName role')
    .sort({ createdAt: -1 })
    .limit(25);

  const rawSummary = summaryAgg[0] || {};
  const summary = {
    totalBalance: Math.round((rawSummary.totalBalance || 0) * 100) / 100,
    totalDeposited: Math.round((rawSummary.totalDeposited || 0) * 100) / 100,
    totalEarned: Math.round((rawSummary.totalEarned || 0) * 100) / 100,
    totalSpent: Math.round((rawSummary.totalSpent || 0) * 100) / 100,
    totalWithdrawn: Math.round((rawSummary.totalWithdrawn || 0) * 100) / 100,
  };

  return ApiResponse.success(
    res,
    { wallets, summary, recentTransactions },
    'Wallets retrieved successfully'
  );
});

module.exports = { getOverview, getAllBookings, getAllWallets };
