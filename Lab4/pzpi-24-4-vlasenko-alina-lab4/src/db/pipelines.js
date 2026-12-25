const { EVENT_TYPE } = require('../../shared/domain/devices');

const KWH_DECIMALS = 2;

const ENERGY_BY_DEVICE = [
  { $match: { type: EVENT_TYPE.applied } },
  { $group: { _id: '$deviceId', totalKWh: { $sum: '$energyKWh' }, count: { $sum: 1 } } },
  { $lookup: { from: 'devices', localField: '_id', foreignField: '_id', as: 'device' } },
  { $unwind: '$device' },
  { $project: { _id: 0, device: '$device.name', totalKWh: { $round: ['$totalKWh', KWH_DECIMALS] }, count: 1 } },
  { $sort: { totalKWh: -1 } }
];

const RULES_PER_USER = [
  { $lookup: { from: 'rules', localField: '_id', foreignField: 'authorId', as: 'rules' } },
  { $project: { _id: 0, name: 1, rules: { $size: '$rules' } } },
  { $sort: { rules: -1 } }
];

// Кількість відхилених і відкладених спрацювань за пристроями
const CONFLICTS_BY_DEVICE = [
  { $match: { type: { $in: [EVENT_TYPE.rejected, EVENT_TYPE.postponed] } } },
  { $group: { _id: '$deviceId', count: { $sum: 1 } } },
  { $lookup: { from: 'devices', localField: '_id', foreignField: '_id', as: 'device' } },
  { $unwind: '$device' },
  { $project: { _id: 0, device: '$device.name', count: 1 } },
  { $sort: { count: -1 } }
];

module.exports = { ENERGY_BY_DEVICE, RULES_PER_USER, CONFLICTS_BY_DEVICE };
