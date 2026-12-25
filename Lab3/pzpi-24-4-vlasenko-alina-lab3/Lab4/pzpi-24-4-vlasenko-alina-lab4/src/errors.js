const HTTP_STATUS = require('./http-status');
const { translate } = require('./i18n');

// Повідомлення задається ключем, щоб відповісти мовою користувача
class HttpError extends Error {
  constructor(status, messageKey, params) {
    super(messageKey);
    this.status = status;
    this.messageKey = messageKey;
    this.params = params;
  }
}

function assertFound(isFound, messageKey = 'notFound') {
  if (!isFound) throw new HttpError(HTTP_STATUS.notFound, messageKey);
}

function assertValid(isValid, messageKey, params) {
  if (!isValid) throw new HttpError(HTTP_STATUS.badRequest, messageKey, params);
}

const MONGO_VALIDATION_FAILED = 121;
const MONGO_DUPLICATE_KEY = 11000;
const CLIENT_ERRORS_BY_MONGO_CODE = new Map([
  [MONGO_VALIDATION_FAILED, new HttpError(HTTP_STATUS.badRequest, 'schema')],
  [MONGO_DUPLICATE_KEY, new HttpError(HTTP_STATUS.conflict, 'duplicate')]
]);

// Замінює try-catch у кожному маршруті: помилка потрапляє в errorHandler
const asyncHandler = (handler) => (req, res, next) => handler(req, res).catch(next);

// Express розпізнає обробник помилок лише за чотирма параметрами
// eslint-disable-next-line max-params
function errorHandler(error, req, res, next) {
  const known = CLIENT_ERRORS_BY_MONGO_CODE.get(error.code) || (error.status && error);
  if (known) {
    const message = known.messageKey
      ? translate(req.locale, `error.${known.messageKey}`, known.params)
      : known.message;
    return res.status(known.status).json({ error: message });
  }
  console.error(error);
  return res.status(HTTP_STATUS.serverError).json({ error: translate(req.locale, 'error.serverError') });
}

module.exports = {
  HttpError, assertFound, assertValid, asyncHandler, errorHandler
};
