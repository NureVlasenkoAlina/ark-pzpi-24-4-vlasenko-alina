const express = require('express');
const { HttpError, asyncHandler } = require('../errors');
const { hashPassword, checkPassword, createToken } = require('../security');
const { minPasswordLength } = require('../config');
const HTTP_STATUS = require('../http-status');
const { ROLE } = require('../domain/rules');

function buildNewUser({ name, email, password }) {
  if (!name || !email || String(password || '').length < minPasswordLength) {
    throw new HttpError(HTTP_STATUS.badRequest, `Потрібні ім’я, email і пароль від ${minPasswordLength} символів`);
  }
  // Роль при реєстрації не береться з запиту, щоб ніхто не зробив себе адміністратором
  return {
    name: String(name),
    email: String(email).toLowerCase(),
    passwordHash: hashPassword(String(password)),
    role: ROLE.resident
  };
}

function createAuthRouter(db) {
  const router = express.Router();
  const users = db.collection('users');

  router.post('/register', asyncHandler(async (req, res) => {
    const { insertedId } = await users.insertOne(buildNewUser(req.body));
    res.status(HTTP_STATUS.created).json({ id: insertedId });
  }));

  router.post('/login', asyncHandler(async (req, res) => {
    const email = String(req.body.email || '').toLowerCase();
    const user = await users.findOne({ email });
    if (!user || !checkPassword(String(req.body.password || ''), user.passwordHash)) {
      throw new HttpError(HTTP_STATUS.unauthorized, 'Невірний email або пароль');
    }
    res.json({ token: createToken(user), role: user.role });
  }));

  return router;
}

module.exports = createAuthRouter;
