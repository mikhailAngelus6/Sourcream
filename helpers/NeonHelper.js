// NeonDB-backed helper. Keeps the old function names so existing controllers
// keep working, while allowing local/desktop mode without PostgreSQL or JWT_SECRET.
const jwt = require('jsonwebtoken');
const { pool, isDbConfigured } = require('./DbHelper');

const rawSecret = process.env.JWT_SECRET || '';
const hasValidJwtSecret = rawSecret && Buffer.byteLength(rawSecret, 'utf8') >= 32;
const JWT_SECRET = hasValidJwtSecret ? rawSecret : null;
const isAuthConfigured = Boolean(isDbConfigured && pool && JWT_SECRET);
const COOKIE_NAME = 'sb_access_token';

if (isDbConfigured && !hasValidJwtSecret) {
  console.warn('[Auth] JWT_SECRET is missing or shorter than 32 bytes. Account login is disabled until configured.');
}

function signToken(user) {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured with at least 32 bytes to sign tokens.');
  }
  return jwt.sign(
    { sub: user.id, email: user.email, username: user.username },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function getSupabase() {
  return {
    from(table) {
      return {
        async select() {
          if (!pool) return { data: [], error: new Error('Database is not configured.') };
          const { rows } = await pool.query(`select * from public.${table}`);
          return { data: rows, error: null };
        }
      };
    }
  };
}

async function getUserFromRequest(req) {
  if (!isAuthConfigured) return null;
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
  isDbConfigured,
  isAuthConfigured,
  JWT_SECRET,
  COOKIE_NAME,
  signToken,
  getSupabase,
  getUserFromRequest
};
