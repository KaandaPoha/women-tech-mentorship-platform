const Transaction = require('../models/Transaction');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const {
  getWalletSummary,
  topUpWallet,
  withdrawFromWallet,
} = require('../services/wallet.service');

// @desc    Get the logged-in user's wallet, stats and recent transactions
// @route   GET /api/wallet/me
// @access  Private
const getMyWallet = asyncHandler(async (req, res) => {
  const summary = await getWalletSummary(req.user);
  return ApiResponse.success(res, summary, 'Wallet retrieved successfully');
});

// @desc    Demo top-up (no real payment gateway)
// @route   POST /api/wallet/add-money
// @access  Private
const addMoney = asyncHandler(async (req, res) => {
  const { amount } = req.body;
  const { wallet, transaction } = await topUpWallet(req.user._id, amount);

  return ApiResponse.success(
    res,
    { wallet, transaction },
    `$${transaction.amount.toFixed(2)} added to your wallet (demo)`
  );
});

// @desc    Demo withdrawal to a bank account
// @route   POST /api/wallet/withdraw
// @access  Private (mentor)
const withdraw = asyncHandler(async (req, res) => {
  if (req.user.role !== 'mentor') {
    return ApiResponse.error(res, 'Only mentors can withdraw earnings', 403);
  }

  const { amount } = req.body;
  const { wallet, transaction } = await withdrawFromWallet(req.user._id, amount);

  return ApiResponse.success(
    res,
    { wallet, transaction },
    `$${transaction.amount.toFixed(2)} withdrawal requested (demo)`
  );
});

// @desc    Paginated transaction history for the logged-in user
// @route   GET /api/wallet/transactions
// @access  Private
const getMyTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const filter = { user: req.user._id };
  if (req.query.type) filter.type = req.query.type;

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  return ApiResponse.paginated(res, transactions, page, limit, total, 'Transactions retrieved');
});

module.exports = { getMyWallet, addMoney, withdraw, getMyTransactions };
