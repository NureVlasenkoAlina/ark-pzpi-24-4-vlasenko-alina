// Перевірка майбутнього правила без збереження
const express = require('express');
const { asyncHandler } = require('../errors');
const { pickFields } = require('../validation');
const createRuleResource = require('./rule-resource');

function createRuleCheckRouter(db) {
  const router = express.Router();
  const rules = createRuleResource(db);

  router.post('/check', asyncHandler(async (req, res) => {
    const draft = await rules.prepareCreate(pickFields('rules', req.body), req.user);
    res.json({ priority: draft.priority, ...await rules.describe(draft, req) });
  }));

  return router;
}

module.exports = createRuleCheckRouter;
