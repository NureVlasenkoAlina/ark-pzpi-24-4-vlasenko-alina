// Налаштування застосунку: змінні середовища та іменовані константи
const crypto = require('crypto');

module.exports = {
  port: process.env.PORT || 3000,
  mongoUrl: process.env.MONGO_URL || 'mongodb://localhost:27017',
  dbName: process.env.DB_NAME || 'homeharmony',
  // Без JWT_SECRET ключ створюється під час запуску, тому після перезапуску треба увійти знову
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  tokenLifetime: '8h',
  minPasswordLength: 8,
  defaultListLimit: 50,
  maxListLimit: 200,
  defaultSearchRadiusM: 5000
};
