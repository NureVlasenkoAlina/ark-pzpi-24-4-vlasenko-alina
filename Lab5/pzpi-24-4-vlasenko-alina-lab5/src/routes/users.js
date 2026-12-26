const express = require('express');
const { HttpError, assertFound, assertValid, asyncHandler } = require('../errors');
const HTTP_STATUS = require('../http-status');
const { authorize } = require('../security');
const { toObjectId } = require('../validation');
const { ROLE } = require('../../shared/domain/rules');
const { buildNewUser } = require('../services/accounts');
const { WITHOUT_PASSWORD } = require('../services/personal-data');

const isRole = (role) => Object.values(ROLE).includes(role);

// Адміністратор не може змінити власну роль, заблокувати чи видалити себе
function toOtherUserFilter(req) {
  if (req.params.id === req.user.id) throw new HttpError(HTTP_STATUS.conflict, 'ownAccount');
  return { _id: toObjectId(req.params.id) };
}

function createUsersRouter(db) {
  const router = express.Router();
  const users = db.collection('users');

  async function updateUser(req, changes) {
    const result = await users.updateOne(toOtherUserFilter(req), { $set: changes });
    assertFound(result.matchedCount);
    return { updated: result.modifiedCount };
  }

  router.use(authorize(ROLE.admin));

  router.get('/', asyncHandler(async (req, res) => {
    // Імена сортуються за правилами мови користувача
    const cursor = users.find({}, WITHOUT_PASSWORD).collation({ locale: req.locale }).sort({ name: 1 });
    res.json(await cursor.toArray());
  }));

  router.post('/', asyncHandler(async (req, res) => {
    const role = req.body.role || ROLE.resident;
    assertValid(isRole(role), 'invalidValue', { field: 'role' });
    const { insertedId } = await users.insertOne(buildNewUser(req.body, role));
    res.status(HTTP_STATUS.created).json({ id: insertedId });
  }));

  router.patch('/:id/role', asyncHandler(async (req, res) => {
    assertValid(isRole(req.body.role), 'invalidValue', { field: 'role' });
    res.json(await updateUser(req, { role: req.body.role }));
  }));

  router.patch('/:id/block', asyncHandler(async (req, res) => {
    res.json(await updateUser(req, { isBlocked: req.body.isBlocked === true }));
  }));

  router.delete('/:id', asyncHandler(async (req, res) => {
    const result = await users.deleteOne(toOtherUserFilter(req));
    assertFound(result.deletedCount);
    res.status(HTTP_STATUS.noContent).end();
  }));

  return router;
}

module.exports = createUsersRouter;
