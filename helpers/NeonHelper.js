// NeonDB-backed helper. Keeps the old function names so existing controllers
// keep working, but auth and data are now served by Postgres via `pg`.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('./DbHelper');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error('JWT_SECRET is required. Configure it in .env before starting the server.');
if (Buffer.byteLength(JWT_SECRET, 'utf8') < 32) throw new Error('JWT_SECRET must contain at least 32 bytes.');
const COOKIE_NAME = 'sb_access_token';

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, username: user.username },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function getSupabase() {
  // No client object needed anymore; queries go straight through the pool.
  // Exposed for callers that used to do getSupabase().from(...). Kept minimal.
  return {
    from(table) {
      return {
        async select() {
          const { rows } = await pool.query(`select * from public.${table}`);
          return { data: rows, error: null };
        }
      };
    }
  };
}

async function getUserFromRequest(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const { rows } = await pool.query(
      'select id, username, email, created_at, censor_mature_covers from public.users where id = $1',
      [payload.sub]
    );
    return rows[0] || null;
  } catch (error) {
    return null;
  }
}

module.exports = {
  pool,
  JWT_SECRET,
  COOKIE_NAME,
  signToken,
  getSupabase,
  getUserFromRequest
};
