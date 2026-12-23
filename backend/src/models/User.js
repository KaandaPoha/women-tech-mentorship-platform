const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      maxlength: 50,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['learner', 'mentor', 'admin'],
      default: 'learner',
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      maxlength: 500,
      default: '',
    },
    interests: {
      type: [String],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    careerGoals: {
      type: String,
      maxlength: 1000,
      default: '',
    },
    background: {
      type: String,
      maxlength: 500,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: true,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    emailVerificationLastSent: {
      type: Date,
      select: false,
    },
    emailVerificationSentCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for full name
userSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Cost of the bcrypt hash. 10 is the usual default and takes about 80 ms on the
// hardware a serverless function gets; 12 takes about 340 ms, which is most of a
// login's time budget and buys nothing outside a GPU cracking rig.
const BCRYPT_ROUNDS = 10;

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * True when the stored hash was made with a cost other than BCRYPT_ROUNDS.
 *
 * bcrypt reads the cost from the hash itself, so an account created at 12 keeps
 * paying 340 ms per login even after the setting changes (a higher number is the
 * older, slower cost here; a lower one is weaker and gets raised). The login
 * handler calls this and rewrites the hash the first time it holds the plain
 * password, which moves existing accounts over without asking anyone to reset.
 */
userSchema.methods.needsPasswordRehash = function () {
  try {
    return bcrypt.getRounds(this.password) !== BCRYPT_ROUNDS;
  } catch (err) {
    return false;
  }
};

module.exports = mongoose.model('User', userSchema);
