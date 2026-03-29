/**
 * Silent Risk Stratification - Wellness Mode
 * Runs in background, no alerts to user
 * Used to determine mode upgrade eligibility
 */

export class WellnessRiskStratifier {
  constructor() {
    this.factors = {
      age: { weight: 0.25, thresholds: { low: 30, moderate: 50, high: 65 } },
      restingHR: { weight: 0.20, thresholds: { low: 60, moderate: 75, high: 85 } },
      hrv: { weight: 0.20, thresholds: { high: 70, moderate: 50, low: 30 } },
      conditions: { weight: 0.20 },
      sleep: { weight: 0.15, thresholds: { high: 80, moderate: 60, low: 40 } }
    };
  }

  /**
   * Silently calculate baseline cardiovascular risk
   * Returns score 0-1 (0 = low risk, 1 = high risk)
   */
  calculateRisk(profile, vitals, sleepData) {
    let totalRisk = 0;

    if (profile?.date_of_birth) {
      const age = this.calculateAge(profile.date_of_birth);
      totalRisk += this.calculateAgeFactor(age) * this.factors.age.weight;
    }

    const restingHR = this.getAverageRestingHR(vitals);
    if (restingHR) {
      totalRisk += this.calculateHRFactor(restingHR) * this.factors.restingHR.weight;
    }

    const hrv = this.estimateHRV(vitals);
    if (hrv) {
      totalRisk += this.calculateHRVFactor(hrv) * this.factors.hrv.weight;
    }

    totalRisk += this.calculateConditionsFactor(profile) * this.factors.conditions.weight;

    if (sleepData?.quality) {
      totalRisk += this.calculateSleepFactor(sleepData.quality) * this.factors.sleep.weight;
    }

    return Math.min(1, Math.max(0, totalRisk));
  }

  calculateAge(dateOfBirth) {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }

  calculateAgeFactor(age) {
    if (age < 30) return 0.1;
    if (age < 50) return 0.3;
    if (age < 65) return 0.6;
    return 0.9;
  }

  getAverageRestingHR(vitals) {
    if (!vitals || vitals.length === 0) return null;
    const hrReadings = vitals.filter(v => v.heart_rate).slice(0, 20);
    if (hrReadings.length === 0) return null;
    return hrReadings.reduce((sum, v) => sum + v.heart_rate, 0) / hrReadings.length;
  }

  calculateHRFactor(restingHR) {
    if (restingHR < 60) return 0.1;
    if (restingHR < 75) return 0.3;
    if (restingHR < 85) return 0.6;
    return 0.9;
  }

  estimateHRV(vitals) {
    if (!vitals || vitals.length < 5) return null;
    const hrReadings = vitals.filter(v => v.heart_rate).slice(0, 10).map(v => v.heart_rate);
    const mean = hrReadings.reduce((sum, hr) => sum + hr, 0) / hrReadings.length;
    const variance = hrReadings.reduce((sum, hr) => sum + Math.pow(hr - mean, 2), 0) / hrReadings.length;
    return Math.sqrt(variance);
  }

  calculateHRVFactor(hrv) {
    if (hrv > 70) return 0.1;
    if (hrv > 50) return 0.4;
    if (hrv > 30) return 0.7;
    return 0.9;
  }

  calculateConditionsFactor(profile) {
    if (!profile) return 0.2;

    let risk = 0;
    const conditionsCount = profile.medical_conditions?.length || 0;
    risk += Math.min(0.3, conditionsCount * 0.1);

    if (profile.cardiac_history) {
      if (profile.cardiac_history.heart_attacks > 0) risk += 0.3;
      if (profile.cardiac_history.stents > 0) risk += 0.2;
      if (profile.cardiac_history.pacemaker_defib?.has_device) risk += 0.2;
    }

    return Math.min(1, risk);
  }

  calculateSleepFactor(sleepQuality) {
    if (sleepQuality > 80) return 0.1;
    if (sleepQuality > 60) return 0.4;
    if (sleepQuality > 40) return 0.7;
    return 0.9;
  }

  shouldUpgradeToClinical(riskScore) {
    return riskScore >= 0.6; // 60% threshold
  }

  getSilentRecommendation(riskScore) {
    if (riskScore >= 0.8) {
      return { level: 'urgent', action: 'clinical_upgrade_strongly_recommended' };
    } else if (riskScore >= 0.6) {
      return { level: 'elevated', action: 'clinical_upgrade_suggested' };
    } else if (riskScore >= 0.4) {
      return { level: 'moderate', action: 'increased_monitoring' };
    }
    return { level: 'low', action: 'continue_wellness' };
  }
}