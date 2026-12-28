// Плитки пристроїв одночасно працюють як фільтр правил
import { byId, createElement } from './dom.js';
import { state } from './state.js';
import { t } from './i18n.js';

const ICONS = {
  light: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3 11v1h6v-1a6 6 0 0 0-3-11z"/>',
  heater: '<path d="M6 6v12M10 6v12M14 6v12M18 6v12M4 9h16M4 15h16"/>',
  ventilation: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
  curtains: '<path d="M3 4h18M5 4v16c4-3 5-9 4-16M19 4v16c-4-3-5-9-4-16"/>',
  vacuum: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="2"/><path d="M7 15h10"/>'
};

export function createIcon(device) {
  const box = createElement('span', 'ico');
  // Значок береться лише з наведеного списку, тому innerHTML тут безпечний
  box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[device?.type] || ICONS.light}</svg>`;
  return box;
}

export function renderDevices(onFilterChange) {
  byId('tiles').replaceChildren(...state.devices.map((device) => {
    const tile = createElement('button', 'tile');
    tile.type = 'button';
    tile.setAttribute('aria-pressed', device._id === state.activeDeviceId);
    tile.append(createIcon(device), createElement('span', '', device.name),
      createElement('small', '', `${device.powerW} ${t('watt')}`));
    tile.onclick = () => {
      state.activeDeviceId = state.activeDeviceId === device._id ? '' : device._id;
      renderDevices(onFilterChange);
      onFilterChange();
    };
    return tile;
  }));
}
