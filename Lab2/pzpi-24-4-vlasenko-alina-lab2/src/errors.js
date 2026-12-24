// Помилки: власний клас і єдиний обробник для всього API
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Коди помилок MongoDB, які означають помилку клієнта, а не сервера
const MONGO_ERRORS = new Map([
  [121, new HttpError(400, 'Дані не відповідають схемі колекції')],
  [11000, new HttpError(409, 'Такий запис уже існує')]
]);

// Передає помилку асинхронного обробника в errorHandler замість try-catch у кожному маршруті
const asyncHandler = (handler) => (req, res, next) => handler(req, res).catch(next);

// Express розпізнає обробник помилок за чотирма параметрами, тому next залишено
function errorHandler(error, req, res, next) {
  const known = MONGO_ERRORS.get(error.code) || (error.status && error);
  if (known) return res.status(known.status).json({ error: known.message });
  console.error(error);
  res.status(500).json({ error: 'Внутрішня помилка сервера' });
}

module.exports = { HttpError, asyncHandler, errorHandler };
