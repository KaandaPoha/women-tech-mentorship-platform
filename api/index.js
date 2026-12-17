/**
 * Vercel entry point for the Express API.
 *
 * On Render the API runs as a long-lived process (server.js starts it). Vercel
 * instead calls a function per request, so this file hands each request to the
 * same Express app, which is untouched: the only difference is that the database
 * connection is opened once and reused (connectDBOnce) rather than per request.
 *
 * Routing, in full, because it is the part that breaks silently:
 *
 *   - A file in `api/` answers its own name and nothing deeper, so `api/index.js`
 *     serves `/api` only. A request for `/api/auth/login` would never reach it.
 *   - `vercel.json` therefore rewrites `/api/:path*` to `/api`. Vercel passes the
 *     function the *destination*, appending the source's named segments as query
 *     parameters — the same rule as its own documented example, where
 *     `/resize/:width/:height` reaches `/api/sharp?width=800&height=600`.
 *   - So `/api/auth/login` arrives as `/api?path=auth/login`, and Express — which
 *     already owns the whole `/api` tree — gets it back below via `restorePath`.
 *
 * Nothing here requires a package itself — mongoose is reached through
 * backend/src/config/db.js — so the function only needs backend/node_modules,
 * which is what the install command in vercel.json puts in place.
 */

const app = require('../backend/src/app');
const { connectDBOnce } = require('../backend/src/config/db');
const { syncSampleMentors } = require('../backend/src/seed/syncSampleMentors');

/**
 * Opens the connection and tops up the sample mentors, once per instance.
 *
 * It is a function rather than a promise created at module load on purpose: a
 * deployment that starts while Atlas is refusing its IP must not stay broken for
 * as long as the instance lives. If the attempt fails, the next request tries
 * again — the fix (an allow-list entry, a corrected variable) takes effect on the
 * next page load instead of after the instance happens to be recycled.
 */
let ready = null;

const ensureReady = () => {
  if (!ready) {
    ready = (async () => {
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
    })().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
};

const decode = (value) => {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
};

const readQuery = (query) =>
  query
    .split('&')
    .filter(Boolean)
    .map((part) => {
      const split = part.indexOf('=');
      return [
        decode(split === -1 ? part : part.slice(0, split)),
        decode(split === -1 ? '' : part.slice(split + 1)),
      ];
    });

// The keys Vercel appends a rewritten path under, plus the numbered captures a
// pattern without names would produce. None of them is a query parameter this API
// uses, so recognising them cannot swallow a real filter.
const isCaptured = (key) =>
  key === 'path' || key === 'path[]' || key === 'route' || key === 'slug' || key === 'param' || /^\d+$/.test(key);

/**
 * Gives Express the path it expects.
 *
 * Normally Vercel has already handed over the full original path and this returns
 * the URL untouched. When it arrives as the rewrite destination instead, the
 * captured segments are put back as a path and every other query parameter is
 * carried across, so filters, pagination and `?top_n=` keep working.
 */
const restorePath = (url) => {
  const mark = url.indexOf('?');
  const pathname = mark === -1 ? url : url.slice(0, mark);
  const query = mark === -1 ? '' : url.slice(mark + 1);

  if (pathname !== '/api') return url;

  const pairs = readQuery(query);
  // An unmatched `$1` can arrive as an empty value or the literal "undefined".
  const tail = pairs
    .filter(([key]) => isCaptured(key))
    .map(([, value]) => value)
    .filter((value) => value && value !== 'undefined');
  const kept = pairs
    .filter(([key]) => !isCaptured(key))
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`);

  const path = tail.length ? `/api/${tail.join('/').replace(/^\/+/, '')}` : '/api';
  return kept.length ? `${path}?${kept.join('&')}` : path;
};

// The driver's message can name hosts and the connection string, so it is kept out
// of a public response unless a deployment asks for it (EXPOSE_DB_ERROR=1) —
// otherwise read it in the function logs: Vercel → Deployments → Runtime Logs.
const exposeDatabaseError = process.env.EXPOSE_DB_ERROR === '1';

// A 503 has two causes, and the person reading it is usually the one who can fix
// it, so say which one applies. On Vercel with no MONGODB_URI at all there is no
// point blaming the network; everywhere else the connection exists and was refused.
const databaseUnavailableMessage = () => {
  if (process.env.VERCEL && !process.env.MONGODB_URI) {
    return 'Database is not configured: add MONGODB_URI in Vercel → Settings → Environment Variables, then redeploy.';
  }
  return 'Database unreachable: in MongoDB Atlas → Network Access allow access from anywhere (0.0.0.0/0), and check the password in MONGODB_URI.';
};

module.exports = async (req, res) => {
  try {
    await ensureReady();
  } catch (err) {
    // A clear answer beats a stack trace: this is almost always a wrong or
    // missing MONGODB_URI, or an Atlas IP allow-list that excludes Vercel.
    console.error('Backend initialisation failed:', err.message);
    const body = {
      success: false,
      message: databaseUnavailableMessage(),
    };
    if (exposeDatabaseError) {
      body.detail = String(err.message).replace(/\/\/[^@/]*@/g, '//***@').slice(0, 200);
    }
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(body));
    return;
  }
  req.url = restorePath(req.url || '/api');
  return app(req, res);
};
