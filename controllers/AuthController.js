const bcrypt = require('bcryptjs');
const { pool, isAuthConfigured, COOKIE_NAME, signToken, getUserFromRequest } = require('../helpers/NeonHelper');

function renderAuth(res, mode, error = null) {
  res.render('auth', {
    site_title: mode === 'login' ? 'Login | Sourcream' : 'Register | Sourcream',
    site_desc: 'Manage your Sourcream account and anime watchlist.',
    site_keyword: 'login, register, watchlist anime',
    site_url: res.req.domain,
    mode,
    error
  });
}

function isSecureRequest(req) {
  if (req && (req.secure || req.get('x-forwarded-proto') === 'https')) return true;
  const baseUrl = req?.app?.locals?.baseUrl || process.env.BASE_URL || '';
  return baseUrl.startsWith('https://');
}

function setAuthCookie(req, res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && isSecureRequest(req),
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

exports.loginPage = (req, res) => renderAuth(res, 'login');
exports.registerPage = (req, res) => renderAuth(res, 'register');

exports.login = async (req, res) => {
  if (!isAuthConfigured) {
    return renderAuth(res, 'login', 'Account login is unavailable in local mode without DATABASE_URL and JWT_SECRET.');
  }
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password) return renderAuth(res, 'login', 'Enter your email and password.');
    const { rows } = await pool.query('select * from public.users where email = $1', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return renderAuth(res, 'login', 'Incorrect email or password.');
    }
    setAuthCookie(req, res, signToken(user));
    res.redirect('/');
  } catch (error) {
    console.error('Neon login error:', error.message);
    renderAuth(res, 'login', process.env.NODE_ENV === 'development' ? error.message : 'The service is currently unavailable.');
  }
};

exports.register = async (req, res) => {
  if (!isAuthConfigured) {
    return renderAuth(res, 'register', 'Account registration is unavailable in local mode without DATABASE_URL and JWT_SECRET.');
  }
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (username.length < 3 || username.length > 32 || !validEmail || email.length > 254 || password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
      return renderAuth(res, 'register', 'Use a username from 3–32 characters, a valid email, and a password from 10–72 bytes.');
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `insert into public.users (username, email, password_hash)
       values ($1, $2, $3)
       on conflict (email) do nothing
       returning id, username, email`,
      [username, email, passwordHash]
    );
    if (!rows[0]) return renderAuth(res, 'register', 'This email is already registered.');
    setAuthCookie(req, res, signToken(rows[0]));
    res.redirect('/');
  } catch (error) {
    console.error('Neon register error:', error.message);
    renderAuth(res, 'register', process.env.NODE_ENV === 'development' ? error.message : 'The service is currently unavailable.');
  }
};

exports.logout = (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.redirect('/');
};

exports.attachUser = async (req, res, next) => {
  try {
    res.locals.currentUser = await getUserFromRequest(req);
  } catch (error) {
    res.locals.currentUser = null;
  }
  next();
};
