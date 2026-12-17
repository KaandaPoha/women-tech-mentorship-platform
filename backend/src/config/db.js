const mongoose = require('mongoose');
const { MONGODB_URI } = require('./env');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(MONGODB_URI);
    // The database name is part of the log line on purpose: one cluster often
    // holds several projects, and which database this process writes to is the
    // difference between the demo data and someone else's.
    console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

/**
 * The long-lived-process flavour of connectDB, for serverless hosts.
 *
 * Vercel calls the app once per HTTP request, from an instance that is frozen
 * between requests but not restarted. Opening a connection per request would
 * exhaust MongoDB's connection limit within a few hundred page views, so the
 * connection is opened on the first request and the same one is reused; the
 * promise is cached, so concurrent requests share a single attempt.
 *
 * It throws instead of calling process.exit: the instance has to stay alive to
 * answer with an error, and a failed attempt is cleared from the cache so the
 * next request can retry rather than being stuck on a rejected promise.
 */
let pendingConnection = null;

const connectDBOnce = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!pendingConnection) {
    pendingConnection = mongoose
      .connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .then((conn) => {
        console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((error) => {
        pendingConnection = null;
        throw error;
      });
  }
  return pendingConnection;
};

module.exports = { connectDB, connectDBOnce };
