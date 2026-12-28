// Міст між сервером і контролерами: публікує правила, приймає події та стан, надсилає команди
const mqtt = require('mqtt');
const { CHANNEL, ROOT, topicFor, parseTopic } = require('../../shared/protocol/topics');
const { encodeMessage, decodeMessage } = require('../../shared/protocol/messages');
const { createMqttOptions, QOS_AT_LEAST_ONCE } = require('../../shared/protocol/mqtt-options');
const { HttpError } = require('../errors');
const HTTP_STATUS = require('../http-status');
const { buildSnapshot } = require('./snapshot');
const { saveControllerEvent } = require('./event-intake');

const CLIENT_ID = 'homeharmony-server';
const SUBSCRIPTIONS = [`${ROOT}/+/${CHANNEL.events}`, `${ROOT}/+/${CHANNEL.status}`];

function createReceiver(db, statuses) {
  const handlers = {
    [CHANNEL.events]: (houseId, message) => saveControllerEvent(db, houseId, message),
    [CHANNEL.status]: (houseId, message) => statuses.set(houseId, message)
  };
  // Хибне повідомлення лише фіксується в консолі й не зупиняє сервер
  return async (topic, payload) => {
    const address = parseTopic(topic);
    const message = decodeMessage(payload);
    if (!address || !message) return;
    try {
      await handlers[address.channel]?.(address.houseId, message);
    } catch (error) {
      console.warn(`MQTT ${topic}: ${error.message}`);
    }
  };
}

// Про недоступність брокера повідомляється один раз, а не під час кожної спроби
function logConnection(client, url) {
  let isReported = false;
  client.on('connect', () => {
    isReported = false;
    console.log(`HomeHarmony: брокер MQTT ${url}`);
  });
  client.on('error', (error) => {
    if (isReported) return;
    isReported = true;
    console.warn(`HomeHarmony: брокер MQTT недоступний (${error.code || error.message}), спроби тривають`);
  });
}

function createIotBridge(db) {
  const statuses = new Map();
  let client;
  const isConnected = () => Boolean(client?.connected);
  const publish = (houseId, channel, message) => client.publishAsync(
    topicFor(houseId, channel), encodeMessage(message),
    // Правила зберігаються на брокері: контролер отримає їх одразу після підключення
    { qos: QOS_AT_LEAST_ONCE, retain: channel === CHANNEL.rules }
  );

  async function publishAll() {
    if (!isConnected()) return;
    try {
      const houses = await db.collection('houses').find().toArray();
      for (const { _id } of houses) await publish(String(_id), CHANNEL.rules, await buildSnapshot(db, _id));
    } catch (error) {
      console.warn(`MQTT: ${error.message}`);
    }
  }

  return {
    publishAll,
    isConnected,
    connect(url) {
      client = mqtt.connect(url, createMqttOptions({ clientId: CLIENT_ID }));
      client.on('connect', () => {
        client.subscribe(SUBSCRIPTIONS, { qos: QOS_AT_LEAST_ONCE });
        publishAll();
      });
      logConnection(client, url);
      client.on('message', createReceiver(db, statuses));
    },
    getStatus: (houseId) => statuses.get(houseId) || { online: false },
    async sendCommand(houseId, command) {
      if (!isConnected()) throw new HttpError(HTTP_STATUS.serviceUnavailable, 'brokerUnavailable');
      await publish(houseId, CHANNEL.commands, command);
    },
    close: () => client?.endAsync()
  };
}

module.exports = { createIotBridge };
