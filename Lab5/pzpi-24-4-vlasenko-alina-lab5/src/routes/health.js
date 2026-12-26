// Стан розгорнутої системи: потрібен для перевірки контейнера, тому доступний без входу
const express = require('express');
const { asyncHandler } = require('../errors');
const HTTP_STATUS = require('../http-status');

const HEALTH = { ok: 'ok', unavailable: 'unavailable' };

async function isDatabaseAvailable(db) {
  try {
    await db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

function createHealthRouter(db, { iot }) {
  const router = express.Router();
  // Без брокера сервер продовжує відповідати на запити, тому статус визначає лише база даних
  router.get('/', asyncHandler(async (req, res) => {
    const database = await isDatabaseAvailable(db);
    res.status(database ? HTTP_STATUS.ok : HTTP_STATUS.serviceUnavailable)
      .json({ status: database ? HEALTH.ok : HEALTH.unavailable, database, broker: iot.isConnected() });
  }));
  return router;
}

module.exports = createHealthRouter;
