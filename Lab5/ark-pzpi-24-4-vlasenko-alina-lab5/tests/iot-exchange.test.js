// Обмін між сервером і контролером через брокер MQTT, запущений у самому тесті
const test = require('node:test');
const assert = require('node:assert');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Aedes } = require('aedes');
const { createController } = require('../iot/controller');
const { createEngine } = require('../iot/engine');
const { createEnvironment } = require('../iot/emulation/environment');
const { createClock } = require('../iot/emulation/clock');
const { createJsonStore } = require('../iot/storage/json-store');
const { createSettings } = require('../iot/storage/settings');
const { createOutbox } = require('../iot/storage/outbox');
const { createMqttLink } = require('../iot/mqtt/link');
const { createView } = require('../iot/console/view');
const { createIotBridge } = require('../src/iot/bridge');
const { DEFAULT_SETTINGS } = require('../iot/config');

const HOUSE_ID = DEFAULT_SETTINGS.houseId;
const DEVICE_ID = '6750a1000000000000000101';
const ALL_WEEK = [1, 2, 3, 4, 5, 6, 7];
const WAIT_LIMIT_MS = 5000;
const POLL_MS = 20;

async function waitFor(isReady) {
  const deadline = Date.now() + WAIT_LIMIT_MS;
  while (!isReady()) {
    assert.ok(Date.now() < deadline, 'час очікування вичерпано');
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}

// База даних замінена пам’яттю: тест перевіряє саме обмін повідомленнями
function createMemoryDb(saved) {
  const house = { _id: HOUSE_ID, name: 'Тест', timezone: 'Europe/Kyiv', maxPowerW: 3000 };
  const documents = {
    houses: [house],
    devices: [{ _id: DEVICE_ID, houseId: HOUSE_ID, name: 'Лампа', type: 'light', powerW: 60 }],
    rules: [{
      _id: '6750a1000000000000000201', deviceId: DEVICE_ID, authorId: 'secret', name: 'Світло',
      action: 'on', days: ALL_WEEK, from: '00:00', to: '00:00', priority: 210
    }],
    settings: []
  };
  return {
    collection: (name) => ({
      find: () => ({ toArray: async () => documents[name] }),
      findOne: async () => documents[name][0] ?? null,
      updateOne: async (filter, { $set }) => saved.set(String(filter._id), $set)
    })
  };
}

async function startBroker() {
  const broker = await Aedes.createBroker();
  const server = net.createServer(broker.handle);
  await new Promise((resolve) => server.listen(0, resolve));
  const close = () => new Promise((resolve) => broker.close(() => server.close(resolve)));
  return { url: `mqtt://localhost:${server.address().port}`, close };
}

function createDevice(directory, brokerUrl) {
  const store = (name) => createJsonStore(path.join(directory, `${name}.json`));
  const settings = createSettings(store('settings'), { ...DEFAULT_SETTINGS, brokerUrl });
  const stores = { rules: store('rules'), outbox: createOutbox(store('outbox'), 10) };
  const clock = createClock(1);
  const engine = createEngine({ environment: createEnvironment(), clock });
  const view = createView({ settings, write: () => {} });
  const controller = createController({ settings, stores, engine, clock, view, createLink: createMqttLink });
  return { controller, engine, stores, settings };
}

test('правила доходять до контролера, події та стан – до сервера, команди виконуються', async (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'iot-test-'));
  const broker = await startBroker();
  const saved = new Map();
  const bridge = createIotBridge(createMemoryDb(saved));
  const { controller, engine, stores, settings } = createDevice(directory, broker.url);
  context.after(async () => {
    await controller.stop();
    await bridge.close();
    await broker.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });

  bridge.connect(broker.url);
  controller.start();
  await waitFor(() => engine.state().snapshot.rules.length === 1);
  assert.strictEqual(engine.state().snapshot.rules[0].authorId, undefined);

  await controller.tick();
  await waitFor(() => saved.size === 1 && bridge.getStatus(HOUSE_ID).online);
  assert.strictEqual([...saved.values()][0].type, 'applied');

  // Без зв’язку пристрій працює за збереженими правилами, а подія чекає в черзі
  await controller.goOffline();
  engine.load({ ...engine.state().snapshot, rules: [] });
  await controller.tick();
  engine.load(stores.rules.read());
  await controller.tick();
  // У черзі друга версія першої події (зі спожитою енергією) та нова подія
  assert.strictEqual(stores.outbox.size(), 2);
  controller.goOnline();
  await waitFor(() => saved.size === 2 && stores.outbox.size() === 0);
  assert.ok([...saved.values()].some((event) => event.energyKWh > 0));

  await bridge.sendCommand(HOUSE_ID, { command: 'configure', settings: { hysteresisC: 1, brokerUrl: 'mqtt://x' } });
  await waitFor(() => settings.get().hysteresisC === 1);
  assert.strictEqual(settings.get().brokerUrl, broker.url);
});
