const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const routes = require('./routes');
const { errorHandler } = require('./middleware/error.middleware');
const { CLIENT_URL } = require('./config/env');
const ApiResponse = require('./utils/apiResponse');

const app = express();

// CLIENT_URL may name several origins, comma-separated, so a deployment can
// allow its own frontend URL alongside localhost during setup. Splitting and
// scheme normalisation live in config/env.js.
const allowedOrigins = CLIENT_URL.split(',');

// Security and utility middleware. Mentor avatars come from ui-avatars.com and the
// fonts from Google, so images and styles must be allowed over https — the
// defaults would strip the avatars when the frontend is served from this origin.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      'img-src': ["'self'", 'data:', 'https:'],
      // The app is also served over plain http when hosted locally or behind a
      // tunnel that terminates TLS elsewhere; forcing https upgrades breaks the
      // bundle in those cases
      'upgrade-insecure-requests': null,
    },
  },
}));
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

// Single-origin mode: if a production frontend build is present, serve it from
// the same origin as the API. That makes one port (and one link) serve the whole
// app, and it takes CORS out of the picture because the browser never crosses
// origins. Local development is unaffected — Vite serves the frontend itself and
// this folder is simply absent.
const FRONTEND_DIST = path.join(__dirname, '../../frontend/dist');
if (fs.existsSync(path.join(FRONTEND_DIST, 'index.html'))) {
  app.use(express.static(FRONTEND_DIST));
  // Any other GET is a client-side route, so hand it the single-page shell
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

// 404 handler
app.use((req, res) => {
  return ApiResponse.error(res, `Route ${req.originalUrl} not found`, 404);
});

// Global error handler
app.use(errorHandler);

module.exports = app;
