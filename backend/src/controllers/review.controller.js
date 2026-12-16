const Review = require('../models/Review');
const Booking = require('../models/Booking');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Submit a review for a completed mentorship session
// @route   POST /api/reviews
// @access  Private/Learner
const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return ApiResponse.error(res, 'Rating must be an integer between 1 and 5', 400);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return ApiResponse.error(res, 'Booking not found', 404);
  }

  if (booking.learner.toString() !== req.user._id.toString()) {
    return ApiResponse.error(res, 'Only the learner who attended this session can leave a review', 403);
  }

  if (booking.status !== 'completed') {
    return ApiResponse.error(res, 'You can only review completed sessions', 400);
  }

  const existingReview = await Review.findOne({ booking: bookingId });
  if (existingReview) {
    return ApiResponse.error(res, 'You have already submitted a review for this session', 400);
  }

  const review = await Review.create({
    booking: bookingId,
    learner: req.user._id,
    mentor: booking.mentor,
    rating: parseInt(rating),
    comment: comment || '',
  });

  return ApiResponse.created(res, review, 'Review submitted successfully');
});

// @desc    Get all reviews for a specific mentor
// @route   GET /api/reviews/mentor/:mentorId
// @access  Public
const getMentorReviews = asyncHandler(async (req, res) => {
  const { mentorId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [reviews, total] = await Promise.all([
    Review.find({ mentor: mentorId })
      .populate('learner', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Review.countDocuments({ mentor: mentorId }),
  ]);

  return ApiResponse.paginated(res, reviews, page, limit, total, 'Reviews retrieved');
});

module.exports = {
  createReview,
  getMentorReviews,
};
