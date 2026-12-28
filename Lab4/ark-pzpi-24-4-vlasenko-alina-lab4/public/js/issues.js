// Конфлікти, цикли та перевантаження за всіма будинками
import { byId, createElement } from './dom.js';
import { api } from './api.js';
import { t } from './i18n.js';

export const listIssues = ({ conflicts, cycles, overloads }) => [...conflicts, ...cycles, ...overloads]
  .map((issue) => issue.message);

function createHouseBlock(report) {
  const block = createElement('div', 'house-issues');
  const messages = listIssues(report);
  const list = createElement('ul');
  list.append(...messages.map((message) => createElement('li', '', message)));
  block.append(createElement('h3', '', report.house), messages.length ? list : createElement('p', '', t('noIssues')),
    createElement('small', '', t('forecast', { kwh: report.forecast.weekKWh })));
  return block;
}

export async function loadIssues() {
  const houses = await api('/houses');
  const reports = await Promise.all(houses.map((house) => api(`/houses/${house._id}/analysis`)));
  byId('issues').replaceChildren(...reports.map(createHouseBlock));
}
