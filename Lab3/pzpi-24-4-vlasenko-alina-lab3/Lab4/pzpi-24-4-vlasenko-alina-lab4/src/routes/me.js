// Власний профіль: налаштування та права за GDPR
const express = require('express');
const { assertValid, asyncHandler } = require('../errors');
const HTTP_STATUS = require('../http-status');
const { toObjectId } = require('../validation');
const { UNIT_SYSTEM } = require('../../shared/domain/units');
const { LOCALES } = require('../i18n');
const { WITHOUT_PASSWORD, exportPersonalData, deleteAccount } = require('../services/personal-data');

const PREFERENCE_OPTIONS = { locale: LOCALES, unitSystem: Object.values(UNIT_SYSTEM) };

function readProfileChanges(body = {}) {
  const changes = {};
  for (const [field, options] of Object.entries(PREFERENCE_OPTIONS)) {
    if (body[field] === undefined) continue;
    assertValid(options.includes(body[field]), 'invalidValue', { field });
    changes[field] = body[field];
  }
  if (body.geolocationConsent !== undefined) {
    changes['consent.geolocation'] = body.geolocationConsent === true;
  }
  assertValid(Object.keys(changes).length, 'nothingToUpdate');
  return changes;
}

function createMeRouter(db) {
  const router = express.Router();
  const users = db.collection('users');
  const findProfile = (req) => users.findOne({ _id: toObjectId(req.user.id) }, WITHOUT_PASSWORD);

  router.get('/', asyncHandler(async (req, res) => {
    res.json(await findProfile(req));
  }));

  router.patch('/', asyncHandler(async (req, res) => {
    await users.updateOne({ _id: toObjectId(req.user.id) }, { $set: readProfileChanges(req.body) });
    res.json(await findProfile(req));
  }));

  router.get('/export', asyncHandler(async (req, res) => {
    res.json(await exportPersonalData(db, toObjectId(req.user.id)));
  }));

  router.delete('/', asyncHandler(async (req, res) => {
    await deleteAccount(db, { userId: toObjectId(req.user.id), role: req.user.role });
    res.status(HTTP_STATUS.noContent).end();
  }));

  return router;
}

module.exports = createMeRouter;
