const express = require('express');
const { authenticate } = require('../security');
const HTTP_STATUS = require('../http-status');
const createAuthRouter = require('./auth');
const createMeRouter = require('./me');
const createUsersRouter = require('./users');
const createAdminRouter = require('./admin');
const createHousesRouter = require('./houses');
const createRuleCheckRouter = require('./rules-check');
const createCrudRouter = require('./crud');
const createResources = require('./resources');
const createStatsRouter = require('./stats');
const createControllerRouter = require('./controller');
const createHealthRouter = require('./health');

// Шляхи, зміни за якими впливають на роботу контролерів
const CONTROLLER_DATA_PATHS = ['/houses', '/devices', '/rules', '/admin'];

// Після вдалої зміни контролери отримують свіжий набір правил
const syncControllers = (iot) => (req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => {
      if (res.statusCode < HTTP_STATUS.badRequest) iot.publishAll();
    });
  }
  next();
};

function createApiRouter(db, services) {
  const api = express.Router();
  api.use('/health', createHealthRouter(db, services));
  api.use('/auth', createAuthRouter(db));
  // Усі маршрути нижче доступні лише після входу
  api.use(authenticate(db));
  api.use('/me', createMeRouter(db));
  // Команди контролеру не змінюють даних, тому підключені перед синхронізацією
  api.use('/houses', createControllerRouter(db, services));
  api.use(CONTROLLER_DATA_PATHS, syncControllers(services.iot));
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
