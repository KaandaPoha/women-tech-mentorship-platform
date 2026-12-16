const crypto = require('crypto');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const Commission = require('../models/Commission');
const Booking = require('../models/Booking');

const MAX_WALLET_AMOUNT = 100000;

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const httpError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const generateReference = (prefix = 'TXN') =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

/**
 * Get (or lazily create) a user's wallet.
 */
const getOrCreateWallet = async (userId, currency = 'USD') => {
  try {
    return await Wallet.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { user: userId, currency } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    // A concurrent request may have created the wallet between the upsert and the insert.
    if (error.code === 11000) {
      return Wallet.findOne({ user: userId });
    }
    throw error;
  }
};

/**
 * Apply an atomic increment to a wallet. When `requireBalance` is set, the update only
 * succeeds if the wallet holds at least that amount (returns null otherwise).
 */
const incrementWallet = async (userId, increments, { requireBalance = null } = {}) => {
  const filter = { user: userId };
  const update = { $inc: increments };
  if (requireBalance === null) {
    update.$setOnInsert = { currency: 'USD' };
    filter.balance = { $exists: true };
  } else {
    filter.balance = { $gte: requireBalance };
  }

  try {
    return await Wallet.findOneAndUpdate(filter, update, {
      new: true,
      upsert: requireBalance === null,
      setDefaultsOnInsert: true,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return Wallet.findOneAndUpdate(filter, update, { new: true });
  }
};

/**
 * Resolve the platform commission percentage (default 10%).
 */
const getCommissionPercent = async () => {
  const config = await Commission.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default', platformFeePercent: 10 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return Number(config?.platformFeePercent) || 0;
};

const calculateSessionCharges = async (amount) => {
  const feePercent = await getCommissionPercent();
  const safeAmount = round2(Math.max(0, Number(amount) || 0));
  const platformFee = round2((safeAmount * feePercent) / 100);
  const mentorEarning = round2(safeAmount - platformFee);
  return { amount: safeAmount, feePercent, platformFee, mentorEarning };
};

/**
 * Demo top-up. No real payment gateway is involved.
 */
const topUpWallet = async (userId, amount, { description = 'Wallet top-up (demo)' } = {}) => {
  const normalized = round2(Number(amount));
  if (!Number.isFinite(normalized) || normalized <= 0) {
    throw httpError('Please provide a valid amount greater than zero', 400);
  }
  if (normalized > MAX_WALLET_AMOUNT) {
    throw httpError(`Single top-up cannot exceed $${MAX_WALLET_AMOUNT.toLocaleString()}`, 400);
  }

  const wallet = await incrementWallet(userId, {
    balance: normalized,
    totalDeposited: normalized,
  });

  const transaction = await Transaction.create({
    user: userId,
    type: 'deposit',
    amount: normalized,
    currency: wallet.currency,
    description,
    reference: generateReference('TOPUP'),
    metadata: { channel: 'demo_gateway' },
  });

  return { wallet, transaction };
};

/**
 * Demo withdrawal of mentor earnings.
 */
const withdrawFromWallet = async (userId, amount) => {
  const normalized = round2(Number(amount));
  if (!Number.isFinite(normalized) || normalized <= 0) {
    throw httpError('Please provide a valid amount greater than zero', 400);
  }

  const wallet = await incrementWallet(
    userId,
    { balance: -normalized, totalWithdrawn: normalized },
    { requireBalance: normalized }
  );
  if (!wallet) {
    const existing = await getOrCreateWallet(userId);
    throw httpError(`Insufficient balance. Available: $${existing.balance.toFixed(2)}`, 400);
  }

  const transaction = await Transaction.create({
    user: userId,
    type: 'withdrawal',
    amount: normalized,
    currency: wallet.currency,
    description: 'Withdrawal to bank account (demo)',
    reference: generateReference('WDRW'),
    metadata: { channel: 'demo_bank_transfer' },
  });

  return { wallet, transaction };
};

/**
 * Charge the learner's wallet for a paid session and record the mentor's pending earning.
 * Free sessions (amount 0) are left untouched.
 */
const chargeBookingPayment = async (booking) => {
  const amount = round2(Number(booking.amount) || 0);
  if (amount <= 0 || booking.paymentStatus === 'paid') return null;

  const charges = await calculateSessionCharges(amount);
  const reference = generateReference('SESSION');

  // Deduct atomically first (guards against a negative balance), then claim the booking.
  const learnerWallet = await incrementWallet(
    booking.learner,
    { balance: -amount, totalSpent: amount },
    { requireBalance: amount }
  );
  if (!learnerWallet) {
    const current = await getOrCreateWallet(booking.learner, booking.currency);
    throw httpError(
      `Insufficient wallet balance. This session costs $${amount.toFixed(2)} but your wallet has $${current.balance.toFixed(2)}. Please add funds to your wallet.`,
      402
    );
  }

  const claimed = await Booking.findOneAndUpdate(
    { _id: booking._id, paymentStatus: { $ne: 'paid' } },
    {
      $set: {
        amount,
        platformFee: charges.platformFee,
        mentorEarning: charges.mentorEarning,
        paymentStatus: 'paid',
        paymentReference: reference,
      },
    },
    { new: true }
  );
  if (!claimed) {
    // Another request already paid this booking — undo our deduction.
    await incrementWallet(booking.learner, { balance: amount, totalSpent: -amount });
    return null;
  }

  booking.amount = amount;
  booking.platformFee = charges.platformFee;
  booking.mentorEarning = charges.mentorEarning;
  booking.paymentStatus = 'paid';
  booking.paymentReference = reference;

  await Transaction.create({
    user: booking.learner,
    type: 'session_payment',
    amount,
    currency: booking.currency,
    description: `Session payment — ${booking.topic}`,
    reference,
    metadata: { bookingId: booking._id },
  });

  await Transaction.create({
    user: booking.mentor,
    type: 'session_earning',
    amount: charges.mentorEarning,
    currency: booking.currency,
    status: 'pending',
    description: `Projected earning for session "${booking.topic}" (released on completion)`,
    reference,
    metadata: {
      bookingId: booking._id,
      platformFee: charges.platformFee,
      feePercent: charges.feePercent,
    },
  });

  return charges;
};

/**
 * Release the mentor's earning to their wallet when the session is completed.
 */
const releaseBookingEarning = async (booking) => {
  if (booking.paymentStatus !== 'paid' || booking.earningReleased) return null;

  const earning = round2(Number(booking.mentorEarning) || 0);

  // Claim the release atomically so it can only happen once per booking.
  const claimed = await Booking.findOneAndUpdate(
    { _id: booking._id, paymentStatus: 'paid', earningReleased: false },
    { $set: { earningReleased: true } },
    { new: true }
  );
  if (!claimed) return null;
  booking.earningReleased = true;

  await getOrCreateWallet(booking.mentor, booking.currency);

  if (earning > 0) {
    await incrementWallet(booking.mentor, { balance: earning, totalEarned: earning });

    // Reuse the projected earning transaction instead of recording the amount twice.
    const released = await Transaction.findOneAndUpdate(
      {
        user: booking.mentor,
        type: 'session_earning',
        status: 'pending',
        'metadata.bookingId': booking._id,
      },
      {
        $set: {
          status: 'completed',
          description: `Earnings released — ${booking.topic}`,
        },
      },
      { new: true }
    );

    if (!released) {
      await Transaction.create({
        user: booking.mentor,
        type: 'session_earning',
        amount: earning,
        currency: booking.currency,
        status: 'completed',
        description: `Earnings released — ${booking.topic}`,
        reference: generateReference('EARN'),
        metadata: { bookingId: booking._id, platformFee: booking.platformFee },
      });
    }
  }

  return earning;
};

/**
 * Refund a paid session back to the learner's wallet.
 */
const refundBookingPayment = async (booking) => {
  if (booking.paymentStatus !== 'paid') return null;

  // Completed sessions have already paid out the mentor — refunding them would create money.
  if (booking.status === 'completed' || booking.earningReleased) {
    throw httpError('Completed sessions with released earnings cannot be refunded', 400);
  }

  const amount = round2(Number(booking.amount) || 0);

  const claimed = await Booking.findOneAndUpdate(
    {
      _id: booking._id,
      paymentStatus: 'paid',
      status: { $ne: 'completed' },
      earningReleased: { $ne: true },
    },
    { $set: { paymentStatus: 'refunded' } },
    { new: true }
  );
  if (!claimed) return null;
  booking.paymentStatus = 'refunded';

  await getOrCreateWallet(booking.learner, booking.currency);
  await incrementWallet(booking.learner, { balance: amount });
  await Wallet.updateOne(
    { user: booking.learner },
    [
      {
        $set: {
          totalSpent: {
            $max: [0, { $round: [{ $subtract: ['$totalSpent', amount] }, 2] }],
          },
        },
      },
    ]
  );

  await Transaction.create({
    user: booking.learner,
    type: 'refund',
    amount,
    currency: booking.currency,
    description: `Refund — ${booking.topic}`,
    reference: generateReference('REFND'),
    metadata: { bookingId: booking._id },
  });

  await Transaction.updateMany(
    {
      user: booking.mentor,
      type: 'session_earning',
      status: 'pending',
      'metadata.bookingId': booking._id,
    },
    { $set: { status: 'failed' } }
  );

  return amount;
};

/**
 * Get the user's wallet along with their recent transactions.
 */
const getWalletSummary = async (user) => {
  const wallet = await getOrCreateWallet(user._id);
  const transactions = await Transaction.find({ user: user._id })
    .sort({ createdAt: -1 })
    .limit(50);

  let mentorStats = null;
  if (user.role === 'mentor') {
    const [completedSessions, paidSessions] = await Promise.all([
      Booking.countDocuments({ mentor: user._id, status: 'completed' }),
      Booking.countDocuments({ mentor: user._id, status: 'completed', paymentStatus: 'paid' }),
    ]);
    mentorStats = { completedSessions, paidSessions };
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const weekTransactions = await Transaction.find({
    user: user._id,
    createdAt: { $gte: sevenDaysAgo },
  });

  const weekTotals = weekTransactions.reduce(
    (acc, txn) => {
      if (txn.type === 'deposit' && txn.status === 'completed') acc.deposits += txn.amount;
      if (txn.type === 'session_payment' && txn.status === 'completed') acc.spent += txn.amount;
      if (txn.type === 'session_earning' && txn.status === 'completed') acc.earned += txn.amount;
      return acc;
    },
    { deposits: 0, spent: 0, earned: 0 }
  );

  return {
    wallet,
    transactions,
    mentorStats,
    weekTotals: {
      deposits: round2(weekTotals.deposits),
      spent: round2(weekTotals.spent),
      earned: round2(weekTotals.earned),
    },
  };
};

module.exports = {
  getOrCreateWallet,
  getCommissionPercent,
  calculateSessionCharges,
  topUpWallet,
  withdrawFromWallet,
  chargeBookingPayment,
  releaseBookingEarning,
  refundBookingPayment,
  getWalletSummary,
};
