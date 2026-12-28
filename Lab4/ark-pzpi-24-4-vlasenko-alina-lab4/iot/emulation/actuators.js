// Емульовані виконавчі пристрої будинку: стан і лічильник спожитої енергії
const { energyKWh } = require('../logic/energy');

const createActuator = ({ _id, name, type, powerW }, previous) => ({
  isOn: false, isPowered: false, energyKWh: 0, ...previous, id: _id, name, type, powerW
});

function createActuators() {
  const devices = new Map();

  return {
    // Лічильники й стани зберігаються, коли сервер надсилає оновлений список пристроїв
    configure(list) {
      const updated = list.map((device) => createActuator(device, devices.get(device._id)));
      devices.clear();
      updated.forEach((device) => devices.set(device.id, device));
    },
    // Нараховує енергію за проміжок часу та повертає, скільки її припало на кожне правило
    consume(elapsedMs) {
      return [...devices.values()].filter((device) => device.isPowered).map((device) => {
        const kWh = energyKWh(device.powerW, elapsedMs);
        device.energyKWh += kWh;
        return { ruleId: device.ruleId, kWh };
      });
    },
    // Застосовує новий план і повертає лише пристрої, стан яких змінився
    apply(plan) {
      return [...plan].flatMap(([id, state]) => {
        const device = devices.get(id);
        const hasChanged = device.isPowered !== state.isPowered || device.isOn !== state.isOn;
        Object.assign(device, state);
        return hasChanged ? [{ ...device }] : [];
      });
    },
    isRunning: (type) => [...devices.values()].some((device) => device.type === type && device.isPowered),
    poweredIds: () => new Set([...devices.values()].filter((device) => device.isPowered).map((device) => device.id)),
    // Стани потрібні правилам, що залежать від дії іншого пристрою
    states: () => Object.fromEntries([...devices.values()].map(({ id, isOn }) => [id, isOn ? 'on' : 'off'])),
    list: () => [...devices.values()].map((device) => ({ ...device }))
  };
}

module.exports = { createActuators };
