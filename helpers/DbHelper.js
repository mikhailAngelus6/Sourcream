const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;
const isDbConfigured = Boolean(connectionString);

let pool = null;

if (isDbConfigured) {
  pool = new Pool({
    connectionString,
    ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
    enableChannelBinding: connectionString.includes('channel_binding=require'),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  pool.on('error', (err) => {
    console.error('[NeonDB] Unexpected pool error:', err.message);
  });
} else {
  console.warn('[DB] DATABASE_URL is not configured. Running in local mode without account/watchlist persistence.');
}

module.exports = { pool, isDbConfigured };
