// Обробка повідомлень сервера: нові правила та віддалені команди
const { CHANNEL } = require('../shared/protocol/topics');
const { COMMAND, isRemoteSetting } = require('../shared/protocol/controller-settings');

const isSnapshot = ({ house, devices, rules }) => Boolean(house) && Array.isArray(devices) && Array.isArray(rules);

function createRulesHandler({ stores, engine, view }) {
  return (snapshot) => {
    if (!isSnapshot(snapshot)) return;
    // Правила зберігаються на пристрої, щоб працювати без зв’язку
    stores.rules.write(snapshot);
    engine.load(snapshot);
    view.showNotice('rulesReceived', { rules: snapshot.rules.length, devices: snapshot.devices.length });
  };
}

function createCommandHandler(controller) {
  // Віддалено не можна змінити брокер чи будинок, щоб пристрій не «викрали»
  const configureRemotely = ({ settings = {} }) => controller.configure(Object.fromEntries(
    Object.entries(settings).filter(([key]) => isRemoteSetting(key))
  ));
  const commands = new Map([
    [COMMAND.restart, () => controller.restart()],
    [COMMAND.reset, () => controller.reset()],
    [COMMAND.configure, configureRemotely]
  ]);
  return ({ command, ...options }) => commands.get(command)?.(options);
}

function createMessageRouter(parts, controller) {
  const handlers = new Map([
    [CHANNEL.rules, createRulesHandler(parts)],
    [CHANNEL.commands, createCommandHandler(controller)]
  ]);
  return (channel, message) => Promise.resolve()
    .then(() => handlers.get(channel)?.(message))
    .catch(parts.view.showError);
}

module.exports = { createMessageRouter };
