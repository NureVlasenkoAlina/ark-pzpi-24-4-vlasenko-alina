const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { jwtSecret, tokenLifetime } = require('./config');
const { HttpError } = require('./errors');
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
  return jwt.sign({ id: String(user._id), role: user.role }, jwtSecret, { expiresIn: tokenLifetime });
}

function readToken(req) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    return jwt.verify(token, jwtSecret);
  } catch {
    throw new HttpError(HTTP_STATUS.unauthorized, 'Потрібна авторизація');
  }
}

// Без переліку ролей достатньо входу в систему
function authorize(...allowedRoles) {
  return (req, res, next) => {
    req.user = readToken(req);
    if (allowedRoles.length && !allowedRoles.includes(req.user.role)) {
      throw new HttpError(HTTP_STATUS.forbidden, 'Недостатньо прав');
    }
    next();
  };
}

module.exports = { hashPassword, checkPassword, createToken, authorize };
