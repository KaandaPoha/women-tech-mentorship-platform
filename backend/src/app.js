const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const { errorHandler } = require('./middleware/error.middleware');
const { CLIENT_URL } = require('./config/env');
const ApiResponse = require('./utils/apiResponse');

const app = express();

// CLIENT_URL may name several origins, comma-separated, so a deployment can
// allow its own frontend URL alongside localhost during setup
const allowedOrigins = CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean);

// Security and utility middleware
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    // requests without an Origin header (health checks, curl, mobile apps) pass
    if (!origin) {
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Refusing the CORS header is silent in the browser's network tab, so say it
    // in the log; a blocked origin is almost always a mis-set CLIENT_URL
    console.warn(`CORS blocked origin ${origin} (allowed: ${allowedOrigins.join(', ')})`);
    return callback(null, false);
  },
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  return ApiResponse.success(res, { status: 'healthy', timestamp: new Date().toISOString() }, 'System operational');
});

// API routes
app.use('/api', routes);

// 404 handler
app.use((req, res) => {
  return ApiResponse.error(res, `Route ${req.originalUrl} not found`, 404);
});

// Global error handler
app.use(errorHandler);

module.exports = app;
