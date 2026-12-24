// Предметні правила: ролі, класи правил і пріоритет
const ROLE = { resident: 'resident', teacher: 'teacher', admin: 'admin' };
const ROLE_LEVEL = { [ROLE.resident]: 1, [ROLE.teacher]: 2, [ROLE.admin]: 3 };
const RULE_CLASS = { economy: 1, comfort: 2, safety: 3 };

const CLASS_WEIGHT = 100;
const ROLE_WEIGHT = 10;

// Пріоритет правила: W = 100*C + 10*R + M
function calculatePriority(ruleClass, role, manualPriority = 0) {
  return CLASS_WEIGHT * ruleClass + ROLE_WEIGHT * ROLE_LEVEL[role] + manualPriority;
}

module.exports = { ROLE, RULE_CLASS, calculatePriority };
