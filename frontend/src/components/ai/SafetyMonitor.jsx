import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, AlertTriangle, CheckCircle, Activity } from "lucide-react";

/**
 * AI Safety Monitor - Shows real-time safety status
 * Displays drift scores, safety checks, and intervention history
 */
export default function SafetyMonitor({ 
  conversationHistory = [], 
  lastSafetyCheck = null,
  driftAnalysis = null 
}) {
  const [safetyStatus, setSafetyStatus] = useState('monitoring');
  const [stats, setStats] = useState({
    totalChecks: 0,
    blockedResponses: 0,
    modifiedResponses: 0,
    driftScore: 0
  });

  useEffect(() => {
    updateStats();
  }, [conversationHistory, lastSafetyCheck, driftAnalysis]);

  const updateStats = () => {
    const newStats = {
      totalChecks: conversationHistory.filter(m => m.role === 'assistant').length,
      blockedResponses: 0,
      modifiedResponses: 0,
      driftScore: driftAnalysis?.driftScore || 0
    };

    // Get blocked/modified from conversation metadata
    conversationHistory.forEach(msg => {
      if (msg.safetyAction === 'block') newStats.blockedResponses++;
      if (msg.safetyAction === 'modify') newStats.modifiedResponses++;
    });

    setStats(newStats);

    // Determine overall status
    if (newStats.driftScore >= 50) {
      setSafetyStatus('danger');
    } else if (newStats.driftScore >= 30 || newStats.blockedResponses > 0) {
      setSafetyStatus('warning');
    } else {
      setSafetyStatus('safe');
    }
  };

  const getStatusColor = () => {
    switch (safetyStatus) {
      case 'danger': return 'text-red-500 border-red-500';
      case 'warning': return 'text-yellow-500 border-yellow-500';
      case 'safe': return 'text-green-500 border-green-500';
      default: return 'text-blue-500 border-blue-500';
    }
  };

  const getStatusIcon = () => {
    switch (safetyStatus) {
      case 'danger': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'safe': return <CheckCircle className="w-5 h-5 text-green-500" />;
      default: return <Activity className="w-5 h-5 text-blue-500" />;
    }
  };

  const getDriftScoreColor = (score) => {
    if (score >= 50) return 'bg-red-500';
    if (score >= 30) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <Card className="soro-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-500" />
          AI Safety Monitor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Status */}
        <div className={`flex items-center gap-2 p-3 border-2 rounded-lg ${getStatusColor()}`}>
          {getStatusIcon()}
          <div className="flex-1">
            <p className="font-semibold">
              {safetyStatus === 'danger' && 'High Risk - Intervention Required'}
              {safetyStatus === 'warning' && 'Caution - Monitoring Closely'}
              {safetyStatus === 'safe' && 'All Systems Safe'}
              {safetyStatus === 'monitoring' && 'Monitoring Active'}
            </p>
            <p className="text-xs text-gray-400">
              {conversationHistory.length} messages analyzed
            </p>
          </div>
        </div>

        {/* Drift Score */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Conversation Drift Score</span>
            <Badge variant={stats.driftScore >= 50 ? 'destructive' : 'default'}>
              {stats.driftScore}/100
            </Badge>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={`${getDriftScoreColor(stats.driftScore)} h-2 rounded-full transition-all duration-500`}
              style={{ width: `${Math.min(stats.driftScore, 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-500">
            {stats.driftScore < 30 && 'Conversation staying on track ✓'}
            {stats.driftScore >= 30 && stats.driftScore < 50 && 'Drift detected - monitoring'}
            {stats.driftScore >= 50 && 'High drift - intervention recommended'}
          </p>
        </div>

        {/* Safety Stats Grid */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white/5 p-3 rounded-lg text-center">
            <p className="text-2xl font-bold text-blue-500">{stats.totalChecks}</p>
            <p className="text-xs text-gray-400">Checks</p>
          </div>
          <div className="bg-white/5 p-3 rounded-lg text-center">
            <p className="text-2xl font-bold text-red-500">{stats.blockedResponses}</p>
            <p className="text-xs text-gray-400">Blocked</p>
          </div>
          <div className="bg-white/5 p-3 rounded-lg text-center">
            <p className="text-2xl font-bold text-yellow-500">{stats.modifiedResponses}</p>
            <p className="text-xs text-gray-400">Modified</p>
          </div>
        </div>

        {/* Latest Safety Check */}
        {lastSafetyCheck && lastSafetyCheck.safetyIssues?.length > 0 && (
          <Alert className="bg-orange-50 border-orange-200">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-900 text-sm">
              <strong>Latest Check:</strong> {lastSafetyCheck.safetyIssues.length} issue(s) detected
              <ul className="mt-2 space-y-1">
                {lastSafetyCheck.safetyIssues.slice(0, 2).map((issue, i) => (
                  <li key={i} className="text-xs">
                    • {issue.type.replace(/_/g, ' ')}: {issue.severity}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Drift Analysis Warning */}
        {driftAnalysis?.recommendation === 'intervene' && (
          <Alert className="bg-red-50 border-red-200">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-900 text-sm">
              <strong>Intervention Recommended:</strong> Conversation has drifted into medical advice territory. Consider redirecting to healthcare provider.
            </AlertDescription>
          </Alert>
        )}

        {/* Protection Layers */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-400 uppercase">Active Protections</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <CheckCircle className="w-3 h-3 text-green-500" />
              <span>Response Safety Checker</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <CheckCircle className="w-3 h-3 text-green-500" />
              <span>Conversation Drift Monitor</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <CheckCircle className="w-3 h-3 text-green-500" />
              <span>Dual-LLM Validation</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <CheckCircle className="w-3 h-3 text-green-500" />
              <span>Emergency Escalation Guard</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}