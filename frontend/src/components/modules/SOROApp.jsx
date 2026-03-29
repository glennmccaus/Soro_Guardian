/**
 * SORO App - Unified Entry Point
 * Orchestrates mode system, modules, and data flow
 */

import { WellnessRiskStratifier } from './wellness/riskStratification';
import { HeartRateMonitor } from './wellness/heartRate';
import { SleepTracker } from './wellness/sleepTracker';
import { RecoveryScoreCalculator } from './wellness/recoveryScore';
import { ArrhythmiaDetector } from './clinical/arrhythmiaDetector';
import { VTPredictionEngine } from './clinical/vtPrediction';
import { EmergencyManager } from './clinical/emergencyManager';
import { ClinicalDashboard } from './clinical/clinicalDashboard';
import { FDALogger } from './clinical/fdaLogger';

export class SOROApp {
  constructor(mode = 'wellness', config = {}) {
    this.currentMode = mode;
    this.config = config;

    // Wellness modules (always active)
    this.riskEngine = new WellnessRiskStratifier();
    this.heartRateMonitor = new HeartRateMonitor();
    this.sleepTracker = new SleepTracker();
    this.recoveryCalculator = new RecoveryScoreCalculator();

    // Clinical modules (locked until clinical mode)
    this.arrhythmiaDetector = null;
    this.vtPredictor = null;
    this.emergencyManager = null;
    this.clinicalDashboard = null;

    // FDA modules (locked until FDA study mode)
    this.fdaLogger = null;

    this.initializeModules();
  }

  initializeModules() {
    // Unlock modules based on mode
    if (this.currentMode === 'clinical' || this.currentMode === 'fda_study') {
      this.arrhythmiaDetector = new ArrhythmiaDetector();
      this.vtPredictor = new VTPredictionEngine();
      this.emergencyManager = new EmergencyManager(this.config.emergency || {});
      this.clinicalDashboard = new ClinicalDashboard();
    }

    if (this.currentMode === 'fda_study') {
      this.fdaLogger = new FDALogger(
        this.config.studyId || 'SORO_001',
        this.config.participantId || 'unknown'
      );
    }
  }

  /**
   * Process incoming heart rate data
   */
  async processHeartRate(hrReading, userProfile, recentData) {
    const results = {
      mode: this.currentMode,
      timestamp: new Date().toISOString(),
      hrReading
    };

    // Wellness: Silent risk stratification (always runs)
    results.risk = this.riskEngine.calculateRisk(userProfile, recentData.vitals, recentData.sleep);

    // Clinical: Arrhythmia detection
    if (this.arrhythmiaDetector && recentData.hrStream) {
      results.arrhythmia = this.arrhythmiaDetector.analyzeRhythm(recentData.hrStream);
      
      // VT prediction
      if (this.vtPredictor) {
        results.vtPrediction = this.vtPredictor.predictVT(recentData.hrHistory, userProfile);
      }

      // Emergency escalation if needed
      if (this.emergencyManager && results.arrhythmia.length > 0) {
        const needsEmergency = this.emergencyManager.needsEmergencyResponse(results.arrhythmia);
        if (needsEmergency) {
          results.emergency = await this.emergencyManager.escalate(
            results.arrhythmia[0].type,
            { hrReading, userProfile }
          );
        }
      }
    }

    // FDA: Log all events
    if (this.fdaLogger) {
      await this.fdaLogger.logEvent('heart_rate_processed', results);
    }

    return results;
  }

  /**
   * Calculate wellness metrics
   */
  getWellnessMetrics(data) {
    const { vitals, sleepData, restingHR, yesterdayActivity } = data;

    return {
      heartRate: this.heartRateMonitor.getWellnessInsights(vitals),
      sleep: sleepData ? {
        quality: this.sleepTracker.calculateSleepQuality(sleepData),
        recommendations: this.sleepTracker.getSleepRecommendations(sleepData.quality, sleepData)
      } : null,
      recovery: this.recoveryCalculator.calculateRecoveryScore({
        sleepQuality: sleepData?.quality,
        hrv: data.hrv,
        restingHR,
        yesterdayActivity
      })
    };
  }

  /**
   * Get dashboard configuration
   */
  getDashboardConfig() {
    if (this.currentMode === 'wellness') {
      return {
        cards: ['Recovery Score', 'Sleep Quality', 'Heart Rate', 'Activity'],
        updateInterval: 60000
      };
    } else if (this.currentMode === 'clinical') {
      return this.clinicalDashboard.getDefaultWidgets();
    } else if (this.currentMode === 'fda_study') {
      return {
        cards: ['Study Protocol', 'Ground Truth', 'Audit Logs', 'Adverse Events'],
        updateInterval: 1000
      };
    }
  }

  /**
   * Switch operating mode
   */
  switchMode(newMode, credentials = {}) {
    const validTransitions = {
      wellness: ['clinical', 'fda_study'],
      clinical: ['fda_study'],
      fda_study: []
    };

    if (!validTransitions[this.currentMode].includes(newMode)) {
      return { success: false, reason: 'invalid_transition' };
    }

    // Validate credentials
    if (newMode === 'clinical' && (!credentials.riskScore || credentials.riskScore < 0.6)) {
      return { success: false, reason: 'risk_threshold_not_met' };
    }

    if (newMode === 'fda_study' && (!credentials.irbApproval || !credentials.informedConsent)) {
      return { success: false, reason: 'regulatory_approval_missing' };
    }

    this.currentMode = newMode;
    this.initializeModules();

    return { success: true, mode: newMode };
  }
}