/**
 * Heart Rate Monitoring Module - Wellness Mode
 * Tracks resting heart rate and provides wellness insights
 */

export class HeartRateMonitor {
  constructor(config = {}) {
    this.sampleRate = config.sampleRate || '1min'; // Wellness: 1-minute intervals
    this.alertThreshold = config.alertThreshold || null; // No alerts in wellness mode
    this.baselineWindow = 7; // days
  }

  /**
   * Calculate resting heart rate from recent vitals
   */
  calculateRestingHR(vitals) {
    if (!vitals || vitals.length === 0) return null;

    const recentVitals = vitals
      .filter(v => v.heart_rate && v.source !== 'simulated')
      .slice(0, 20);

    if (recentVitals.length === 0) return null;

    const total = recentVitals.reduce((sum, v) => sum + v.heart_rate, 0);
    return Math.round(total / recentVitals.length);
  }

  /**
   * Calculate heart rate variability (HRV) trend
   */
  calculateHRVTrend(vitals) {
    if (!vitals || vitals.length < 2) return { trend: 'stable', value: null };

    const hrReadings = vitals
      .filter(v => v.heart_rate)
      .slice(0, 10)
      .map(v => v.heart_rate);

    if (hrReadings.length < 2) return { trend: 'stable', value: null };

    // Simple standard deviation as HRV proxy
    const mean = hrReadings.reduce((sum, hr) => sum + hr, 0) / hrReadings.length;
    const variance = hrReadings.reduce((sum, hr) => sum + Math.pow(hr - mean, 2), 0) / hrReadings.length;
    const stdDev = Math.sqrt(variance);

    // Determine trend
    let trend = 'stable';
    if (stdDev > 15) trend = 'high_variability';
    if (stdDev < 5) trend = 'low_variability';

    return { trend, value: Math.round(stdDev) };
  }

  /**
   * Get wellness insights based on HR data
   */
  getWellnessInsights(vitals) {
    const restingHR = this.calculateRestingHR(vitals);
    const hrv = this.calculateHRVTrend(vitals);

    const insights = [];

    if (restingHR) {
      if (restingHR < 60) {
        insights.push({
          type: 'positive',
          message: 'Excellent resting heart rate - sign of good cardiovascular fitness',
          metric: `${restingHR} BPM`
        });
      } else if (restingHR > 80) {
        insights.push({
          type: 'suggestion',
          message: 'Consider increasing aerobic exercise to lower resting heart rate',
          metric: `${restingHR} BPM`
        });
      } else {
        insights.push({
          type: 'neutral',
          message: 'Normal resting heart rate',
          metric: `${restingHR} BPM`
        });
      }
    }

    if (hrv.value) {
      insights.push({
        type: 'info',
        message: `Heart rate variability: ${hrv.trend.replace('_', ' ')}`,
        metric: `${hrv.value} ms`
      });
    }

    return insights;
  }
}