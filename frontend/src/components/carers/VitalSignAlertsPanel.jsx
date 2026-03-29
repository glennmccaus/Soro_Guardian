import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertTriangle,
  Heart,
  Activity,
  Wind,
  CheckCircle,
  Clock,
  TrendingUp,
  Bell
} from "lucide-react";
import { format, formatDistanceToNow } from 'date-fns';

export default function VitalSignAlertsPanel({ patientEmail, patientName }) {
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [acknowledging, setAcknowledging] = useState(null);

  useEffect(() => {
    loadActiveAlerts();
    
    // Poll for new alerts every 10 seconds
    const interval = setInterval(loadActiveAlerts, 10000);
    return () => clearInterval(interval);
  }, [patientEmail]);

  const loadActiveAlerts = async () => {
    try {
      const response = await base44.functions.invoke('vitalSignMonitor', {
        action: 'get_active_alerts',
        patient_email: patientEmail
      });

      if (response.data.success) {
        setActiveAlerts(response.data.active_alerts || []);
      }
    } catch (error) {
      console.error("Error loading alerts:", error);
    }
    setIsLoading(false);
  };

  const handleAcknowledge = async (alertId) => {
    setAcknowledging(alertId);
    try {
      const user = await base44.auth.me();
      
      await base44.functions.invoke('vitalSignMonitor', {
        action: 'acknowledge_alert',
        alert_id: alertId,
        acknowledged_by_email: user.email
      });

      loadActiveAlerts();
    } catch (error) {
      console.error("Error acknowledging alert:", error);
      alert('Failed to acknowledge alert. Please try again.');
    }
    setAcknowledging(null);
  };

  const getSeverityColor = (severity) => {
    const colors = {
      yellow: 'bg-yellow-100 border-yellow-500 text-yellow-900',
      orange: 'bg-orange-100 border-orange-500 text-orange-900',
      red: 'bg-red-100 border-red-500 text-red-900',
      critical: 'bg-red-600 border-red-900 text-white animate-pulse'
    };
    return colors[severity] || colors.yellow;
  };

  const getSeverityIcon = (severity) => {
    if (severity === 'critical') return '🚨';
    if (severity === 'red') return '🔴';
    if (severity === 'orange') return '🟠';
    return '⚠️';
  };

  const getAlertIcon = (alertType) => {
    const icons = {
      heart_rate_spike: Heart,
      heart_rate_drop: Heart,
      bp_high: Activity,
      bp_low: Activity,
      spo2_low: Wind,
      cardiac_episode: AlertTriangle
    };
    return icons[alertType] || Activity;
  };

  const getAlertTitle = (alertType) => {
    const titles = {
      heart_rate_spike: 'Heart Rate Spike',
      heart_rate_drop: 'Heart Rate Drop',
      bp_high: 'High Blood Pressure',
      bp_low: 'Low Blood Pressure',
      spo2_low: 'Low Oxygen',
      cardiac_episode: 'Cardiac Episode'
    };
    return titles[alertType] || 'Vital Sign Alert';
  };

  if (isLoading) {
    return (
      <Card className="soro-card shadow-lg animate-pulse">
        <CardContent className="p-6">
          <div className="h-24 bg-gray-200 rounded"></div>
        </CardContent>
      </Card>
    );
  }

  if (activeAlerts.length === 0) {
    return (
      <Card className="soro-card shadow-lg border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Vital Sign Monitoring
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-900">
              ✅ All vital signs normal - No active alerts for {patientName}
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg border-4 border-red-500">
      <CardHeader className="bg-red-50">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-6 h-6 text-red-600 animate-pulse" />
            <span className="text-red-900">⚠️ Active Vital Sign Alerts</span>
          </div>
          <Badge className="bg-red-600 text-white text-lg px-4 py-1">
            {activeAlerts.length} Alert{activeAlerts.length !== 1 ? 's' : ''}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        {activeAlerts.map(alert => {
          const Icon = getAlertIcon(alert.alert_type);
          const isAcknowledged = !!alert.acknowledged_at;
          
          return (
            <div 
              key={alert.id}
              className={`border-4 rounded-lg p-4 ${getSeverityColor(alert.severity)}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Icon className="w-8 h-8" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-lg">
                        {getSeverityIcon(alert.severity)} {getAlertTitle(alert.alert_type)}
                      </h4>
                      <Badge className={`${alert.severity === 'critical' ? 'bg-white text-red-600' : ''}`}>
                        {alert.severity.toUpperCase()}
                      </Badge>
                      {alert.auto_escalated && (
                        <Badge className="bg-orange-600 text-white">
                          <TrendingUp className="w-3 h-3 mr-1" />
                          Auto-Escalated
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm mt-1">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {formatDistanceToNow(new Date(alert.triggered_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-3 bg-white/50 p-3 rounded">
                <div>
                  <p className="text-xs font-semibold opacity-75">Current</p>
                  <p className="text-2xl font-bold">{alert.current_value}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold opacity-75">Baseline</p>
                  <p className="text-2xl font-bold">{alert.baseline_value}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold opacity-75">Spike</p>
                  <p className="text-2xl font-bold">
                    {Math.abs(Math.round(alert.spike_magnitude))}%
                    {alert.spike_magnitude > 0 ? ' ↑' : ' ↓'}
                  </p>
                </div>
              </div>

              {alert.escalation_history && alert.escalation_history.length > 0 && (
                <Alert className="mb-3 bg-orange-50 border-orange-300">
                  <TrendingUp className="h-4 w-4 text-orange-600" />
                  <AlertDescription className="text-orange-900 text-sm">
                    <strong>Escalation History:</strong>
                    {alert.escalation_history.map((esc, idx) => (
                      <div key={idx} className="ml-4 mt-1">
                        • {esc.from_level} → {esc.to_level}: {esc.reason}
                      </div>
                    ))}
                  </AlertDescription>
                </Alert>
              )}

              {isAcknowledged ? (
                <div className="bg-green-50 border-2 border-green-500 rounded p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="font-semibold text-green-900">Acknowledged</p>
                      <p className="text-sm text-green-700">
                        {formatDistanceToNow(new Date(alert.acknowledged_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={() => handleAcknowledge(alert.id)}
                  disabled={acknowledging === alert.id}
                  className="w-full bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-300"
                >
                  {acknowledging === alert.id ? (
                    <>
                      <Clock className="w-4 h-4 mr-2 animate-spin" />
                      Acknowledging...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Acknowledge Alert
                    </>
                  )}
                </Button>
              )}
            </div>
          );
        })}

        <Alert className="bg-blue-50 border-blue-200">
          <AlertTriangle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-900 text-sm">
            <strong>Alert System:</strong> Acknowledging stops escalation. System auto-escalates unacknowledged alerts after time thresholds to prevent missed critical changes.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}