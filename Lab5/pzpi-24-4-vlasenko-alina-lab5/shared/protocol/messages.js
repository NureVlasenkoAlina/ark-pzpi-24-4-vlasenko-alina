// Повідомлення передаються у форматі JSON (UTF-8), час – в UTC за ISO 8601
const encodeMessage = (message) => JSON.stringify(message);

// Пошкоджене повідомлення не повинне зупиняти програму, тому повертається undefined
function decodeMessage(payload) {
  try {
    const message = JSON.parse(payload.toString('utf8'));
    return message && typeof message === 'object' ? message : undefined;
  } catch {
    return undefined;
  }
}

module.exports = { encodeMessage, decodeMessage };
