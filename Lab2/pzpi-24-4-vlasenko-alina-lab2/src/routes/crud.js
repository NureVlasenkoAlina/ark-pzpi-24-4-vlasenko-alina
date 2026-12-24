// Відмінності між колекціями описані в resources.js
const express = require('express');
const { HttpError, assertFound, asyncHandler } = require('../errors');
const HTTP_STATUS = require('../http-status');
const { authorize } = require('../security');
const { toObjectId, pickFields, escapeRegex } = require('../validation');
const { defaultListLimit, maxListLimit } = require('../config');

function buildListFilter({ houseId, deviceId, type, q }) {
  const filter = {};
  if (houseId) filter.houseId = toObjectId(houseId);
  if (deviceId) filter.deviceId = toObjectId(deviceId);
  if (type) filter.type = String(type);
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };
  return filter;
}

const parseLimit = (value) => Math.min(Math.max(Number(value) || defaultListLimit, 1), maxListLimit);

const NO_ACCESS_MESSAGE = 'Не знайдено або немає прав';

function createCrudRouter(collection, name, resource) {
  const router = express.Router();
  const canWrite = authorize(...resource.writers);
  const ownFilter = (req) => ({ _id: toObjectId(req.params.id), ...resource.ownerFilter(req.user) });

  router.get('/', authorize(), asyncHandler(async (req, res) => {
    const cursor = collection.find(buildListFilter(req.query)).sort({ _id: -1 });
    res.json(await cursor.limit(parseLimit(req.query.limit)).toArray());
  }));

  router.get('/:id', authorize(), asyncHandler(async (req, res) => {
    const document = await collection.findOne({ _id: toObjectId(req.params.id) });
    assertFound(document);
    res.json(document);
  }));

  router.post('/', canWrite, asyncHandler(async (req, res) => {
    const document = await resource.prepareCreate(pickFields(name, req.body), req.user);
    const { insertedId } = await collection.insertOne(document);
    res.status(HTTP_STATUS.created).json({ id: insertedId });
  }));

  router.patch('/:id', canWrite, asyncHandler(async (req, res) => {
    const current = await collection.findOne(ownFilter(req));
    assertFound(current, NO_ACCESS_MESSAGE);
    const changes = await resource.prepareUpdate(pickFields(name, req.body), current, req.user);
    if (!Object.keys(changes).length) {
      throw new HttpError(HTTP_STATUS.badRequest, 'Немає даних для оновлення');
    }
    await collection.updateOne(ownFilter(req), { $set: changes });
    res.json(await collection.findOne({ _id: current._id }));
  }));

  router.delete('/:id', canWrite, asyncHandler(async (req, res) => {
    const result = await collection.deleteOne(ownFilter(req));
    assertFound(result.deletedCount, NO_ACCESS_MESSAGE);
    res.status(HTTP_STATUS.noContent).end();
  }));

  return router;
}

module.exports = createCrudRouter;
