// Керування користувачами (лише адміністратор)
const express = require('express');
const { HttpError, asyncHandler } = require('../errors');
const { authorize } = require('../security');
const { toObjectId } = require('../validation');
const { ROLE } = require('../domain/rules');

function createUsersRouter(db) {
  const router = express.Router();
  const users = db.collection('users');
  const adminOnly = authorize(ROLE.admin);

  router.get('/', adminOnly, asyncHandler(async (req, res) => {
    res.json(await users.find({}, { projection: { passwordHash: 0 } }).toArray());
  }));

  router.patch('/:id/role', adminOnly, asyncHandler(async (req, res) => {
    const filter = { _id: toObjectId(req.params.id) };
    const result = await users.updateOne(filter, { $set: { role: String(req.body.role) } });
    if (!result.matchedCount) throw new HttpError(404, 'Не знайдено');
    res.json({ updated: result.modifiedCount });
  }));

  router.delete('/:id', adminOnly, asyncHandler(async (req, res) => {
    const result = await users.deleteOne({ _id: toObjectId(req.params.id) });
    if (!result.deletedCount) throw new HttpError(404, 'Не знайдено');
    res.status(204).end();
  }));

  return router;
}

module.exports = createUsersRouter;
