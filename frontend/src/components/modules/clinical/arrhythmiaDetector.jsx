/**
 * Arrhythmia Detection Module - Clinical Mode
 * Real-time heart rhythm analysis
 * UNLOCKED: Clinical mode only
 */

export class ArrhythmiaDetector {
  constructor(config = {}) {
    this.sampleRate = config.sampleRate || '1sec'; // Clinical: 1-second resolution
    this.detectionThresholds = {
      tachycardia: 120,
      bradycardia: 50,
      rapidRhythmThreshold: 140,
      aFibVariance: 20
    };
    this.alertsEnabled = true;
  }

  /**
   * Analyze heart rhythm for arrhythmias
   */
  analyzeRhythm(hrStream) {
    const detections = [];

    const avgHR = hrStream.reduce((sum, hr) => sum + hr, 0) / hrStream.length;
    if (avgHR > this.detectionThresholds.tachycardia) {
      detections.push({
        type: 'tachycardia',
        severity: avgHR > 140 ? 'critical' : 'moderate',
        avgHR,
        confidence: 0.85
      });
    }

    if (avgHR < this.detectionThresholds.bradycardia) {
      detections.push({
        type: 'bradycardia',
        severity: avgHR < 40 ? 'critical' : 'moderate',
        avgHR,
        confidence: 0.85
      });
    }

    const rrIntervals = this.calculateRRIntervals(hrStream);
    const rrVariance = this.calculateVariance(rrIntervals);
    if (rrVariance > this.detectionThresholds.aFibVariance) {
      detections.push({
        type: 'atrial_fibrillation',
        severity: 'high',
        variance: rrVariance,
        confidence: 0.75
      });
    }

    if (this.detectRapidRhythmPattern(hrStream)) {
      detections.push({
        type: 'rapid_cardiac_rhythm',
        severity: 'critical',
        avgHR,
        confidence: 0.70
      });
    }

    return detections;
  }

  calculateRRIntervals(hrStream) {
    return hrStream.map(hr => 60000 / hr);
  }

  calculateVariance(values) {
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  detectRapidRhythmPattern(hrStream) {
    if (hrStream.length < 30) return false;
    const sustained = hrStream.slice(-30).every(hr => hr > this.detectionThresholds.rapidRhythmThreshold);
    return sustained;
  }

  shouldAlert(detections) {
    if (!this.alertsEnabled) return false;
    return detections.some(d => d.severity === 'critical');
  }
}