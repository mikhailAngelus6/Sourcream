const axios = require('axios');

function get(url, config = {}) {
  const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
  const base = new URL(baseUrl);
  const target = new URL(url, base);
  target.pathname = target.pathname.replace(/\/{2,}/g, '/');
  if (target.origin !== base.origin || !target.pathname.startsWith('/v1/')) {
    throw new Error('Internal API requests must target this app under /v1.');
  }

  return axios.get(target.toString(), {
    ...config,
    timeout: config.timeout || 10000,
    headers: {
      'x-api-key': process.env.API_KEY,
      ...(config.headers || {})
    }
  });
}

module.exports = { get };
