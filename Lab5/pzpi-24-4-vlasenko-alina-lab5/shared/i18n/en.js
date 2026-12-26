// Тексти, які однаково потрібні серверу та контролеру
module.exports = {
  intlLocale: 'en-GB',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  outcome: { applied: 'applied', rejected: 'rejected', postponed: 'postponed' },
  reason: {
    highestPriority: 'Highest priority ({priority})',
    lowerPriority: 'Rule “{winner}” won: priority {winnerPriority} against {priority}',
    duplicate: 'Rule “{winner}” already does the same',
    powerLimit: 'Power limit exceeded: {requiredW} W required, {maxPowerW} W allowed'
  },
  sensor: { temperature: 'temperature', illuminance: 'illuminance', motion: 'motion' }
};
