// Модель кімнати за законом охолодження Ньютона: температура експоненційно наближається
// до рівноважної T∞, яка залежить від вулиці та обігрівача
const equilibriumTemperature = ({ outsideC, isHeating }, heaterGainC) => outsideC + (isHeating ? heaterGainC : 0);

// T(t + Δt) = T∞ + (T(t) − T∞) · e^(−Δt / τ)
function nextTemperature(currentC, { equilibriumC, elapsedMs, timeConstantMs }) {
  return equilibriumC + (currentC - equilibriumC) * Math.exp(-elapsedMs / timeConstantMs);
}

// Обернена формула: t = τ · ln((T∞ − T) / (T∞ − Tціль)). Повертає undefined, якщо ціль недосяжна
function timeToReach(targetC, { currentC, equilibriumC, timeConstantMs }) {
  if (currentC >= targetC) return 0;
  if (targetC >= equilibriumC) return undefined;
  return timeConstantMs * Math.log((equilibriumC - currentC) / (equilibriumC - targetC));
}

module.exports = { equilibriumTemperature, nextTemperature, timeToReach };
