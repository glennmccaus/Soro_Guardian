import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useMode } from '@/components/modes/ModeContext';
import {
  Activity,
  Shield,
  Microscope,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Info,
  ArrowRight,
  Lock
} from 'lucide-react';

export default function ModeSettings() {
  const { 
    operatingMode, 
    currentRisk, 
    riskHistory,
    calculateRisk,
    requestModeUpgrade,
    setMode,
    getDashboard
  } = useMode();

  const [profile, setProfile] = useState(null);
  const [vitals, setVitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeResult, setUpgradeResult] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [profileData, vitalsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.VitalSign.list('-recorded_at', 20)
      ]);

      setProfile(profileData[0]);
      setVitals(vitalsData);

      // Calculate risk
      if (profileData[0]) {
        calculateRisk(profileData[0], vitalsData);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
    setLoading(false);
  };

  const handleUpgradeRequest = async (targetMode) => {
    setUpgrading(true);
    setUpgradeResult(null);

    try {
      const result = await requestModeUpgrade(targetMode, {
        irbApproval: false, // Would need actual approval for FDA
        informedConsent: false
      });

      setUpgradeResult(result);
    } catch (error) {
      console.error('Error upgrading mode:', error);
      setUpgradeResult({ success: false, reason: 'error', error: error.message });
    }

    setUpgrading(false);
  };

  const handleForceMode = (mode) => {
    if (confirm(`⚠️ ADMIN OVERRIDE\n\nForce change to ${mode} mode? This bypasses all safety checks.`)) {
      setMode(mode);
      setUpgradeResult({ success: true, mode, forced: true });
    }
  };

  const getModeIcon = (mode) => {
    switch (mode) {
      case 'wellness': return <Activity className="w-6 h-6" />;
      case 'clinical': return <Shield className="w-6 h-6" />;
      case 'fda_study': return <Microscope className="w-6 h-6" />;
      default: return <Activity className="w-6 h-6" />;
    }
  };

  const getModeColor = (mode) => {
    switch (mode) {
      case 'wellness': return 'text-green-500 bg-green-500/10 border-green-500/30';
      case 'clinical': return 'text-orange-500 bg-orange-500/10 border-orange-500/30';
      case 'fda_study': return 'text-purple-500 bg-purple-500/10 border-purple-500/30';
      default: return 'text-gray-500 bg-gray-500/10 border-gray-500/30';
    }
  };

  const getRiskColor = (score) => {
    if (score >= 0.8) return 'text-red-500 bg-red-500/10 border-red-500/30';
    if (score >= 0.6) return 'text-orange-500 bg-orange-500/10 border-orange-500/30';
    if (score >= 0.4) return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30';
    return 'text-green-500 bg-green-500/10 border-green-500/30';
  };

  // UI-only mapping — raw score never shown to user
  const getMonitoringLevel = (score) => {
    const pct = score * 100;
    if (pct < 25) return { label: 'Low', color: 'text-green-400' };
    if (pct < 50) return { label: 'Moderate', color: 'text-yellow-400' };
    if (pct < 75) return { label: 'Elevated', color: 'text-orange-400' };
    return { label: 'High', color: 'text-red-400' };
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <Activity className="w-12 h-12 mx-auto mb-4 text-blue-500 animate-spin" />
          <p className="text-gray-400">Loading mode settings...</p>
        </div>
      </div>
    );
  }

  const dashboard = getDashboard();

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold soro-gold-text mb-2">Operating Mode Settings</h1>
          <p className="text-gray-400">Manage your SORO wellness monitoring program</p>
        </div>

        {/* Current Mode */}
        <Card className={`soro-card border-2 ${getModeColor(operatingMode)}`}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getModeIcon(operatingMode)}
                <div>
                  <CardTitle className="soro-gold-text">{dashboard.title}</CardTitle>
                  <CardDescription className="text-gray-400">{dashboard.subtitle}</CardDescription>
                </div>
              </div>
              <Badge className={getModeColor(operatingMode)}>
                {operatingMode === 'fda_study' ? 'PROGRAM MODE' : operatingMode.toUpperCase().replace('_', ' ')}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-300 mb-4">
              Active dashboard cards: {dashboard.cards.join(', ')}
            </p>
          </CardContent>
        </Card>

        {/* Risk Assessment */}
        {currentRisk && (
          <Card className={`soro-card border-2 ${getRiskColor(currentRisk.score)}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <TrendingUp className="w-5 h-5" />
                Health Monitoring Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Health Monitoring Level</span>
                <Badge className={getRiskColor(currentRisk.score)}>
                  {getMonitoringLevel(currentRisk.score).label}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-300">Recommended Action</span>
                <Badge variant="outline" className="text-white border-gray-500">
                  {currentRisk.action.replace('_', ' ')}
                </Badge>
              </div>

              {currentRisk.recommendation && (
                <Alert className={`border-2 ${getRiskColor(currentRisk.score)}`}>
                  <AlertDescription>
                    <p className="font-semibold mb-1">{currentRisk.recommendation.title}</p>
                    <p className="text-sm">{currentRisk.recommendation.message}</p>
                  </AlertDescription>
                </Alert>
              )}

              {/* Monitoring Profile Summary */}
              <div className="bg-gray-800/50 p-4 rounded-lg">
                <p className="text-sm text-gray-300">
                  {currentRisk.factors?.conditions?.hasCardiac
                    ? 'Your monitoring profile is optimized to reflect your health history.'
                    : 'Monitoring is tailored to your current activity and recovery trends.'}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Upgrade Results */}
        {upgradeResult && (
          <Alert className={upgradeResult.success ? 'border-green-500 bg-green-500/10' : 'border-red-500 bg-red-500/10'}>
            {upgradeResult.success ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-500" />
                <AlertDescription>
                  <p className="font-semibold text-green-500">Mode Upgrade Successful!</p>
                  <p className="text-sm mt-1">
                    Now operating in <strong>{upgradeResult.mode}</strong> mode.
                    {upgradeResult.forced && ' (Admin override applied)'}
                  </p>
                </AlertDescription>
              </>
            ) : (
              <>
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <AlertDescription>
                  <p className="font-semibold text-red-500">Upgrade Denied</p>
                  <p className="text-sm mt-1">
                    {upgradeResult.reason === 'risk_not_high_enough' && 
                      `Health monitoring level not yet Elevated. Continue using Wellness mode — monitoring is active.`}
                    {upgradeResult.reason === 'missing_regulatory_approval' && 
                      'This program requires consent-based participation'}
                    {upgradeResult.reason === 'invalid_transition' && 
                      'Invalid mode transition requested'}
                    {upgradeResult.reason === 'already_in_mode' && 
                      'Already in requested mode'}
                  </p>
                </AlertDescription>
              </>
            )}
          </Alert>
        )}

        {/* Mode Upgrade Options */}
        <div className="grid md:grid-cols-3 gap-4">
          {/* Wellness Mode */}
          <Card className={`soro-card ${operatingMode === 'wellness' ? 'border-2 border-green-500' : ''}`}>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-5 h-5 text-green-500" />
                <CardTitle className="text-white">Wellness</CardTitle>
              </div>
              <CardDescription>Heart health & fitness tracking</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="text-sm text-gray-400 space-y-1">
                <li>✓ Recovery scores</li>
                <li>✓ Sleep quality</li>
                <li>✓ Stress tracking</li>
                <li>✓ Silent arrhythmia detection</li>
              </ul>
              {operatingMode !== 'wellness' && (
                <Button 
                  onClick={() => handleForceMode('wellness')}
                  variant="outline"
                  className="w-full"
                >
                  Switch to Wellness
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Advanced Monitoring Mode */}
          <Card className={`soro-card ${operatingMode === 'clinical' ? 'border-2 border-orange-500' : ''}`}>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-5 h-5 text-orange-500" />
                <CardTitle className="text-white">Advanced Monitoring</CardTitle>
              </div>
              <CardDescription>Enhanced continuous wellness monitoring</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="text-sm text-gray-400 space-y-1">
                <li>✓ Live signal monitoring</li>
                <li>✓ Advanced rhythm pattern monitoring</li>
                <li>✓ High-resolution cardiac signal analysis</li>
                <li>✓ Wellness provider dashboard</li>
              </ul>
              {operatingMode === 'wellness' && currentRisk && currentRisk.score >= 0.6 ? (
                <Button 
                  onClick={() => handleUpgradeRequest('clinical')}
                  disabled={upgrading}
                  className="w-full soro-btn-gold"
                >
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Enable Advanced Monitoring
                </Button>
              ) : operatingMode === 'wellness' ? (
                <div className="text-xs text-gray-500 p-2 bg-gray-800/50 rounded">
                  <Lock className="w-3 h-3 inline mr-1" />
                  Unlocks when monitoring level reaches Elevated
                </div>
              ) : operatingMode !== 'clinical' && (
                <Button 
                  onClick={() => handleForceMode('clinical')}
                  variant="outline"
                  className="w-full"
                >
                  Switch to Advanced Monitoring
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Research Mode */}
          <Card className={`soro-card ${operatingMode === 'fda_study' ? 'border-2 border-purple-500' : ''}`}>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Microscope className="w-5 h-5 text-purple-500" />
                <CardTitle className="text-white">Research Mode</CardTitle>
              </div>
              <CardDescription>Consent-based expanded monitoring program</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="text-sm text-gray-400 space-y-1">
                <li>✓ Extended data logging</li>
                <li>✓ Adaptive monitoring engine</li>
                <li>✓ High-fidelity signal capture</li>
                <li>✓ Full audit trail</li>
              </ul>
              {operatingMode === 'clinical' ? (
                <div className="text-xs text-gray-500 p-2 bg-gray-800/50 rounded">
                  <Lock className="w-3 h-3 inline mr-1" />
                  Available through consent-based participation
                </div>
              ) : operatingMode !== 'fda_study' && (
                <Button 
                  onClick={() => handleForceMode('fda_study')}
                  variant="outline"
                  className="w-full"
                >
                  Switch to Research Mode
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Risk History */}
        {riskHistory.length > 0 && (
          <Card className="soro-card">
            <CardHeader>
              <CardTitle className="text-white">Monitoring Level History (Last 30 Assessments)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48 flex items-end gap-1">
                {riskHistory.map((entry, i) => (
                  <div 
                    key={i} 
                    className="flex-1 bg-blue-500/30 rounded-t"
                    style={{ height: `${entry.score * 100}%` }}
                    title={`${new Date(entry.timestamp).toLocaleString()}: ${getMonitoringLevel(entry.score).label}`}
                  />
                ))}
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-2">
                <span>Oldest</span>
                <span>Most Recent</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Info */}
        <Alert className="border-blue-500/30 bg-blue-500/10">
          <Info className="w-5 h-5 text-blue-400" />
          <AlertDescription>
            <p className="font-semibold text-blue-400 mb-2">About Your Monitoring Program</p>
            <p className="text-sm text-gray-300">
              SORO adjusts monitoring intensity based on changes in your recovery patterns, heart data, and health profile.
              Monitoring adapts automatically as your health profile changes.
              Expanded monitoring programs may be available through consent-based participation.
            </p>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}