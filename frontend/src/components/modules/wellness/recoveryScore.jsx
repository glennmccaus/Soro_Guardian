/**
 * Recovery Score Module - Wellness Mode
 * Daily readiness and recovery tracking
 */

export class RecoveryScoreCalculator {
  constructor() {
    this.weights = {
      sleep: 0.35,
      hrv: 0.25,
      restingHR: 0.25,
      activity: 0.15
    };
  }

  /**
   * Calculate daily recovery score (0-100)
   */
  calculateRecoveryScore(data) {
    const { sleepQuality, hrv, restingHR, yesterdayActivity } = data;

    let score = 0;

    // Sleep component (0-35 points)
    if (sleepQuality) {
      score += (sleepQuality / 100) * 35;
    }

    // HRV component (0-25 points)
    if (hrv) {
      // Higher HRV = better recovery (normalize to 0-100 scale)
      const hrvScore = Math.min(100, (hrv / 80) * 100);
      score += (hrvScore / 100) * 25;
    }

    // Resting HR component (0-25 points)
    if (restingHR) {
      // Lower resting HR = better recovery
      const hrScore = Math.max(0, 100 - ((restingHR - 50) * 2));
      score += (hrScore / 100) * 25;
    }

    // Activity component (0-15 points)
    if (yesterdayActivity) {
      // Moderate activity = good recovery
      const activityScore = yesterdayActivity > 30 ? 100 : (yesterdayActivity / 30) * 100;
      score += (activityScore / 100) * 15;
    }

    return Math.round(Math.max(0, Math.min(100, score)));
  }

  /**
   * Get recovery status and recommendations
   */
  getRecoveryStatus(score) {
    if (score >= 85) {
      return {
        status: 'excellent',
        message: 'Fully recovered and ready for intense activity',
        color: 'green',
        emoji: '🔋'
      };
    } else if (score >= 70) {
      return {
        status: 'good',
        message: 'Well recovered, normal activity recommended',
        color: 'blue',
        emoji: '✅'
      };
    } else if (score >= 50) {
      return {
        status: 'moderate',
        message: 'Partial recovery, take it easy today',
        color: 'yellow',
        emoji: '⚡'
      };
    } else {
      return {
        status: 'low',
        message: 'Low recovery, prioritize rest and sleep',
        color: 'orange',
        emoji: '😴'
      };
    }
  }
}