const mongoose = require('mongoose');

const mentorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    headline: {
      type: String,
      required: [true, 'Professional headline is required'],
      maxlength: 120,
    },
    expertise: {
      type: [String],
      required: [true, 'At least one area of expertise is required'],
      validate: [arr => arr.length > 0, 'At least one area of expertise is required'],
    },
    domains: {
      type: [String],
      default: [],
    },
    preferredMentoringDomains: {
      type: [String],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    company: {
      type: String,
      default: '',
    },
    jobTitle: {
      type: String,
      default: '',
    },
    yearsOfExperience: {
      type: Number,
      min: 0,
      default: 0,
    },
    linkedIn: {
      type: String,
      default: '',
    },
    website: {
      type: String,
      default: '',
    },
    hourlyRate: {
      type: Number,
      min: 0,
      default: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    languages: {
      type: [String],
      default: ['English'],
    },
    about: {
      type: String,
      maxlength: 2000,
      default: '',
    },
    careerGuidance: {
      type: String,
      maxlength: 2000,
      default: '',
    },
    mentoringMode: {
      type: String,
      default: '1-on-1 Video Call',
    },
    totalSessions: {
      type: Number,
      default: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    isApproved: {
      type: Boolean,
      default: false,
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    rejectionReason: {
      type: String,
      maxlength: 500,
      default: '',
    },
    reviewedAt: {
      type: Date,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    source: {
      type: String,
      enum: ['sample', 'external', 'admin'],
      default: 'external',
    },
    sampleMentorId: {
      type: String,
      sparse: true,
      unique: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for search and filtering
mentorProfileSchema.index({ expertise: 1 });
mentorProfileSchema.index({ skills: 1 });
mentorProfileSchema.index({ domains: 1 });
mentorProfileSchema.index({ averageRating: -1 });
mentorProfileSchema.index({ yearsOfExperience: 1 });
mentorProfileSchema.index({ approvalStatus: 1, isApproved: 1, isActive: 1 });
mentorProfileSchema.index({ '$**': 'text' });

module.exports = mongoose.model('MentorProfile', mentorProfileSchema);
