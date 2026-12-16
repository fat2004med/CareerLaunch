const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const env = require('./config/env');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'same-site' },
    contentSecurityPolicy: { directives: { 'script-src': ["'self'"], 'worker-src': ["'self'", 'blob:'], 'img-src': ["'self'", 'data:', 'blob:'], 'connect-src': ["'self'"] } },
  }));
  app.use(cors({ origin: env.CLIENT_URL.split(',').map((s) => s.trim()), credentials: false }));
  app.use(express.json({ limit: '2mb' }));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: env.NODE_ENV === 'test' ? 100000 : 300, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use('/api', routes);
  app.use('/api', (_req, res) => res.status(404).json({ error: { message: 'Endpoint not found' } }));
  // Serve the built React app in production (npm run build in /client)
  const dist = path.join(__dirname, '..', 'client', 'dist');
  if (env.NODE_ENV === 'production' && fs.existsSync(dist)) {
    // The coding sandbox worker gets its own CSP: it may evaluate learner code but has no network access.
    app.get('/sandbox-worker.js', (_req, res) => {
      res.set('Content-Security-Policy', "default-src 'none'; script-src 'self' 'unsafe-eval'; connect-src 'none'");
      res.sendFile(path.join(dist, 'sandbox-worker.js'));
    });
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use(errorHandler);
  return app;
}
module.exports = { createApp };
