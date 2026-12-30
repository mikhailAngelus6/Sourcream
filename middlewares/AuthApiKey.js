const crypto = require('crypto');

const apiKeyMiddleware = (req, res, next) => {
  const configuredKey = process.env.API_KEY;
  if (!configuredKey) {
    return res.status(503).json({ message: 'API authentication is not configured.' });
  }

  const suppliedKeys = Array.isArray(req.headers['x-api-key'])
    ? req.headers['x-api-key']
    : [req.headers['x-api-key']];
  const expected = Buffer.from(configuredKey, 'utf8');
  const isValid = suppliedKeys.some(key => {
    if (typeof key !== 'string') return false;
    const supplied = Buffer.from(key, 'utf8');
    return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
  });

  if (!isValid) {
    return res.status(403).json({ message: 'A valid API key is required.' });
  }

  next();
};

module.exports = apiKeyMiddleware;
