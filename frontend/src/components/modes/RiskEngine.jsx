/**
 * Silent Risk Stratification Engine
 * 
 * Runs in background to calculate cardiovascular risk based on:
 * - Age
 * - Resting heart rate
 * - Heart rate variability (HRV)
 * - Medical conditions
 * - Sleep quality
 */
export class RiskEngine {
  constructor() {
    this.weights = {
      age: 0.25,
      restingHR: 0.2,
      hrv: 0.2,
      conditions: 0.15,
      sleep: 0.2
    };

    this.thresholds = {
      wellness: 0.0,
      monitoring: 0.4,
      suggestClinical: 0.6,
      urgentReferral: 0.8
    };
  }

  calculateBaselineRisk(profile, vitals = []) {
    if (!profile) {
      return { score: 0, action: 'continue_wellness', factors: {} };
    }

    // Calculate age score (0-1 scale)
    const age = profile.date_of_birth 
      ? new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear()
      : 50;
    const ageScore = Math.min(age / 100, 1);

    // Calculate resting HR score (deviation from 65 bpm)
    const avgRestingHR = this._getAverageHeartRate(vitals) || 65;
    const restingHRScore = Math.min(Math.abs(avgRestingHR - 65) / 35, 1);

    // Calculate HRV score (lower HRV = higher risk)
    const avgHRV = this._getAverageHRV(vitals) || 60;
    const hrvScore = Math.max(0, 1 - avgHRV / 80);

    // Calculate conditions score
    const conditionsCount = profile.medical_conditions?.length || 0;
    const hasCardiacHistory = profile.cardiac_history?.heart_attacks > 0 || 
                              profile.cardiac_history?.stents > 0 ||
                              profile.cardiac_history?.pacemaker_defib?.has_device;
    const conditionsScore = Math.min((conditionsCount * 0.15) + (hasCardiacHistory ? 0.3 : 0), 1);

    // Calculate sleep score (placeholder - would need sleep data)
    const sleepScore = 0.2; // Default moderate

    // Weighted risk score
    const riskScore = 
      this.weights.age * ageScore +
      this.weights.restingHR * restingHRScore +
      this.weights.hrv * hrvScore +
      this.weights.conditions * conditionsScore +
      this.weights.sleep * sleepScore;

    // Determine action
    let action = 'continue_wellness';
    if (riskScore >= this.thresholds.urgentReferral) {
      action = 'urgent_referral';
    } else if (riskScore >= this.thresholds.suggestClinical) {
      action = 'suggest_clinical';
    } else if (riskScore >= this.thresholds.monitoring) {
      action = 'increase_monitoring';
    }

    return {
      score: riskScore,
      action,
      factors: {
        age: { score: ageScore, value: age },
        restingHR: { score: restingHRScore, value: avgRestingHR },
        hrv: { score: hrvScore, value: avgHRV },
        conditions: { score: conditionsScore, count: conditionsCount, hasCardiac: hasCardiacHistory },
        sleep: { score: sleepScore }
      },
      recommendation: this._getRecommendation(action, riskScore)
    };
  }

  _getAverageHeartRate(vitals) {
    if (!vitals || vitals.length === 0) return null;
    const hrReadings = vitals
      .filter(v => v.heart_rate)
      .map(v => v.heart_rate);
    if (hrReadings.length === 0) return null;
    return hrReadings.reduce((sum, hr) => sum + hr, 0) / hrReadings.length;
  }

  _getAverageHRV(vitals) {
    // Placeholder - HRV would come from wearable data
    // For now, estimate based on age and conditions
    return null;
  }

  _getRecommendation(action, score) {
    switch (action) {
      case 'urgent_referral':
        return {
          title: 'Urgent Clinical Review Recommended',
          message: 'Your cardiovascular risk profile suggests you may benefit from clinical monitoring. Please consult your healthcare provider.',
          priority: 'critical'
        };
      case 'suggest_clinical':
        return {
          title: 'Consider Clinical Monitoring',
          message: 'Your health profile indicates you might benefit from upgraded monitoring. Talk to your doctor about cardiac care.',
          priority: 'high'
        };
      case 'increase_monitoring':
        return {
          title: 'Enhanced Monitoring Suggested',
          message: 'We recommend tracking your vitals more frequently to better understand your health patterns.',
          priority: 'medium'
        };
      default:
        return {
          title: 'Wellness Monitoring Active',
          message: 'Your current health profile is within normal wellness ranges. Continue your healthy habits!',
          priority: 'low'
        };
    }
  }

  // Real-time risk assessment for incoming vitals
  assessRealTimeRisk(vital) {
    const risks = [];

    if (vital.heart_rate) {
      if (vital.heart_rate > 120 && !vital.is_vt_episode) { // is_vt_episode is a legacy field name kept for data compatibility
        risks.push({ type: 'tachycardia', severity: 'medium', value: vital.heart_rate });
      }
      if (vital.heart_rate < 50) {
        risks.push({ type: 'bradycardia', severity: 'medium', value: vital.heart_rate });
      }
    }

    if (vital.is_vt_episode) {
      risks.push({ type: 'cardiac_episode', severity: 'critical', episode_severity: vital.episode_severity });
    }

    if (vital.oxygen_saturation && vital.oxygen_saturation < 90) {
      risks.push({ type: 'hypoxia', severity: 'high', value: vital.oxygen_saturation });
    }

    return {
      hasRisks: risks.length > 0,
      risks,
      maxSeverity: risks.length > 0 
        ? risks.reduce((max, r) => this._compareSeverity(r.severity, max) > 0 ? r.severity : max, 'low')
        : 'none'
    };
  }

  _compareSeverity(a, b) {
    const levels = { none: 0, low: 1, medium: 2, high: 3, critical: 4 };
    return levels[a] - levels[b];
  }
}