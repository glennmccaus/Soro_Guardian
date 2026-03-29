/**
 * Sleep Tracking Module - Wellness Mode
 * Basic sleep quality analysis for wellness
 */

export class SleepTracker {
  constructor() {
    this.optimalSleepHours = { min: 7, max: 9 };
  }

  /**
   * Calculate sleep quality score (0-100)
   */
  calculateSleepQuality(sleepData) {
    if (!sleepData) return null;

    const { duration, deepSleep, remSleep, interruptions } = sleepData;

    let score = 100;

    // Duration penalty
    if (duration < this.optimalSleepHours.min) {
      score -= (this.optimalSleepHours.min - duration) * 10;
    } else if (duration > this.optimalSleepHours.max) {
      score -= (duration - this.optimalSleepHours.max) * 5;
    }

    // Deep sleep penalty (should be 15-20% of total)
    if (deepSleep) {
      const deepSleepPercent = (deepSleep / duration) * 100;
      if (deepSleepPercent < 15) score -= 15;
      if (deepSleepPercent < 10) score -= 10;
    }

    // Interruptions penalty
    if (interruptions > 5) score -= interruptions * 2;

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Get sleep recommendations
   */
  getSleepRecommendations(sleepQuality, recentSleepData) {
    const recommendations = [];

    if (sleepQuality < 60) {
      recommendations.push({
        priority: 'high',
        message: 'Your sleep quality needs improvement',
        actions: [
          'Aim for 7-9 hours per night',
          'Keep a consistent sleep schedule',
          'Avoid screens 1 hour before bed'
        ]
      });
    } else if (sleepQuality < 80) {
      recommendations.push({
        priority: 'medium',
        message: 'Good sleep, but room for improvement',
        actions: [
          'Try meditation before bed',
          'Keep bedroom cool (65-68°F)',
          'Limit caffeine after 2pm'
        ]
      });
    } else {
      recommendations.push({
        priority: 'low',
        message: 'Excellent sleep quality!',
        actions: ['Keep up your current sleep routine']
      });
    }

    return recommendations;
  }

  /**
   * Estimate sleep fragmentation
   */
  calculateSleepFragmentation(sleepData) {
    if (!sleepData || !sleepData.interruptions) return 0;
    const { interruptions, duration } = sleepData;
    return interruptions / duration; // Interruptions per hour
  }
}