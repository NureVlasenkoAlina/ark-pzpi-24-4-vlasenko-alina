// Параметри підключення до брокера. Пароль і сертифікат беруться зі змінних середовища,
// тому не потрапляють у код і файли налаштувань
const fs = require('fs');

const RECONNECT_PERIOD_MS = 3000;
const QOS_AT_LEAST_ONCE = 1;

function createMqttOptions(extra = {}) {
  const { MQTT_USERNAME, MQTT_PASSWORD, MQTT_CA_FILE } = process.env;
  return {
    username: MQTT_USERNAME,
    password: MQTT_PASSWORD,
    ca: MQTT_CA_FILE ? fs.readFileSync(MQTT_CA_FILE) : undefined,
    reconnectPeriod: RECONNECT_PERIOD_MS,
    // Постійний сеанс: брокер зберігає повідомлення, поки одержувач не в мережі
    clean: false,
    ...extra
  };
}

module.exports = { createMqttOptions, QOS_AT_LEAST_ONCE };
