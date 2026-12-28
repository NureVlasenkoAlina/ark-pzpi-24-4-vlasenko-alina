const express = require('express');
const { asyncHandler } = require('../errors');
const { authorize } = require('../security');
const { ENERGY_BY_DEVICE, RULES_PER_USER, CONFLICTS_BY_DEVICE } = require('../db/pipelines');
const { ROLE } = require('../../shared/domain/rules');

function createStatsRouter(db) {
  const router = express.Router();
  const aggregate = (collection, pipeline) => asyncHandler(async (req, res) => {
    res.json(await db.collection(collection).aggregate(pipeline).toArray());
  });

  router.get('/energy', aggregate('events', ENERGY_BY_DEVICE));
  router.get('/conflicts', aggregate('events', CONFLICTS_BY_DEVICE));
  router.get('/rules-per-user', authorize(ROLE.admin, ROLE.teacher), aggregate('users', RULES_PER_USER));

  return router;
}

module.exports = createStatsRouter;
