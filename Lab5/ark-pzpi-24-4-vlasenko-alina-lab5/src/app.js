const path = require('path');
const express = require('express');
const createApiRouter = require('./routes');
const createServices = require('./services');
const { errorHandler } = require('./errors');
const { resolveLocale } = require('./i18n');
const { jsonBodyLimit } = require('./config');

// Мова відповіді визначається заголовком Accept-Language
function detectLocale(req, res, next) {
  req.locale = resolveLocale(req.headers['accept-language']);
  next();
}

function createApp(db, services = createServices(db)) {
  const app = express();
  app.use(detectLocale);
  app.use(express.json({ limit: jsonBodyLimit }));
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use('/api', createApiRouter(db, services));
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
