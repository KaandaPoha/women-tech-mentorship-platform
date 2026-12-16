const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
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
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
    },
    sessionTopic: {
      type: String,
      required: true,
      maxlength: 200,
    },
    sessionDate: {
      type: Date,
      required: true,
    },
    hours: {
      type: Number,
      default: 1,
      min: 0,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

certificateSchema.index({ learner: 1, issuedAt: -1 });
certificateSchema.index({ mentor: 1 });

module.exports = mongoose.model('Certificate', certificateSchema);
