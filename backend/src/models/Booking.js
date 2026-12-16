const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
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
    date: {
      type: Date,
      required: [true, 'Booking date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
    },
    topic: {
      type: String,
      required: [true, 'Session topic is required'],
      maxlength: 200,
    },
    message: {
      type: String,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'],
      default: 'pending',
    },
    meetingLink: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      maxlength: 1000,
      default: '',
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    paymentStatus: {
      type: String,
      enum: ['free', 'paid', 'refunded'],
      default: 'free',
    },
    platformFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    mentorEarning: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentReference: {
      type: String,
      default: '',
    },
    earningReleased: {
      type: Boolean,
      default: false,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
bookingSchema.index({ learner: 1, status: 1 });
bookingSchema.index({ mentor: 1, status: 1 });
bookingSchema.index({ date: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
