// Точка входу IoT-клієнта: складає частини пристрою та читає команди з консолі
const path = require('path');
const readline = require('readline');
const { createController } = require('./controller');
const { createEngine } = require('./engine');
const { createEnvironment } = require('./emulation/environment');
const { createClock } = require('./emulation/clock');
const { createJsonStore } = require('./storage/json-store');
const { createSettings } = require('./storage/settings');
const { createOutbox } = require('./storage/outbox');
const { createMqttLink } = require('./mqtt/link');
const { createView } = require('./console/view');
const { createCommands } = require('./console/commands');
const { DEFAULT_SETTINGS, OUTBOX_LIMIT, dataDirectory } = require('./config');

const CLEAR_LINE = '\r\x1b[K';

function createDevice(write) {
  const store = (name) => createJsonStore(path.join(dataDirectory, `${name}.json`));
  const settings = createSettings(store('settings'), DEFAULT_SETTINGS);
  const stores = { rules: store('rules'), outbox: createOutbox(store('outbox'), OUTBOX_LIMIT) };
  const environment = createEnvironment();
  const clock = createClock(settings.get().timeScale);
  const engine = createEngine({ environment, clock });
  const view = createView({ settings, write });
  const controller = createController({ settings, stores, engine, clock, createLink: createMqttLink, view });
  const run = createCommands({ controller, engine, environment, settings, view, outbox: stores.outbox });
  return { controller, run };
}

function main() {
  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: '> ' });
  const write = (text) => {
    if (process.stdout.isTTY) process.stdout.write(CLEAR_LINE);
    console.log(text);
    if (process.stdin.isTTY) terminal.prompt(true);
  };
  const { controller, run } = createDevice(write);
  const shutDown = async () => {
    await controller.stop();
    process.exit(0);
  };

  terminal.on('line', async (line) => {
    if (line.trim() === 'exit') return terminal.close();
    const answer = await run(line);
    return answer ? write(answer) : terminal.prompt();
  });
  terminal.on('close', shutDown);
  // Під час зупинки контейнера контролер встигає повідомити, що він офлайн
  process.on('SIGTERM', shutDown);
  controller.start();
}

main();
