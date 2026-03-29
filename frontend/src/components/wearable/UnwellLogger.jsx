import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  ThermometerSun,
  HeartPulse,
  CheckCircle,
  AlertCircle,
  Clock
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { format } from 'date-fns';

/**
 * UNWELL LOGGER
 * 
 * Allows users to quickly log when they're feeling unwell.
 * Can be triggered from wearable devices or phone.
 * Logs symptoms, triggers alerts to carers, and creates health timeline.
 */
export default function UnwellLogger() {
  const [isLogging, setIsLogging] = useState(false);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [notes, setNotes] = useState('');
  const [recentLogs, setRecentLogs] = useState([]);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    loadRecentLogs();
  }, []);

  const loadRecentLogs = async () => {
    try {
      const events = await base44.entities.BlackBoxEvent.filter({
        event_type: 'feeling_unwell'
      }, '-timestamp', 5);
      setRecentLogs(events);
    } catch (error) {
      console.error('Error loading recent logs:', error);
    }
  };

  const commonSymptoms = [
    { id: 'chest_pain', label: '💔 Chest Pain', severity: 'critical' },
    { id: 'dizziness', label: '😵 Dizzy', severity: 'high' },
    { id: 'shortness_breath', label: '🫁 Short of Breath', severity: 'high' },
    { id: 'palpitations', label: '💓 Palpitations', severity: 'high' },
    { id: 'nausea', label: '🤢 Nauseous', severity: 'medium' },
    { id: 'fatigue', label: '😴 Very Tired', severity: 'medium' },
    { id: 'headache', label: '🤕 Headache', severity: 'medium' },
    { id: 'fever', label: '🤒 Fever', severity: 'medium' },
    { id: 'weakness', label: '💪 Weakness', severity: 'medium' },
    { id: 'confusion', label: '😕 Confused', severity: 'high' }
  ];

  const toggleSymptom = (symptomId) => {
    if (selectedSymptoms.includes(symptomId)) {
      setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptomId));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptomId]);
    }
  };

  const getSeverityLevel = () => {
    const criticalSymptoms = selectedSymptoms.filter(id => {
      const symptom = commonSymptoms.find(s => s.id === id);
      return symptom?.severity === 'critical';
    });
    
    const highSymptoms = selectedSymptoms.filter(id => {
      const symptom = commonSymptoms.find(s => s.id === id);
      return symptom?.severity === 'high';
    });

    if (criticalSymptoms.length > 0) return 'critical';
    if (highSymptoms.length > 0) return 'high';
    if (selectedSymptoms.length >= 3) return 'high';
    return 'medium';
  };

  const handleLogUnwell = async () => {
    if (selectedSymptoms.length === 0) {
      alert('Please select at least one symptom');
      return;
    }

    setIsLogging(true);

    try {
      const user = await base44.auth.me();
      const severity = getSeverityLevel();
      
      // Get location
      let locationData = null;
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { 
            enableHighAccuracy: true,
            timeout: 5000 
          });
        });
        locationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
      } catch (e) {
        console.log('Location not available:', e);
      }

      // Get current vitals if available
      const cachedVitals = localStorage.getItem('soro_last_vitals');
      let vitalsData = null;
      if (cachedVitals) {
        try {
          vitalsData = JSON.parse(cachedVitals);
        } catch (e) {
          console.error('Error parsing vitals:', e);
        }
      }

      // Log the event
      const symptomLabels = selectedSymptoms.map(id => 
        commonSymptoms.find(s => s.id === id)?.label || id
      );

      await base44.entities.BlackBoxEvent.create({
        event_type: 'feeling_unwell',
        severity_level: severity,
        location: locationData ? `${locationData.latitude},${locationData.longitude}` : null,
        timestamp: new Date().toISOString(),
        notes: `Symptoms: ${symptomLabels.join(', ')}${notes ? '. Notes: ' + notes : ''}`
      });

      // If critical or high severity, notify contacts
      if (severity === 'critical' || severity === 'high') {
        const contacts = await base44.entities.EmergencyContact.filter({
          notify_for_black_box: true
        });

        for (const contact of contacts) {
          try {
            await base44.integrations.Core.SendEmail({
              to: contact.email,
              subject: '⚠️ HEALTH ALERT - Soro Medical',
              body: `
⚠️ HEALTH STATUS ALERT

${user.full_name || 'Patient'} has logged feeling unwell.

Severity: ${severity.toUpperCase()}

Symptoms:
${symptomLabels.map(s => `  • ${s}`).join('\n')}

${notes ? `Additional Notes:\n${notes}\n\n` : ''}
${locationData ? `Location: https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}\n\n` : ''}
${vitalsData ? `Current Heart Rate: ${vitalsData.heart_rate} BPM\n\n` : ''}
Time: ${new Date().toLocaleString()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
You may want to check on them or call to see if they need assistance.
              `
            });
          } catch (error) {
            console.error(`Failed to notify ${contact.name}:`, error);
          }
        }
      }

      setSuccess(true);
      setSelectedSymptoms([]);
      setNotes('');
      loadRecentLogs();

      setTimeout(() => setSuccess(false), 3000);

    } catch (error) {
      console.error('Error logging unwell status:', error);
      alert('Failed to log status. Please try again.');
    }

    setIsLogging(false);
  };

  const getSymptomBgColor = (severity) => {
    if (severity === 'critical') return 'bg-red-100 border-red-300 hover:bg-red-200';
    if (severity === 'high') return 'bg-orange-100 border-orange-300 hover:bg-orange-200';
    return 'bg-yellow-100 border-yellow-300 hover:bg-yellow-200';
  };

  return (
    <Card className="soro-card shadow-lg border-purple-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <HeartPulse className="w-5 h-5 text-purple-400" />
          I'm Not Feeling Well
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className="border-purple-300 bg-purple-50">
          <AlertCircle className="h-4 w-4 text-purple-600" />
          <AlertDescription className="text-purple-900">
            <strong>Quick Health Check</strong> - Log how you're feeling. Critical symptoms will alert your emergency contacts automatically.
          </AlertDescription>
        </Alert>

        {/* Symptom Selection */}
        <div>
          <p className="font-semibold text-white mb-3">What are you experiencing?</p>
          <div className="grid grid-cols-2 gap-2">
            {commonSymptoms.map(symptom => {
              const isSelected = selectedSymptoms.includes(symptom.id);
              return (
                <button
                  key={symptom.id}
                  onClick={() => toggleSymptom(symptom.id)}
                  className={`p-3 rounded-lg border-2 transition-all text-left ${
                    isSelected 
                      ? getSymptomBgColor(symptom.severity) + ' ring-2 ring-offset-2' 
                      : 'bg-white border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <span className="text-sm font-medium text-gray-900">{symptom.label}</span>
                  {isSelected && (
                    <CheckCircle className="w-4 h-4 text-green-600 float-right" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Additional Notes */}
        <div>
          <p className="font-semibold text-white mb-2">Additional Notes (Optional)</p>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any other details about how you're feeling..."
            className="bg-white text-gray-900 border-gray-300"
            rows={3}
          />
        </div>

        {/* Log Button */}
        <Button
          onClick={handleLogUnwell}
          disabled={isLogging || selectedSymptoms.length === 0}
          className="w-full soro-btn"
        >
          {isLogging ? (
            <>
              <Clock className="w-4 h-4 mr-2 animate-spin" />
              Logging...
            </>
          ) : (
            <>
              <HeartPulse className="w-4 h-4 mr-2" />
              Log Health Status
            </>
          )}
        </Button>

        {success && (
          <Alert className="border-green-300 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-900 font-semibold">
              Status logged successfully! {getSeverityLevel() === 'critical' || getSeverityLevel() === 'high' ? 'Your emergency contacts have been notified.' : ''}
            </AlertDescription>
          </Alert>
        )}

        {/* Recent Logs */}
        {recentLogs.length > 0 && (
          <div className="pt-4 border-t border-gray-600">
            <p className="font-semibold text-white mb-2">Recent Health Logs</p>
            <div className="space-y-2">
              {recentLogs.map((log, idx) => (
                <div key={log.id} className="p-3 bg-white rounded-lg border border-gray-200">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm text-gray-900 font-medium">{log.notes}</p>
                      <p className="text-xs text-gray-600 mt-1">
                        {format(new Date(log.timestamp), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                    <Badge variant={
                      log.severity_level === 'critical' ? 'destructive' :
                      log.severity_level === 'high' ? 'warning' :
                      'secondary'
                    }>
                      {log.severity_level}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-xs text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
          <p className="font-semibold mb-2 text-gray-900">When to use this:</p>
          <ul className="space-y-1">
            <li>• Feeling symptoms that concern you</li>
            <li>• Want to alert family members you're not feeling well</li>
            <li>• Creating a health timeline for your doctor</li>
            <li>• Critical symptoms (chest pain, confusion) will auto-alert contacts</li>
            <li>• All logs are saved to your health record</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}