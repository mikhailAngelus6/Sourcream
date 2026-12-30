const authAttempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_AUTH_ATTEMPTS = 10;

function authRateLimit(req, res, next) {
  const now = Date.now();
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  let state = authAttempts.get(ip);
  if (!state || now >= state.resetAt) {
    state = { count: 0, resetAt: now + WINDOW_MS };
    authAttempts.set(ip, state);
  }
  state.count += 1;
  if (authAttempts.size > 10000) {
    for (const [key, value] of authAttempts) if (now >= value.resetAt) authAttempts.delete(key);
  }
  if (state.count > MAX_AUTH_ATTEMPTS) {
    res.set('Retry-After', String(Math.ceil((state.resetAt - now) / 1000)));
    return res.status(429).send('Too many sign-in attempts. Please try again later.');
  }
  next();
}

function sameOriginMutation(req, res, next) {
  const origin = req.get('origin');
  if (!origin) return next();
  try {
    const baseUrl = req.app?.locals?.baseUrl || process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    const expected = new URL(baseUrl).origin;
    if (new URL(origin).origin !== expected) {
      return res.status(403).json({ success: false, message: 'Request origin is not allowed.' });
    }
  } catch (_) {
    return res.status(403).json({ success: false, message: 'Request origin is not allowed.' });
  }
  next();
}

module.exports = { authRateLimit, sameOriginMutation };
