const { GEOFENCE_EVENT } = require('./rules');

const EARTH_RADIUS_M = 6371000;
const DEFAULT_GEOFENCE_RADIUS_M = 100;

const toRadians = (degrees) => degrees * Math.PI / 180;

// Відстань між двома точками [довгота, широта] за формулою гаверсинусів
function distanceMeters([firstLng, firstLat], [secondLng, secondLat]) {
  const latitudeHalf = Math.sin(toRadians(secondLat - firstLat) / 2);
  const longitudeHalf = Math.sin(toRadians(secondLng - firstLng) / 2);
  const haversine = latitudeHalf ** 2
    + Math.cos(toRadians(firstLat)) * Math.cos(toRadians(secondLat)) * longitudeHalf ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(haversine));
}

// Координати користувача потрібні лише для порівняння і не зберігаються
function detectPresence(position, house) {
  const distance = distanceMeters([position.lng, position.lat], house.location.coordinates);
  const radius = house.geofenceRadiusM || DEFAULT_GEOFENCE_RADIUS_M;
  return distance <= radius ? GEOFENCE_EVENT.enter : GEOFENCE_EVENT.leave;
}

module.exports = { distanceMeters, detectPresence };
