// Адміністрування системи: налаштування, резервні копії, експорт та імпорт, сертифікат
const express = require('express');
const { HttpError, assertValid, asyncHandler } = require('../errors');
const HTTP_STATUS = require('../http-status');
const { authorize } = require('../security');
const { ROLE } = require('../../shared/domain/rules');
const { getSettings, updateSettings } = require('../services/settings');
const {
  IMPORT_MODE, EXPORT_COLLECTIONS, createDump, parseDump, restoreCollections
} = require('../services/data-transfer');

const LOCAL_ADDRESSES = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

function addSettingsRoutes(router, db) {
  router.get('/settings', asyncHandler(async (req, res) => {
    res.json(await getSettings(db));
  }));

  router.patch('/settings', asyncHandler(async (req, res) => {
    res.json(await updateSettings(db, req.body));
  }));
}

function addBackupRoutes(router, { backups }) {
  router.get('/backups', asyncHandler(async (req, res) => {
    res.json(await backups.list());
  }));

  router.post('/backups', asyncHandler(async (req, res) => {
    res.status(HTTP_STATUS.created).json({ name: await backups.create() });
  }));

  router.post('/backups/:name/restore', asyncHandler(async (req, res) => {
    // Поточний стан зберігається, щоб відновлення можна було скасувати
    const safetyCopy = await backups.create();
    res.json({ restored: await backups.restore(req.params.name), safetyCopy });
  }));
}

function addTransferRoutes(router, db, { backups }) {
  router.get('/export', asyncHandler(async (req, res) => {
    res.json(await createDump(db, EXPORT_COLLECTIONS));
  }));

  router.post('/import', asyncHandler(async (req, res) => {
    const { dump, mode = IMPORT_MODE.merge } = req.body;
    assertValid(Object.values(IMPORT_MODE).includes(mode), 'invalidValue', { field: 'mode' });
    const collections = parseDump(dump, EXPORT_COLLECTIONS);
    const safetyCopy = await backups.create();
    res.json({ imported: await restoreCollections(db, collections, mode), safetyCopy });
  }));
}

// Приватний ключ не можна передавати мережею без шифрування
function assertSecureChannel(req) {
  const isProtected = req.secure || LOCAL_ADDRESSES.includes(req.socket.remoteAddress);
  if (!isProtected) throw new HttpError(HTTP_STATUS.forbidden, 'secureChannel');
}

function addCertificateRoutes(router, services) {
  router.get('/certificate', asyncHandler(async (req, res) => {
    res.json(services.certificates.describe());
  }));

  router.put('/certificate', asyncHandler(async (req, res) => {
    assertSecureChannel(req);
    const description = services.certificates.save(req.body);
    services.onCertificateChange();
    res.json(description);
  }));
}

function createAdminRouter(db, services) {
  const router = express.Router();
  router.use(authorize(ROLE.admin));
  addSettingsRoutes(router, db);
  addBackupRoutes(router, services);
  addTransferRoutes(router, db, services);
  addCertificateRoutes(router, services);
  return router;
}

module.exports = createAdminRouter;
