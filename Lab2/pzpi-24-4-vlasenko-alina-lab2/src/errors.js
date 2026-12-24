const HTTP_STATUS = require('./http-status');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function assertFound(isFound, message = 'Не знайдено') {
  if (!isFound) throw new HttpError(HTTP_STATUS.notFound, message);
}

const MONGO_VALIDATION_FAILED = 121;
const MONGO_DUPLICATE_KEY = 11000;
const CLIENT_ERRORS_BY_MONGO_CODE = new Map([
  [MONGO_VALIDATION_FAILED, new HttpError(HTTP_STATUS.badRequest, 'Дані не відповідають схемі колекції')],
  [MONGO_DUPLICATE_KEY, new HttpError(HTTP_STATUS.conflict, 'Такий запис уже існує')]
]);

// Замінює try-catch у кожному маршруті: помилка потрапляє в errorHandler
const asyncHandler = (handler) => (req, res, next) => handler(req, res).catch(next);

// Express розпізнає обробник помилок лише за чотирма параметрами
// eslint-disable-next-line max-params
function errorHandler(error, req, res, next) {
  const known = CLIENT_ERRORS_BY_MONGO_CODE.get(error.code) || (error.status && error);
  if (known) return res.status(known.status).json({ error: known.message });
  console.error(error);
  return res.status(HTTP_STATUS.serverError).json({ error: 'Внутрішня помилка сервера' });
}

module.exports = {
  HttpError, assertFound, asyncHandler, errorHandler
};
