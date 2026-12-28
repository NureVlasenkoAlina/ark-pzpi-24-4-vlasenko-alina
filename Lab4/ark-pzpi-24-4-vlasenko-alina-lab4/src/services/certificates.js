const fs = require('fs');
const path = require('path');
const { X509Certificate, createPrivateKey } = require('crypto');
const { HttpError, assertValid } = require('../errors');
const HTTP_STATUS = require('../http-status');
const { MS_PER_DAY } = require('../../shared/domain/time');

function describeCertificate(pem) {
  const certificate = new X509Certificate(pem);
  return {
    subject: certificate.subject,
    issuer: certificate.issuer,
    validFrom: certificate.validFrom,
    validTo: certificate.validTo,
    daysLeft: Math.floor((Date.parse(certificate.validTo) - Date.now()) / MS_PER_DAY),
    selfSigned: certificate.subject === certificate.issuer,
    fingerprint256: certificate.fingerprint256
  };
}

function isMatchingPair(cert, key) {
  try {
    return new X509Certificate(cert).checkPrivateKey(createPrivateKey(key));
  } catch {
    return false;
  }
}

function createCertificateStore(directory) {
  const certificatePath = path.join(directory, 'server.crt');
  const keyPath = path.join(directory, 'server.key');

  function read() {
    if (!fs.existsSync(certificatePath) || !fs.existsSync(keyPath)) return null;
    return { cert: fs.readFileSync(certificatePath, 'utf8'), key: fs.readFileSync(keyPath, 'utf8') };
  }

  function describe() {
    const stored = read();
    if (!stored) throw new HttpError(HTTP_STATUS.notFound, 'notFound');
    return describeCertificate(stored.cert);
  }

  function save({ cert, key } = {}) {
    assertValid(isMatchingPair(cert, key), 'invalidCertificate');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(certificatePath, cert);
    fs.writeFileSync(keyPath, key, { mode: 0o600 });
    return describeCertificate(cert);
  }

  return { read, describe, save };
}

module.exports = createCertificateStore;
