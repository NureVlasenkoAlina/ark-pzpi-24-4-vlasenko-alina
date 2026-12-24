// Головний маршрутизатор API: підключає маршрути окремих частин
const express = require('express');
const createAuthRouter = require('./auth');
const createUsersRouter = require('./users');
const createHousesRouter = require('./houses');
const createCrudRouter = require('./crud');
const createResources = require('./resources');
const createStatsRouter = require('./stats');

function createApiRouter(db) {
  const api = express.Router();
  api.use('/auth', createAuthRouter(db));
  api.use('/users', createUsersRouter(db));
  // Маршрут /houses/near має бути перед /houses/:id
  api.use('/houses', createHousesRouter(db));
  for (const [name, resource] of Object.entries(createResources(db))) {
    api.use(`/${name}`, createCrudRouter(db.collection(name), name, resource));
  }
  api.use('/stats', createStatsRouter(db));
  return api;
}

module.exports = createApiRouter;
