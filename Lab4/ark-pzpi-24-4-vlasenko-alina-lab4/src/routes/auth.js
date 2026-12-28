const express = require('express');
const { HttpError, asyncHandler } = require('../errors');
const { checkPassword, createToken } = require('../security');
const { buildRegisteredUser } = require('../services/accounts');
const HTTP_STATUS = require('../http-status');

function createAuthRouter(db) {
  const router = express.Router();
  const users = db.collection('users');

  router.post('/register', asyncHandler(async (req, res) => {
    const { insertedId } = await users.insertOne(buildRegisteredUser(req.body || {}));
    res.status(HTTP_STATUS.created).json({ id: insertedId });
  }));

  router.post('/login', asyncHandler(async (req, res) => {
    const email = String(req.body?.email || '').toLowerCase();
    const user = await users.findOne({ email });
    if (!user || !checkPassword(String(req.body?.password || ''), user.passwordHash)) {
      throw new HttpError(HTTP_STATUS.unauthorized, 'badCredentials');
    }
    if (user.isBlocked) throw new HttpError(HTTP_STATUS.forbidden, 'accountBlocked');
    res.json({ token: createToken(user), role: user.role, locale: user.locale });
  }));

  return router;
}

module.exports = createAuthRouter;
