// Перевірка стану сервера: саме за нею Docker визначає, чи працює контейнер
const test = require('node:test');
const assert = require('node:assert');
const express = require('express');
const createHealthRouter = require('../src/routes/health');
const HTTP_STATUS = require('../src/http-status');

async function requestHealth({ ping, isConnected }) {
  const app = express();
  app.use(createHealthRouter({ command: ping }, { iot: { isConnected: () => isConnected } }));
  const server = app.listen(0);
  try {
    const response = await fetch(`http://localhost:${server.address().port}/`);
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
}

test('сервер справний, коли відповідають база даних і брокер', async () => {
  const { status, body } = await requestHealth({ ping: async () => ({ ok: 1 }), isConnected: true });
  assert.strictEqual(status, HTTP_STATUS.ok);
  assert.deepStrictEqual(body, { status: 'ok', database: true, broker: true });
});

test('без брокера сервер лишається доступним', async () => {
  const { status, body } = await requestHealth({ ping: async () => ({ ok: 1 }), isConnected: false });
  assert.strictEqual(status, HTTP_STATUS.ok);
  assert.strictEqual(body.broker, false);
});

test('без бази даних сервер повідомляє про несправність', async () => {
  const ping = async () => {
    throw new Error('немає з’єднання');
  };
  const { status, body } = await requestHealth({ ping, isConnected: true });
  assert.strictEqual(status, HTTP_STATUS.serviceUnavailable);
  assert.strictEqual(body.status, 'unavailable');
});
