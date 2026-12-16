const mongoose = require('mongoose');

/**
 * Platform-wide commission configuration (single document with key 'default').
 */
const commissionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    platformFeePercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 50,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Commission', commissionSchema);
