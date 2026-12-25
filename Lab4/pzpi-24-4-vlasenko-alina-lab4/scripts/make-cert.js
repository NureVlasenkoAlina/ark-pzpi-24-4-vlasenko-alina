// Самопідписаний сертифікат для локального запуску через HTTPS
const { generate } = require('selfsigned');
const createCertificateStore = require('../src/services/certificates');
const { certificateDirectory } = require('../src/config');

const { MS_PER_DAY } = require('../shared/domain/time');

const VALID_DAYS = 365;

async function createCertificate() {
  const expiresAt = new Date(Date.now() + VALID_DAYS * MS_PER_DAY);
  const pair = await generate([{ name: 'commonName', value: 'localhost' }], { notAfterDate: expiresAt });
  const description = createCertificateStore(certificateDirectory).save({ cert: pair.cert, key: pair.private });
  console.log(`Сертифікат створено, дійсний до ${description.validTo}`);
}

createCertificate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
