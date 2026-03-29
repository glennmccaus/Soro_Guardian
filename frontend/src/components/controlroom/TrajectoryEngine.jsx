// Pure trajectory computation — no React dependency

export function computeSlope(history) {
  if (!history || history.length < 2) return 0;
  const len = history.length;
  // Linear regression slope over last N points
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < len; i++) {
    sumX  += i;
    sumY  += history[i];
    sumXY += i * history[i];
    sumX2 += i * i;
  }
  const denom = len * sumX2 - sumX * sumX;
  if (denom === 0) return 0;
  return (len * sumXY - sumX * sumY) / denom;
}

export function predictHR(current, slope, minutes) {
  return Math.round(current + slope * minutes);
}

// Returns: stable | watch | emergency
export function riskLevel(predictedHR, baselineHR) {
  const delta = predictedHR - baselineHR;
  if (delta > 40 || predictedHR > 150 || predictedHR < 40) return "emergency";
  if (delta > 20 || predictedHR > 110 || predictedHR < 50) return "watch";
  return "stable";
}

export function trajectoryLabel(slope) {
  if (slope >  2) return "↑ Rising fast";
  if (slope >  0.5) return "↗ Rising";
  if (slope < -2) return "↓ Falling fast";
  if (slope < -0.5) return "↘ Falling";
  return "→ Stable";
}