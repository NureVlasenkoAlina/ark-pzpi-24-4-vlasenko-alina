const shared = require('../../shared/i18n/en');

module.exports = {
  ...shared,
  notice: {
    started: 'Controller started. House {house}, broker {broker}. Type help for commands',
    cached: 'Rules in the device memory: {rules}',
    online: 'Connected to the broker',
    offline: 'No connection to the broker: the device follows the stored rules',
    rulesReceived: 'Received from the server: {rules} rules, {devices} devices',
    configured: 'Settings changed: {keys}',
    restarted: 'The device has been restarted',
    reset: 'Settings, rules and queue were reset to factory state',
    done: 'Done',
    usage: 'Wrong command or value. Type help for commands'
  },
  line: {
    decision: '{time}  {device}: {outcome} “{rule}” – {reason}',
    on: '{time}  {device}: turned on',
    off: '{time}  {device}: turned off',
    error: 'Error: {message}'
  },
  status: {
    time: 'House time: {time}',
    sensors: 'Sensors: temperature {temperature}, illuminance {illuminance} lx, motion {motion}',
    presence: 'Presence: {presence}',
    device: '  {name}: {state}, {energy} kWh',
    total: 'Total: {energy} kWh, cost {cost}',
    heating: 'About {minutes} min to reach {target}',
    unreachable: '{target} is unreachable at this outside temperature',
    queue: 'Events waiting to be sent: {count}',
    rule: '  {name}: {action}, {from}–{to}, priority {priority}'
  },
  word: {
    on: 'on', off: 'off', idle: 'on, heating not needed', yes: 'yes', no: 'no',
    enter: 'someone is inside', leave: 'nobody is inside', turnOn: 'turn on', turnOff: 'turn off'
  },
  help: {
    text: [
      'status – sensors, devices, energy            rules – stored rules',
      'settings – current settings                  set <name> <value> – change',
      'sensor <temperature|illuminance|motion> <number|auto> – set a sensor value',
      'spike <sensor> <number> – a single outlier   presence <enter|leave> – presence',
      'time <day 1-7> <HH:MM> – move the clock',
      'offline / online – drop or restore the connection',
      'restart    reset    exit'
    ].join('\n')
  }
};
