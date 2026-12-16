const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
    },
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      maxlength: 1000,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Recalculate mentor's average rating after saving a review
reviewSchema.post('save', async function () {
  const MentorProfile = mongoose.model('MentorProfile');
  const stats = await mongoose.model('Review').aggregate([
    { $match: { mentor: this.mentor } },
    {
      $group: {
        _id: '$mentor',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await MentorProfile.findOneAndUpdate(
      { user: this.mentor },
      {
        averageRating: Math.round(stats[0].averageRating * 10) / 10,
        totalReviews: stats[0].totalReviews,
      }
    );
  }
});

reviewSchema.index({ mentor: 1 });
reviewSchema.index({ learner: 1 });

module.exports = mongoose.model('Review', reviewSchema);
