const express = require('express');
const { authenticate } = require('../security');
const createAuthRouter = require('./auth');
const createMeRouter = require('./me');
const createUsersRouter = require('./users');
const createAdminRouter = require('./admin');
const createHousesRouter = require('./houses');
const createRuleCheckRouter = require('./rules-check');
const createCrudRouter = require('./crud');
const createResources = require('./resources');
const createStatsRouter = require('./stats');

function createApiRouter(db, services) {
  const api = express.Router();
  api.use('/auth', createAuthRouter(db));
  // Усі маршрути нижче доступні лише після входу
  api.use(authenticate(db));
  api.use('/me', createMeRouter(db));
  api.use('/users', createUsersRouter(db));
  api.use('/admin', createAdminRouter(db, services));
  // Маршрути /houses/near та /rules/check мають бути перед /:id
  api.use('/houses', createHousesRouter(db));
  api.use('/rules', createRuleCheckRouter(db));
  for (const [name, resource] of Object.entries(createResources(db))) {
    api.use(`/${name}`, createCrudRouter(db.collection(name), name, resource));
  }
  api.use('/stats', createStatsRouter(db));
  return api;
}

module.exports = createApiRouter;
