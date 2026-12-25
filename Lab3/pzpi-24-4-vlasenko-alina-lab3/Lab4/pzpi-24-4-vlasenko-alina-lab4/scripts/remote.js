// Керування контролером із сервера від імені адміністратора:
// npm run remote -- status | journal | energy | set <параметр> <значення> | restart | reset
const { request, PASSWORD } = require('./api-client');
const { DEMO_HOUSE_ID } = require('../shared/protocol/demo');
const { COMMAND } = require('../shared/protocol/controller-settings');

const HOUSE_PATH = `/houses/${DEMO_HOUSE_ID.first}`;
const JOURNAL_LIMIT = 5;

const command = (body) => ({ method: 'POST', path: `${HOUSE_PATH}/controller/commands`, body });

const ACTIONS = new Map([
  ['status', () => ({ method: 'GET', path: `${HOUSE_PATH}/controller` })],
  ['journal', () => ({ method: 'GET', path: `${HOUSE_PATH}/journal?limit=${JOURNAL_LIMIT}` })],
  ['energy', () => ({ method: 'GET', path: '/stats/energy' })],
  ['set', ([key, value]) => command({ command: COMMAND.configure, settings: { [key]: value } })],
  ['restart', () => command({ command: COMMAND.restart })],
  ['reset', () => command({ command: COMMAND.reset })]
]);

async function main([name, ...args]) {
  const action = ACTIONS.get(name);
  if (!action) throw new Error(`Команди: ${[...ACTIONS.keys()].join(', ')}`);
  const login = { email: 'admin@example.com', password: PASSWORD };
  const { data: { token } } = await request('POST', '/auth/login', { body: login });
  const { method, path, body } = action(args);
  const response = await request(method, path, { token, body });
  console.log(`${method} ${path} -> ${response.status}`);
  console.log(response.data);
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
