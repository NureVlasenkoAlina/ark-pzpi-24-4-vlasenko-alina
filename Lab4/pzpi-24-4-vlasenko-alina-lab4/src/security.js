const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { jwtSecret, tokenLifetime } = require('./config');
const { HttpError } = require('./errors');
const { toObjectId } = require('./validation');
const HTTP_STATUS = require('./http-status');

const SALT_BYTES = 16;
const KEY_BYTES = 32;

// Повертає рядок «сіль:хеш», сам пароль не зберігається
function hashPassword(password, salt = crypto.randomBytes(SALT_BYTES).toString('hex')) {
  return `${salt}:${crypto.scryptSync(password, salt, KEY_BYTES).toString('hex')}`;
}

function checkPassword(password, storedHash) {
  const [salt] = storedHash.split(':');
  const expected = Buffer.from(storedHash);
  const actual = Buffer.from(hashPassword(password, salt));
  // Порівняння за сталий час захищає від підбору за часом відповіді
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function createToken(user) {
  return jwt.sign({ id: String(user._id) }, jwtSecret, { expiresIn: tokenLifetime });
}

function readToken(req) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    return jwt.verify(token, jwtSecret);
  } catch {
    throw new HttpError(HTTP_STATUS.unauthorized, 'authRequired');
  }
}

// Роль і стан запису беруться з бази, тому блокування та видалення діють одразу
function authenticate(db) {
  async function loadUser(req) {
    const { id } = readToken(req);
    const user = await db.collection('users').findOne({ _id: toObjectId(id) });
    if (!user || user.isBlocked) throw new HttpError(HTTP_STATUS.unauthorized, 'authRequired');
    const { role, unitSystem, consent } = user;
    return { id, role, unitSystem, consent };
  }

  return (req, res, next) => {
    loadUser(req).then((user) => {
      req.user = user;
      next();
    }).catch(next);
  };
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) throw new HttpError(HTTP_STATUS.forbidden, 'forbidden');
    next();
  };
}

module.exports = { hashPassword, checkPassword, createToken, authenticate, authorize };
