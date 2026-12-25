const DEVICE_TYPE = {
  light: 'light', heater: 'heater', ventilation: 'ventilation', curtains: 'curtains', vacuum: 'vacuum'
};
const EVENT_TYPE = { applied: 'applied', rejected: 'rejected', postponed: 'postponed' };
const MIN_GEOFENCE_RADIUS_M = 10;

module.exports = { DEVICE_TYPE, EVENT_TYPE, MIN_GEOFENCE_RADIUS_M };
