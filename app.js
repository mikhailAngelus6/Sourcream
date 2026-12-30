require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const http = require('http');
const path = require('path');
const ApiKeyMiddleware = require('./middlewares/AuthApiKey');
const { setupSocket } = require('./middlewares/Socket');
const AuthController = require('./controllers/AuthController');

// Global crash prevention guards (only installed once)
if (!global.__sourcreamErrorGuardsInstalled) {
  global.__sourcreamErrorGuardsInstalled = true;
  process.on('uncaughtException', (err) => {
    console.error('[UNCAUGHT EXCEPTION]:', err?.message || err);
  });
  process.on('unhandledRejection', (reason) => {
    console.error('[UNHANDLED REJECTION]:', reason?.message || reason);
  });
}

function createApp(options = {}) {
  const app = express();
  app.locals.baseUrl = options.baseUrl || process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

  app.use(bodyParser.urlencoded({ extended: true, limit: '100kb' }));
  app.use(bodyParser.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.set('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.use(express.static(path.join(__dirname, 'public')));

  app.use((req, res, next) => {
    const baseUrl = app.locals.baseUrl || process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    try {
      req.domain = new URL(baseUrl).host;
    } catch (_) {
      req.domain = 'localhost';
    }
    next();
  });
  app.use(AuthController.attachUser);

  const Web = require('./routes/Web');
  app.use('/', Web);

  const Api = require('./routes/Api');
  app.use('/v1', ApiKeyMiddleware, Api);

  const NotFoundPage = require('./controllers/404Controller');
  app.use((req, res) => {
    NotFoundPage.index(req, res);
  });

  // Global Express error handler to prevent crashing on unhandled route errors
  app.use((err, req, res, next) => {
    console.error('Unhandled Route Error:', err.message);
    if (!res.headersSent) {
      res.status(500).render('500', {
        site_title: 'Terjadi Kesalahan | Sourcream',
        site_desc: 'Sedang ada kendala, coba sesaat lagi.',
        site_keyword: 'error',
        site_url: req.domain || 'localhost'
      });
    }
  });

  return app;
}

function startServer(options = {}) {
  const {
    host = process.env.HOST || '0.0.0.0',
    port = Number.isInteger(options.port) ? options.port : Number(process.env.PORT || 3000),
    chatFile = process.env.CHAT_DATA_FILE,
    allowEphemeralApiKey = false
  } = options;

  if (allowEphemeralApiKey && !process.env.API_KEY) {
    process.env.API_KEY = crypto.randomBytes(32).toString('hex');
  }
  if (chatFile) {
    process.env.CHAT_DATA_FILE = chatFile;
  }

  const app = createApp(options);
  const server = http.createServer(app);
  const io = setupSocket(server, {
    chatFile,
    corsOrigin: options.corsOrigin
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.removeListener('error', reject);
      const address = server.address();
      const boundPort = typeof address === 'object' && address ? address.port : port;
      const urlHost = host === '0.0.0.0' || host === '::' ? 'localhost' : host;
      const baseUrl = options.baseUrl || `http://${urlHost}:${boundPort}`;

      app.locals.baseUrl = baseUrl;
      process.env.BASE_URL = baseUrl;
      process.env.PORT = String(boundPort);

      console.log(`Server running on ${baseUrl}`);

      resolve({
        app,
        server,
        io,
        port: boundPort,
        host,
        baseUrl,
        close: () =>
          new Promise((done) => {
            io.close(() => {
              server.close(() => done());
            });
          })
      });
    });
  });
}

if (require.main === module) {
  startServer({
    allowEphemeralApiKey: !process.env.API_KEY
  }).catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
