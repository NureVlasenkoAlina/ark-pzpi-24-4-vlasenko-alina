// Тижневий план: між сусідніми межами розкладів набір активних правил не змінюється
const { MINUTES_PER_HOUR, toWeekIntervals, coversMinute } = require('./schedule');
const { resolveActiveRules } = require('./resolve');
const { EVENT_TYPE } = require('./devices');
const { RULE_ACTION, TRIGGER_TYPE } = require('./rules');

const WATTS_PER_KILOWATT = 1000;

function buildWeekPlan(rules, limits) {
  const schedules = rules
    .filter((rule) => rule.enabled !== false)
    .map((rule) => ({ rule, intervals: toWeekIntervals(rule) }));
  const edges = schedules.flatMap(({ intervals }) => intervals.flatMap(({ start, end }) => [start, end]));
  const points = [...new Set(edges)].sort((first, second) => first - second);
  return points.slice(1).map((end, index) => {
    const start = points[index];
    const active = schedules.filter(({ intervals }) => coversMinute(intervals, start)).map(({ rule }) => rule);
    return { start, end, decisions: resolveActiveRules(active, limits) };
  });
}

function addInterval(intervals, { start, end }) {
  const previous = intervals.at(-1);
  if (previous?.end === start) previous.end = end;
  else intervals.push({ start, end });
}

// Проміжки, у яких відкладаються ті самі правила, збираються в один запис
function findOverloads(plan) {
  const overloads = new Map();
  for (const segment of plan) {
    const postponed = segment.decisions.filter(({ outcome }) => outcome === EVENT_TYPE.postponed);
    if (!postponed.length) continue;
    const rules = postponed.map(({ rule }) => rule);
    const requiredW = Math.max(...postponed.map(({ params }) => params.requiredW));
    const key = rules.map((rule) => `${rule.name}:${rule._id}`).join('|');
    if (!overloads.has(key)) overloads.set(key, { rules, requiredW, intervals: [] });
    addInterval(overloads.get(key).intervals, segment);
  }
  return [...overloads.values()];
}

// E = Σ(Pᵢ·tᵢ)/1000, враховуються лише правила за часом, бо тривалість інших наперед невідома
function forecastEnergy(rules, limits) {
  const timeRules = rules.filter((rule) => (rule.trigger?.type || TRIGGER_TYPE.time) === TRIGGER_TYPE.time);
  const energyByDevice = new Map();
  for (const { start, end, decisions } of buildWeekPlan(timeRules, limits)) {
    const running = decisions.filter(({ rule, outcome }) => outcome === EVENT_TYPE.applied
      && rule.action === RULE_ACTION.on);
    for (const { rule } of running) {
      const deviceId = String(rule.deviceId);
      const hours = (end - start) / MINUTES_PER_HOUR;
      const kWh = (limits.devicePower.get(deviceId) || 0) * hours / WATTS_PER_KILOWATT;
      energyByDevice.set(deviceId, (energyByDevice.get(deviceId) || 0) + kWh);
    }
  }
  return energyByDevice;
}

module.exports = { buildWeekPlan, findOverloads, forecastEnergy };
