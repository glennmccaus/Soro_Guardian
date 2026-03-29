/**
 * Cardiac Rhythm Prediction Module - Clinical Mode
 * Predict rapid heart rhythm events before they happen
 * UNLOCKED: Clinical mode only
 */

export class VTPredictionEngine {
  constructor() {
    this.predictionWindow = 300;
    this.rapidRhythmThreshold = 140;
    this.confidenceThreshold = 0.65;
  }

  predictRapidRhythm(hrHistory, profile) {
    if (hrHistory.length < 10) {
      return { risk: 0, confidence: 0, prediction: 'insufficient_data' };
    }

    const recentHR = hrHistory.slice(-this.predictionWindow);
    
    const trendRisk = this.analyzeTrend(recentHR);
    const variabilityRisk = this.analyzeVariability(recentHR);
    const baselineRisk = this.getBaselineRisk(profile);
    const patternRisk = this.detectPreEventPatterns(recentHR);

    const rhythmRisk = 
      trendRisk * 0.35 +
      variabilityRisk * 0.25 +
      baselineRisk * 0.20 +
      patternRisk * 0.20;

    const confidence = this.calculateConfidence(recentHR.length, profile);

    let prediction = 'low_risk';
    if (rhythmRisk > 0.75) prediction = 'imminent';
    else if (rhythmRisk > 0.5) prediction = 'high_risk';
    else if (rhythmRisk > 0.3) prediction = 'moderate_risk';

    return {
      risk: rhythmRisk,
      confidence,
      prediction,
      factors: { trendRisk, variabilityRisk, baselineRisk, patternRisk }
    };
  }

  analyzeTrend(hrHistory) {
    const recent = hrHistory.slice(-30);
    if (recent.length < 2) return 0;

    const firstHalf = recent.slice(0, 15).reduce((sum, hr) => sum + hr, 0) / 15;
    const secondHalf = recent.slice(15).reduce((sum, hr) => sum + hr, 0) / 15;
    const trend = secondHalf - firstHalf;

    if (trend > 20) return 0.9;
    if (trend > 10) return 0.6;
    if (trend > 5) return 0.3;
    return 0.1;
  }

  analyzeVariability(hrHistory) {
    const recentVar = this.calculateVariability(hrHistory.slice(-30));
    const baselineVar = this.calculateVariability(hrHistory.slice(-60, -30));

    if (baselineVar === 0) return 0;

    const variabilityDrop = (baselineVar - recentVar) / baselineVar;
    
    if (variabilityDrop > 0.5) return 0.8;
    if (variabilityDrop > 0.3) return 0.5;
    return 0.2;
  }

  calculateVariability(hrData) {
    if (hrData.length < 2) return 0;
    const mean = hrData.reduce((sum, hr) => sum + hr, 0) / hrData.length;
    const variance = hrData.reduce((sum, hr) => sum + Math.pow(hr - mean, 2), 0) / hrData.length;
    return Math.sqrt(variance);
  }

  getBaselineRisk(profile) {
    if (!profile) return 0.3;

    let risk = 0;
    if (profile.cardiac_history?.irregular_episodes) risk += 0.4;
    if (profile.cardiac_history?.pacemaker_defib?.has_device) risk += 0.3;
    
    const heartAttacks = profile.cardiac_history?.heart_attacks || 0;
    risk += Math.min(0.3, heartAttacks * 0.15);

    return Math.min(1, risk);
  }

  detectPreEventPatterns(hrHistory) {
    const recent = hrHistory.slice(-20);
    if (recent.length < 20) return 0;

    const alternatingPattern = this.detectAlternatingPattern(recent);
    const accelerationPattern = this.detectAcceleration(recent);

    return Math.max(alternatingPattern, accelerationPattern);
  }

  detectAlternatingPattern(hrData) {
    let alternations = 0;
    for (let i = 1; i < hrData.length - 1; i++) {
      if ((hrData[i] > hrData[i-1] && hrData[i] > hrData[i+1]) ||
          (hrData[i] < hrData[i-1] && hrData[i] < hrData[i+1])) {
        alternations++;
      }
    }
    const alternationRate = alternations / (hrData.length - 2);
    return alternationRate > 0.6 ? 0.7 : 0.2;
  }

  detectAcceleration(hrData) {
    let increases = 0;
    for (let i = 1; i < hrData.length; i++) {
      if (hrData[i] > hrData[i-1]) increases++;
    }
    const increaseRate = increases / (hrData.length - 1);
    return increaseRate > 0.75 ? 0.8 : 0.2;
  }

  calculateConfidence(dataPoints, profile) {
    let confidence = 0.5;
    confidence += Math.min(0.2, (dataPoints / this.predictionWindow) * 0.2);
    if (profile?.cardiac_history) confidence += 0.15;
    if (profile?.medical_conditions?.length > 0) confidence += 0.15;
    return Math.min(1, confidence);
  }
}