const { HttpError, assertValid } = require('../errors');
const { hashPassword } = require('../security');
const { minPasswordLength } = require('../config');
const { ROLE } = require('../../shared/domain/rules');
const { UNIT_SYSTEM } = require('../../shared/domain/units');
const { LOCALES, DEFAULT_LOCALE } = require('../i18n');
const HTTP_STATUS = require('../http-status');

function buildNewUser({ name, email, password, locale }, role = ROLE.resident) {
  const isComplete = name && email && String(password || '').length >= minPasswordLength;
  assertValid(isComplete, 'registerFields', { min: minPasswordLength });
  return {
    name: String(name),
    email: String(email).toLowerCase(),
    passwordHash: hashPassword(String(password)),
    role,
    locale: LOCALES.includes(locale) ? locale : DEFAULT_LOCALE,
    unitSystem: UNIT_SYSTEM.metric,
    consent: { personalData: false, geolocation: false }
  };
}

// Самостійна реєстрація: роль із запиту не береться, потрібна згода на обробку даних
function buildRegisteredUser(body) {
  if (body.consent !== true) throw new HttpError(HTTP_STATUS.badRequest, 'consentRequired');
  const consent = { personalData: true, geolocation: body.geolocationConsent === true, acceptedAt: new Date() };
  return { ...buildNewUser(body), consent };
}

module.exports = { buildNewUser, buildRegisteredUser };
