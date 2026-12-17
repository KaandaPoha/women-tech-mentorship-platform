const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

// Hosts sometimes supply their own hostname without a scheme (Render's
// RENDER_EXTERNAL_HOSTNAME does). Normalise so a bare host still produces a
// usable URL: https for a real host, http for localhost.
const withScheme = (value) => {
  if (/^https?:\/\//i.test(value)) return value;
  return `${/^(localhost|127\.0\.0\.1)/i.test(value) ? 'http' : 'https'}://${value}`;
};

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/women-tech-mentorship',
  JWT_SECRET: process.env.JWT_SECRET || 'default_secret_change_me',
  JWT_EXPIRE: process.env.JWT_EXPIRE || '7d',
  EMAIL_HOST: process.env.EMAIL_HOST,
  EMAIL_PORT: process.env.EMAIL_PORT || 587,
  EMAIL_USER: process.env.EMAIL_USER,
  EMAIL_PASS: process.env.EMAIL_PASS,
  CLIENT_URL: clientUrl
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map(withScheme)
    .join(','),
  ML_SERVICE_URL: withScheme(mlServiceUrl).replace(/\/+$/, ''),
};
