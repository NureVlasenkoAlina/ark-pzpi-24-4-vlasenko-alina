module.exports = {
  intlLocale: 'en-GB',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  error: {
    authRequired: 'Sign-in required',
    forbidden: 'Insufficient permissions',
    notFound: 'Not found',
    notFoundOrForbidden: 'Not found or access denied',
    invalidId: 'Invalid identifier',
    schema: 'Data does not match the collection schema',
    duplicate: 'This record already exists',
    serverError: 'Internal server error',
    registerFields: 'Name, email and a password of at least {min} characters are required',
    consentRequired: 'Consent to personal data processing is required',
    badCredentials: 'Wrong email or password',
    accountBlocked: 'The account is blocked',
    deviceNotInHouse: 'The device does not belong to this house',
    safetyClass: 'Only a teacher or an administrator can assign the safety class',
    sameTime: 'Start and end time must differ',
    invalidTrigger: 'Invalid rule trigger',
    targetOnlyHeater: 'A target temperature can be set for a heater only',
    nothingToUpdate: 'Nothing to update',
    coordinatesRequired: 'lng and lat are required',
    geolocationConsent: 'Consent to geolocation is required',
    invalidDate: 'Invalid date',
    invalidTimeZone: 'Unknown time zone',
    invalidValue: 'Invalid value of the field {field}',
    ownAccount: 'You cannot do this with your own account',
    lastAdmin: 'The only administrator cannot be deleted',
    invalidDump: 'The data file has a wrong format',
    invalidCertificate: 'The certificate or key is invalid or they do not match',
    secureChannel: 'The key can be sent only over HTTPS or from this computer'
  },
  outcome: { applied: 'applied', rejected: 'rejected', postponed: 'postponed' },
  reason: {
    highestPriority: 'Highest priority ({priority})',
    lowerPriority: 'Rule “{winner}” won: priority {winnerPriority} against {priority}',
    duplicate: 'Rule “{winner}” already does the same',
    powerLimit: 'Power limit exceeded: {requiredW} W required, {maxPowerW} W allowed'
  },
  condition: {
    time: 'on schedule',
    above: '{sensor} above {value}',
    below: '{sensor} below {value}',
    enter: 'someone is inside the geofence',
    leave: 'everyone is outside the geofence',
    device: 'after another device action'
  },
  sensor: { temperature: 'temperature', illuminance: 'illuminance', motion: 'motion' },
  issue: {
    action: '“{winner}” and “{loser}” demand different actions from “{device}” ({when}); “{winner}” wins',
    value: '“{winner}” and “{loser}” set different temperatures for “{device}” ({when}); “{winner}” wins',
    cycle: 'Cyclic chain: {chain}',
    overload: '{when}: {requiredW} W exceeds the limit of {maxPowerW} W, postponed: {rules}'
  }
};
