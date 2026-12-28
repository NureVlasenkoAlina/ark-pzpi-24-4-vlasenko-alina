import { byId, createElement } from './dom.js';
import { api } from './api.js';
import { createTimeline } from './format.js';

const FULL_SHARE_PERCENT = 100;
const KWH_DECIMALS = 2;

function createStatItem({ device, count, totalKWh }, total) {
  const share = total ? (totalKWh / total) * FULL_SHARE_PERCENT : 0;
  const line = createElement('div');
  line.append(createElement('span', '', `${device} · увімкнень: ${count}`),
    createElement('b', '', `${totalKWh} кВт·год`));
  const item = createElement('div', 'stat');
  item.append(line, createTimeline([[0, share]]));
  return item;
}

export async function loadStats() {
  const stats = await api('/stats/energy');
  const total = stats.reduce((sum, stat) => sum + stat.totalKWh, 0);
  byId('total').replaceChildren(`${total.toFixed(KWH_DECIMALS)} `, createElement('small', '', 'кВт·год'));
  byId('stats').replaceChildren(...stats.map((stat) => createStatItem(stat, total)));
}
