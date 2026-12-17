const app = require('./src/app');
const { PORT, ML_SERVICE_URL } = require('./src/config/env');
const { connectDB } = require('./src/config/db');
const { syncSampleMentors } = require('./src/seed/syncSampleMentors');

/**
 * Wake the recommendation service in the background.
 *
 * Hosting platforms idle free services down, so the first /recommend call can
 * time out and quietly fall back to keyword matching. Pinging /health while the
 * API boots gives the ML service time to come up before anyone clicks. The
 * promise is deliberately not awaited: startup must never depend on it.
 */
const ML_WARMUP_ATTEMPTS = 4;
const ML_WARMUP_DELAY_MS = 15000;

const warmUpMlService = (attempt = 1) => {
  if (!ML_SERVICE_URL) return;
  fetch(`${ML_SERVICE_URL}/health`, { signal: AbortSignal.timeout(60000) })
    .then((res) => console.log(`ML service warm-up: ${res.status} from ${ML_SERVICE_URL}`))
    .catch((err) => {
      if (attempt < ML_WARMUP_ATTEMPTS) {
        console.warn(`ML service warm-up attempt ${attempt} failed (${err.message}); retrying in ${ML_WARMUP_DELAY_MS / 1000}s`);
        // unref: a pending retry must never hold the process open on shutdown
        setTimeout(() => warmUpMlService(attempt + 1), ML_WARMUP_DELAY_MS).unref();
      } else {
        console.warn(`ML service warm-up failed (${err.message}); keyword fallback stays available`);
      }
    });
};

const startServer = async () => {
  try {
    await connectDB();
    try {
      await syncSampleMentors({ log: true });
    } catch (syncErr) {
      console.warn('Warning during sample mentor sync:', syncErr.message);
    }
    const server = app.listen(PORT, () => {
      console.log(`Server running in mode on port ${PORT}`);
      warmUpMlService();
    });

    const gracefulShutdown = () => {
      console.log('Received kill signal, shutting down gracefully...');
      server.close(() => {
        console.log('Closed out remaining connections.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
