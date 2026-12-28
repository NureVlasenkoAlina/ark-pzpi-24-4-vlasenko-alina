const express = require('express');
const { asyncHandler, assertValid } = require('../errors');
const { authorize } = require('../security');
const { toObjectId } = require('../validation');
const { defaultSearchRadiusM, defaultListLimit } = require('../config');
const { ROLE } = require('../../shared/domain/rules');
const { loadHouseData } = require('../services/house-data');
const { buildHouseReport } = require('../services/house-report');
const { evaluateHouse } = require('../services/evaluation');
const { readJournal, createExplainer } = require('../services/journal');
const { getSettings } = require('../services/settings');

function parsePoint({ lng, lat }) {
  const coordinates = [Number(lng), Number(lat)];
  assertValid(coordinates.every(Number.isFinite), 'coordinatesRequired');
  return { type: 'Point', coordinates };
}

const readPreferences = (req) => ({ locale: req.locale, unitSystem: req.user.unitSystem });

function createHousesRouter(db) {
  const router = express.Router();
  const loadData = (req) => loadHouseData(db, toObjectId(req.params.id));

  router.get('/near', asyncHandler(async (req, res) => {
    const location = {
      $near: {
        $geometry: parsePoint(req.query),
        $maxDistance: Number(req.query.radius) || defaultSearchRadiusM
      }
    };
    res.json(await db.collection('houses').find({ location }).toArray());
  }));

  router.get('/:id/analysis', asyncHandler(async (req, res) => {
    const { tariffUahPerKWh } = await getSettings(db);
    res.json(buildHouseReport(await loadData(req), { ...readPreferences(req), tariffUahPerKWh }));
  }));

  router.post('/:id/evaluate', authorize(ROLE.admin, ROLE.teacher), asyncHandler(async (req, res) => {
    const data = await loadData(req);
    const { context, decisions } = await evaluateHouse(db, { data, input: req.body, user: req.user });
    const explain = createExplainer(data, readPreferences(req));
    const toRecord = ({ rule, outcome, ...decision }) => ({
      ...decision, at: context.at, deviceId: rule.deviceId, ruleId: rule._id, type: outcome
    });
    res.json({ presence: context.presence, decisions: decisions.map(toRecord).map(explain) });
  }));

  router.get('/:id/journal', asyncHandler(async (req, res) => {
    const limit = Number(req.query.limit) || defaultListLimit;
    res.json(await readJournal(db, { data: await loadData(req), preferences: readPreferences(req), limit }));
  }));

  return router;
}

module.exports = createHousesRouter;
