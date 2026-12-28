const createTranslator = require('../../shared/i18n/translator');

module.exports = createTranslator({ uk: require('./uk'), en: require('./en') }, 'uk');
