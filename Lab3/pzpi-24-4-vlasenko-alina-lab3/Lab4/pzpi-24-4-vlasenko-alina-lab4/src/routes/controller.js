// Стан контролера будинку та віддалені команди йому
const express = require('express');
const { asyncHandler, assertFound, assertValid } = require('../errors');
const HTTP_STATUS = require('../http-status');
const { authorize } = require('../security');
const { toObjectId } = require('../validation');
const { ROLE } = require('../../shared/domain/rules');
const {
  COMMAND, parseSettings, isRemoteSetting
} = require('../../shared/protocol/controller-settings');

// Віддалено приймаються лише дозволені параметри з коректними значеннями
function readRemoteSettings(settings = {}) {
  const forbidden = Object.keys(settings).find((key) => !isRemoteSetting(key));
  assertValid(!forbidden, 'invalidValue', { field: forbidden });
  try {
    return parseSettings(settings);
  } catch (error) {
    assertValid(false, 'invalidValue', { field: error.key });
  }
}

function readCommand({ command, settings }) {
  assertValid(Object.values(COMMAND).includes(command), 'invalidValue', { field: 'command' });
  if (command !== COMMAND.configure) return { command };
  return { command, settings: readRemoteSettings(settings) };
}

function createControllerRouter(db, { iot }) {
  const router = express.Router();

  async function findHouseId(req) {
    const house = await db.collection('houses').findOne({ _id: toObjectId(req.params.id) });
    assertFound(house);
    return String(house._id);
  }

  // Покази датчиків свідчать про присутність людей, тому доступні не всім
  router.get('/:id/controller', authorize(ROLE.admin, ROLE.teacher), asyncHandler(async (req, res) => {
    res.json(iot.getStatus(await findHouseId(req)));
  }));

  router.post('/:id/controller/commands', authorize(ROLE.admin), asyncHandler(async (req, res) => {
    const command = readCommand(req.body);
    await iot.sendCommand(await findHouseId(req), command);
    res.status(HTTP_STATUS.accepted).json(command);
  }));

  return router;
}

module.exports = createControllerRouter;
