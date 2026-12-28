const express = require('express');
const { assertFound, asyncHandler } = require('../errors');
const HTTP_STATUS = require('../http-status');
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
    assertFound(result.matchedCount);
    res.json({ updated: result.modifiedCount });
  }));

  router.delete('/:id', adminOnly, asyncHandler(async (req, res) => {
    const result = await users.deleteOne({ _id: toObjectId(req.params.id) });
    assertFound(result.deletedCount);
    res.status(HTTP_STATUS.noContent).end();
  }));

  return router;
}

module.exports = createUsersRouter;
