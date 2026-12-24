// Статистика на основі агрегації
const express = require('express');
const { asyncHandler } = require('../errors');
const { authorize } = require('../security');
const { ENERGY_BY_DEVICE, RULES_PER_USER } = require('../db/pipelines');
const { ROLE } = require('../domain/rules');

function createStatsRouter(db) {
  const router = express.Router();

  router.get('/energy', authorize(), asyncHandler(async (req, res) => {
    res.json(await db.collection('events').aggregate(ENERGY_BY_DEVICE).toArray());
  }));

  router.get('/rules-per-user', authorize(ROLE.admin, ROLE.teacher), asyncHandler(async (req, res) => {
    res.json(await db.collection('users').aggregate(RULES_PER_USER).toArray());
  }));

  return router;
}

module.exports = createStatsRouter;
