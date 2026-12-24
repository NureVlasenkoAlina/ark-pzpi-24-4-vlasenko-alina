// Збирання застосунку Express: статичні файли, API та обробка помилок
const path = require('path');
const express = require('express');
const createApiRouter = require('./routes');
const { errorHandler } = require('./errors');

function createApp(db) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use('/api', createApiRouter(db));
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
