// Постійна пам’ять контролера: файли JSON у кодуванні UTF-8
const fs = require('fs');
const path = require('path');

const JSON_INDENT = 2;

function createJsonStore(filePath) {
  return {
    // Відсутній або пошкоджений файл не зупиняє пристрій: повертається значення за замовчуванням
    read(fallback) {
      try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
      } catch (error) {
        if (error.code !== 'ENOENT') console.warn(`${path.basename(filePath)}: ${error.message}`);
        return fallback;
      }
    },
    // Спочатку тимчасовий файл, потім перейменування: збій живлення не залишить половину даних
    write(value) {
      try {
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        const temporaryPath = `${filePath}.tmp`;
        fs.writeFileSync(temporaryPath, JSON.stringify(value, null, JSON_INDENT), 'utf8');
        fs.renameSync(temporaryPath, filePath);
      } catch (error) {
        console.error(`${path.basename(filePath)}: ${error.message}`);
      }
    },
    remove: () => fs.rmSync(filePath, { force: true })
  };
}

module.exports = { createJsonStore };
