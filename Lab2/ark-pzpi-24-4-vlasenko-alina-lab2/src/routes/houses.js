const express = require('express');
const { HttpError, asyncHandler } = require('../errors');
const { authorize } = require('../security');
const { defaultSearchRadiusM } = require('../config');
const HTTP_STATUS = require('../http-status');

function parsePoint({ lng, lat }) {
  const coordinates = [Number(lng), Number(lat)];
  if (!coordinates.every(Number.isFinite)) throw new HttpError(HTTP_STATUS.badRequest, 'Потрібні lng та lat');
  return { type: 'Point', coordinates };
}

function createHousesRouter(db) {
  const router = express.Router();

  router.get('/near', authorize(), asyncHandler(async (req, res) => {
    const location = {
      $near: {
        $geometry: parsePoint(req.query),
        $maxDistance: Number(req.query.radius) || defaultSearchRadiusM
      }
    };
    res.json(await db.collection('houses').find({ location }).toArray());
  }));

  return router;
}

module.exports = createHousesRouter;
