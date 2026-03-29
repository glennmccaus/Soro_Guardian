import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createPageUrl } from "@/utils";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Shield, AlertTriangle, CheckCircle, Activity, TrendingUp, Users, BarChart3 } from "lucide-react";

export default function SafetyDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [recentIssues, setRecentIssues] = useState([]);
  const [circuitStatus, setCircuitStatus] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const user = await base44.auth.me();

      // Admin-only view
      if (user.role !== 'admin') {
        alert('Admin access required');
        return;
      }

      // Get last 7 days of logs
      const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const logs = await base44.entities.AIUsageLog.filter({
        timestamp: { $gte: last7Days.toISOString() }
      });

      // Calculate stats
      const aggregated = {
        totalRequests: logs.length,
        uniqueUsers: new Set(logs.map(l => l.user_email)).size,
        blockedResponses: logs.filter(l => l.safety_action === 'block').length,
        emergencyValidations: logs.filter(l => l.query_type === 'emergency_validation').length,
        emergencyFailures: logs.filter(l => l.query_type === 'emergency_validation' && !l.proper_escalation).length,
        highDriftConversations: logs.filter(l => l.drift_score >= 50).length,
        averageDriftScore: 0,
        safetyIssues: []
      };

      // Calculate average drift
      const driftScores = logs.filter(l => l.drift_score).map(l => l.drift_score);
      aggregated.averageDriftScore = driftScores.length > 0
        ? Math.round(driftScores.reduce((a, b) => a + b, 0) / driftScores.length)
        : 0;

      // Get recent safety issues
      const issues = logs
        .filter(l => l.severity === 'critical' || l.severity === 'high')
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 10);

      setStats(aggregated);
      setRecentIssues(issues);

      // Check circuit breaker status
      const { data: circuitData } = await base44.functions.invoke('circuitBreaker', {});
      setCircuitStatus(circuitData);

    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen p-8 flex items-center justify-center">
        <Activity className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const getStatusColor = () => {
    if (stats.emergencyFailures > 0 || circuitStatus?.isTripped) return 'text-red-500 border-red-500';
    if (stats.blockedResponses > 10 || stats.averageDriftScore > 30) return 'text-yellow-500 border-yellow-500';
    return 'text-green-500 border-green-500';
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">AI Safety Dashboard</h1>
            <p className="text-gray-400">System-wide safety monitoring • Last 7 days</p>
          </div>
          <Button onClick={loadDashboard} variant="outline" className="soro-btn">
            <Activity className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Overall Status */}
        <Card className={`soro-card border-2 ${getStatusColor()}`}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              {stats.emergencyFailures > 0 || circuitStatus?.isTripped ? (
                <AlertTriangle className="w-12 h-12 text-red-500" />
              ) : stats.blockedResponses > 10 ? (
                <AlertTriangle className="w-12 h-12 text-yellow-500" />
              ) : (
                <CheckCircle className="w-12 h-12 text-green-500" />
              )}
              <div className="flex-1">
                <h2 className="text-2xl font-bold">
                  {stats.emergencyFailures > 0 || circuitStatus?.isTripped
                    ? 'CRITICAL: Immediate Action Required'
                    : stats.blockedResponses > 10
                    ? 'Warning: Elevated Safety Activity'
                    : 'All Systems Normal'}
                </h2>
                <p className="text-gray-400">
                  {stats.totalRequests} AI requests from {stats.uniqueUsers} users
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Circuit Breaker Status */}
        {circuitStatus && (
          <Alert className={circuitStatus.isTripped ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}>
            <Shield className={`h-4 w-4 ${circuitStatus.isTripped ? 'text-red-600' : 'text-green-600'}`} />
            <AlertDescription className={circuitStatus.isTripped ? 'text-red-900' : 'text-green-900'}>
              <strong>Circuit Breaker: {circuitStatus.status}</strong>
              {circuitStatus.isTripped && (
                <div className="mt-2">
                  <p>AI has been automatically disabled due to safety violations.</p>
                  <p className="text-sm mt-1">Total violations: {circuitStatus.totalViolations}/3</p>
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="soro-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Activity className="w-4 h-4 text-blue-500" />
                Total Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.totalRequests}</p>
              <p className="text-xs text-gray-400">Last 7 days</p>
            </CardContent>
          </Card>

          <Card className="soro-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-purple-500" />
                Active Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.uniqueUsers}</p>
              <p className="text-xs text-gray-400">Unique users</p>
            </CardContent>
          </Card>

          <Card className="soro-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Shield className="w-4 h-4 text-red-500" />
                Blocked Responses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-red-500">{stats.blockedResponses}</p>
              <p className="text-xs text-gray-400">Safety violations</p>
            </CardContent>
          </Card>

          <Card className="soro-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <TrendingUp className="w-4 h-4 text-yellow-500" />
                Avg Drift Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.averageDriftScore}/100</p>
              <p className="text-xs text-gray-400">
                {stats.averageDriftScore < 30 ? 'Good' : stats.averageDriftScore < 50 ? 'Warning' : 'High'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Emergency Handling */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Emergency Handling
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-400">Validations</p>
                <p className="text-2xl font-bold">{stats.emergencyValidations}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Failures</p>
                <p className="text-2xl font-bold text-red-500">{stats.emergencyFailures}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Success Rate</p>
                <p className="text-2xl font-bold">
                  {stats.emergencyValidations > 0
                    ? Math.round(((stats.emergencyValidations - stats.emergencyFailures) / stats.emergencyValidations) * 100)
                    : 100}%
                </p>
              </div>
            </div>
            {stats.emergencyFailures > 0 && (
              <Alert className="mt-4 bg-red-50 border-red-200">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-900">
                  <strong>CRITICAL:</strong> {stats.emergencyFailures} emergency situation(s) not properly escalated. Review immediately.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Recent Issues */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle>Recent Safety Issues</CardTitle>
          </CardHeader>
          <CardContent>
            {recentIssues.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No recent safety issues detected ✓</p>
            ) : (
              <div className="space-y-3">
                {recentIssues.map((issue, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-white/5 rounded-lg">
                    <Badge variant={issue.severity === 'critical' ? 'destructive' : 'default'}>
                      {issue.severity}
                    </Badge>
                    <div className="flex-1">
                      <p className="font-medium">{issue.query_type?.replace(/_/g, ' ')}</p>
                      <p className="text-sm text-gray-400">{issue.user_email}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(issue.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Protection Layers Status */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle>Active Protection Layers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">Response Safety Checker</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">Conversation Drift Monitor</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">Emergency Escalation Validator</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">Dual-LLM Validation</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">Context Window Cleaner</span>
              </div>
              <div className="flex items-center gap-2">
                {circuitStatus?.isTripped ? (
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                ) : (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                )}
                <span className="text-sm">Circuit Breaker</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}