/**
 * Vercel entry point for the Express API.
 *
 * On Render the API runs as a long-lived process (server.js starts it). Vercel
 * instead calls a function per request, so this file hands each request to the
 * same Express app, which is untouched: the only difference is that the database
 * connection is opened once and reused (connectDBOnce) rather than per request.
 *
 * Nothing here requires a package itself — mongoose is reached through
 * backend/src/config/db.js — so the function only needs backend/node_modules,
 * which is what the install command in vercel.json puts in place.
 */

const app = require('../backend/src/app');
const { connectDBOnce } = require('../backend/src/config/db');
const { syncSampleMentors } = require('../backend/src/seed/syncSampleMentors');

const ready = (async () => {
  await connectDBOnce();
  try {
    // Keeps the recommender corpus in step with the repository: the 55 sample
    // mentors appear on an empty database without anyone running the seed script.
    // Harmless when the collection already matches, and skipped (with a warning)
    // if the data file is not part of the function bundle.
    await syncSampleMentors({ log: false });
  } catch (err) {
    console.warn('Sample mentor sync skipped:', err.message);
  }
})();

// Marks the rejection as handled, so a failed first connection can never surface
// as an unhandled rejection on an instance that has not been called yet. The
// request handler below still awaits `ready` and therefore still sees the error.
ready.catch(() => {});

module.exports = async (req, res) => {
  try {
    await ready;
  } catch (err) {
    // A clear answer beats a stack trace: this is almost always a wrong or
    // missing MONGODB_URI, or an Atlas IP allow-list that excludes Vercel.
    console.error('Backend initialisation failed:', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: false,
      message: 'Database unavailable. Check MONGODB_URI and the Atlas network access list.',
    }));
    return;
  }
  return app(req, res);
};
