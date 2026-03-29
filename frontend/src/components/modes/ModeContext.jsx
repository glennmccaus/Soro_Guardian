import React, { createContext, useContext, useState, useEffect } from 'react';
import { RiskEngine } from './RiskEngine';

const ModeContext = createContext();

export const useMode = () => {
  const context = useContext(ModeContext);
  if (!context) {
    throw new Error('useMode must be used within ModeProvider');
  }
  return context;
};

// Feature registry with mode-specific exposure
const FEATURES = {
  heartRateMonitoring: {
    wellness: { visible: true, enabled: true, resolution: '1min', alerts: false },
    clinical: { visible: true, enabled: true, resolution: '1sec', alerts: true },
    fda_study: { visible: true, enabled: true, resolution: '100ms', alerts: true, validated: true }
  },
  sleepTracking: {
    wellness: { visible: true },
    clinical: { visible: true },
    fda_study: { visible: true }
  },
  stressLevel: {
    wellness: { visible: true },
    clinical: { visible: true },
    fda_study: { visible: true }
  },
  dailyActivity: {
    wellness: { visible: true },
    clinical: { visible: true },
    fda_study: { visible: true }
  },
  arrhythmiaDetection: {
      wellness: { visible: false, enabled: true }, // silent
      clinical: { visible: true, enabled: true },
      fda_study: { visible: true, enabled: true, validated: true }
    },
    rhythmPrediction: {
      wellness: { visible: false, enabled: true }, // silent
      clinical: { visible: true, enabled: true },
      fda_study: { visible: true, enabled: true, validated: true }
    },
  medicationTracking: {
    clinical: { visible: true },
    fda_study: { visible: true }
  },
  emergencyProtocol: {
    wellness: { visible: false },
    clinical: { visible: true, autoCall: true },
    fda_study: { visible: true, autoCall: true, countdown: true }
  },
  federatedLearning: {
    wellness: { enabled: true, anonymized: true },
    clinical: { optIn: true },
    fda_study: { mandatory: true, validated: true }
  }
};

// Dashboard configurations
const DASHBOARDS = {
  wellness: {
    title: 'SORO Wellness',
    subtitle: 'Heart Health & Fitness',
    cards: ['recoveryScore', 'sleepQuality', 'stressLevel', 'dailyActivity', 'hrv'],
    softPromptThreshold: 0.6,
    urgentThreshold: 0.8
  },
  clinical: {
    title: 'SORO Guardian',
    subtitle: 'Cardiac Monitoring',
    cards: ['liveECG', 'arrhythmiaRisk', 'medications', 'emergencyReady', 'physicianDashboard']
  },
  fda_study: {
    title: 'SORO Clinical Study',
    subtitle: 'FDA Validation Trial',
    cards: ['studyProtocol', 'dataCollection', 'groundTruthLogging', 'adverseEvents', 'investigatorComm']
  }
};

export function ModeProvider({ children }) {
  const [operatingMode, setOperatingMode] = useState('wellness');
  const [riskEngine] = useState(() => new RiskEngine());
  const [currentRisk, setCurrentRisk] = useState(null);
  const [riskHistory, setRiskHistory] = useState([]);

  // Load mode from localStorage
  useEffect(() => {
    const savedMode = localStorage.getItem('soro_operating_mode');
    if (savedMode && ['wellness', 'clinical', 'fda_study'].includes(savedMode)) {
      setOperatingMode(savedMode);
    }

    // Load risk history
    const savedHistory = localStorage.getItem('soro_risk_history');
    if (savedHistory) {
      try {
        setRiskHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Error loading risk history:', e);
      }
    }
  }, []);

  // Save mode to localStorage
  useEffect(() => {
    localStorage.setItem('soro_operating_mode', operatingMode);
  }, [operatingMode]);

  // Calculate risk silently
  const calculateRisk = (profile, vitals) => {
    const risk = riskEngine.calculateBaselineRisk(profile, vitals);
    setCurrentRisk(risk);
    
    // Update history
    const newHistory = [...riskHistory, { timestamp: Date.now(), score: risk.score, action: risk.action }];
    if (newHistory.length > 30) newHistory.shift();
    setRiskHistory(newHistory);
    localStorage.setItem('soro_risk_history', JSON.stringify(newHistory));
    
    return risk;
  };

  // Feature exposure
  const isFeatureVisible = (featureName) => {
    const feature = FEATURES[featureName];
    return feature ? feature[operatingMode]?.visible || false : false;
  };

  const isFeatureEnabled = (featureName) => {
    const feature = FEATURES[featureName];
    if (!feature) return false;
    const config = feature[operatingMode];
    return config?.enabled || config?.visible || false;
  };

  const getFeatureConfig = (featureName) => {
    const feature = FEATURES[featureName];
    return feature ? feature[operatingMode] : null;
  };

  // Mode upgrade logic
  const requestModeUpgrade = async (targetMode, credentials = {}) => {
    if (operatingMode === 'wellness' && targetMode === 'clinical') {
      if (!currentRisk) {
        return { success: false, reason: 'risk_not_calculated' };
      }
      
      if (currentRisk.score >= 0.6) {
        setOperatingMode('clinical');
        return { success: true, mode: 'clinical', reason: 'risk_threshold_met' };
      }
      
      return { success: false, reason: 'risk_not_high_enough', currentScore: currentRisk.score, requiredScore: 0.6 };
    }

    if (operatingMode === 'clinical' && targetMode === 'fda_study') {
      if (!credentials.irbApproval || !credentials.informedConsent) {
        return { success: false, reason: 'missing_regulatory_approval' };
      }
      setOperatingMode('fda_study');
      return { success: true, mode: 'fda_study', studyId: credentials.studyId };
    }

    if (operatingMode === targetMode) {
      return { success: false, reason: 'already_in_mode' };
    }

    return { success: false, reason: 'invalid_transition' };
  };

  // Manual mode change (for testing/admin)
  const setMode = (mode) => {
    if (['wellness', 'clinical', 'fda_study'].includes(mode)) {
      setOperatingMode(mode);
      return { success: true, mode };
    }
    return { success: false, reason: 'invalid_mode' };
  };

  // Dashboard config
  const getDashboard = () => DASHBOARDS[operatingMode];

  const value = {
    operatingMode,
    currentRisk,
    riskHistory,
    isFeatureVisible,
    isFeatureEnabled,
    getFeatureConfig,
    calculateRisk,
    requestModeUpgrade,
    setMode,
    getDashboard,
    dashboards: DASHBOARDS,
    features: FEATURES
  };

  return (
    <ModeContext.Provider value={value}>
      {children}
    </ModeContext.Provider>
  );
}