// Заводські налаштування та сталі емуляції контролера
const path = require('path');
const { DEMO_HOUSE_ID } = require('../shared/protocol/demo');

const DEFAULT_SETTINGS = {
  houseId: DEMO_HOUSE_ID.first,
  brokerUrl: process.env.MQTT_URL || 'mqtt://localhost:1883',
  language: 'uk',
  unitSystem: 'metric',
  hysteresisC: 0.5,
  filterWindow: 5,
  tickSeconds: 2,
  reportSeconds: 10,
  timeScale: 1, // 1 – реальний час, 60 – за секунду минає хвилина
  outsideTemperatureC: 5
};

// Фізична модель кімнати
const CLIMATE = {
  initialTemperatureC: 18,
  heaterGainC: 22, // на скільки градусів обігрівач може підняти температуру понад вуличну
  timeConstantMs: 45 * 60 * 1000, // інерція кімнати
  ventilationFactor: 3, // у скільки разів вентиляція прискорює теплообмін
  noiseC: 0.1 // похибка датчика
};

const LIGHT = { daylightLux: 800, lampLux: 400, curtainsShare: 0.2, sunriseHour: 6, sunsetHour: 18 };

const OUTBOX_LIMIT = 500; // найстаріші події відкидаються, щоб пам’ять пристрою не переповнилась

const dataDirectory = process.env.IOT_DATA_DIR || path.join(__dirname, '..', 'iot-data');

module.exports = { DEFAULT_SETTINGS, CLIMATE, LIGHT, OUTBOX_LIMIT, dataDirectory };
