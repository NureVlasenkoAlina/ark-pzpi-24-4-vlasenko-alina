// Виведення повідомлень пристрою, щоб вони не розривали рядок, який набирає користувач
const { createFormatter, formatStep } = require('./format');

function createView({ settings, write }) {
  const format = (timeZone) => createFormatter(settings.get(), timeZone);

  return {
    format,
    showNotice: (key, params) => write(format().text(`notice.${key}`, params)),
    showError: (error) => write(format().text('line.error', { message: error.message })),
    showStep(result, { devices, snapshot }) {
      formatStep(result, devices, format(snapshot.house.timezone)).forEach(write);
    }
  };
}

module.exports = { createView };
