// Зв’язок контролера з брокером MQTT
const mqtt = require('mqtt');
const { CHANNEL, topicFor, parseTopic } = require('../../shared/protocol/topics');
const { encodeMessage, decodeMessage } = require('../../shared/protocol/messages');
const { createMqttOptions, QOS_AT_LEAST_ONCE } = require('../../shared/protocol/mqtt-options');

const offlineStatus = () => ({ online: false, at: new Date().toISOString() });

// «Заповіт»: якщо пристрій зникне без попередження, брокер сам повідомить сервер
const createOptions = (houseId) => createMqttOptions({
  clientId: `homeharmony-controller-${houseId}`,
  will: {
    topic: topicFor(houseId, CHANNEL.status),
    payload: encodeMessage({ online: false }),
    qos: QOS_AT_LEAST_ONCE,
    retain: true
  }
});

function subscribeHandlers(client, { houseId, onMessage, onStateChange }) {
  let isOnline;
  let isClosedByDevice = false;
  // Повідомляється лише про зміну стану, а не про кожну спробу підключення
  const report = (online) => {
    if (isClosedByDevice || online === isOnline) return;
    isOnline = online;
    onStateChange(online);
  };
  client.on('connect', () => {
    const topics = [topicFor(houseId, CHANNEL.rules), topicFor(houseId, CHANNEL.commands)];
    client.subscribe(topics, { qos: QOS_AT_LEAST_ONCE });
    report(true);
  });
  client.on('close', () => report(false));
  // Помилки з’єднання не зупиняють пристрій: бібліотека повторює спробу сама
  client.on('error', () => report(false));
  client.on('message', (topic, payload) => {
    const address = parseTopic(topic);
    const message = decodeMessage(payload);
    if (address && message) onMessage(address.channel, message);
  });
  return () => {
    isClosedByDevice = true;
  };
}

function createMqttLink({ onMessage, onStateChange }) {
  let client;
  let houseId;
  let mute;

  const publish = (channel, message, options = {}) => client.publishAsync(
    topicFor(houseId, channel), encodeMessage(message), { qos: QOS_AT_LEAST_ONCE, ...options }
  );

  return {
    isOnline: () => Boolean(client?.connected),
    connect(settings) {
      houseId = settings.houseId;
      client = mqtt.connect(settings.brokerUrl, createOptions(houseId));
      mute = subscribeHandlers(client, { houseId, onMessage, onStateChange });
    },
    publishEvent: (event) => publish(CHANNEL.events, event),
    publishStatus: (status) => publish(CHANNEL.status, status, { retain: true }),
    async disconnect() {
      if (!client) return;
      mute();
      if (client.connected) await publish(CHANNEL.status, offlineStatus(), { retain: true });
      await client.endAsync(!client.connected);
      client = undefined;
    }
  };
}

module.exports = { createMqttLink };
