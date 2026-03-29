import React, { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Activity, 
  AlertTriangle, 
  Phone, 
  MapPin, 
  Shield,
  CheckCircle,
  XCircle
} from "lucide-react";

export default function FallDetection() {
  const [isActive, setIsActive] = useState(false);
  const [lastFallTime, setLastFallTime] = useState(null);
  const [sensitivity, setSensitivity] = useState('medium');
  const [profile, setProfile] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [testMode, setTestMode] = useState(false);
  
  const accelerometerRef = useRef(null);
  const lastAccelerationRef = useRef({ x: 0, y: 0, z: 0 });
  const fallDetectedRef = useRef(false);
  const countdownRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [profileData, contactsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.EmergencyContact.list()
      ]);
      setProfile(profileData[0]);
      setContacts(contactsData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  useEffect(() => {
    if (isActive) {
      startFallDetection();
    } else {
      stopFallDetection();
    }

    return () => stopFallDetection();
  }, [isActive, sensitivity]);

  const startFallDetection = () => {
    if (!window.DeviceMotionEvent) {
      alert('Fall detection not supported on this device');
      setIsActive(false);
      return;
    }

    // Request permission for iOS 13+
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission()
        .then(permissionState => {
          if (permissionState === 'granted') {
            initializeDetection();
          } else {
            alert('Motion permission denied. Please enable in Settings.');
            setIsActive(false);
          }
        });
    } else {
      initializeDetection();
    }
  };

  const initializeDetection = () => {
    const handleMotion = (event) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;

      const { x, y, z } = acc;
      const last = lastAccelerationRef.current;

      // Calculate total acceleration magnitude
      const magnitude = Math.sqrt(x*x + y*y + z*z);
      
      // Calculate change in acceleration (jerk)
      const deltaX = Math.abs(x - last.x);
      const deltaY = Math.abs(y - last.y);
      const deltaZ = Math.abs(z - last.z);
      const jerk = Math.sqrt(deltaX*deltaX + deltaY*deltaY + deltaZ*deltaZ);

      // Sensitivity thresholds
      const thresholds = {
        low: { magnitude: 25, jerk: 15 },
        medium: { magnitude: 20, jerk: 12 },
        high: { magnitude: 15, jerk: 10 }
      };

      const threshold = thresholds[sensitivity];

      // Detect fall: sudden acceleration followed by impact
      if ((magnitude > threshold.magnitude || jerk > threshold.jerk) && !fallDetectedRef.current) {
        fallDetectedRef.current = true;
        handleFallDetected();
        
        // Reset after 30 seconds
        setTimeout(() => {
          fallDetectedRef.current = false;
        }, 30000);
      }

      lastAccelerationRef.current = { x, y, z };
    };

    window.addEventListener('devicemotion', handleMotion);
    accelerometerRef.current = handleMotion;
  };

  const stopFallDetection = () => {
    if (accelerometerRef.current) {
      window.removeEventListener('devicemotion', accelerometerRef.current);
      accelerometerRef.current = null;
    }
    if (countdownRef.current) {
      clearTimeout(countdownRef.current);
    }
  };

  const handleFallDetected = () => {
    setLastFallTime(new Date());

    // Vibrate phone
    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200, 100, 200]);
    }

    // Play alert sound
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZijcIG2m98OScTgwOUKvl87RgGwY7k9n0yXksBCBzxPDoklALElyw6+6qWBQIQJze9L9wIQQrhc702Ik3CBtqvfDknE4MDlCr5fO0YBsGO5PZ9Ml5LAQgc8Tw6JJQC1Bs7vGsWxYKPZnh9MF3IgMog8rx2Io3CBtqvfDknE4MDlCr5fO0YBsGO5PZ9Ml5LAQgc8Tw6JJQC1Bs7vGsWxYKPZnh9MF3Ig==');
    audio.play().catch(() => {});

    // Show countdown alert
    let countdown = 30;
    const alertInterval = setInterval(() => {
      countdown--;
      if (countdown <= 0) {
        clearInterval(alertInterval);
        triggerEmergency();
      }
    }, 1000);

    countdownRef.current = alertInterval;

    // Show native alert
    if (confirm(`🚨 FALL DETECTED!\n\nAre you OK? Alert will be sent in 30 seconds.\n\nPress OK if you're fine, or Cancel to send help immediately.`)) {
      clearInterval(alertInterval);
      countdownRef.current = null;
    } else {
      clearInterval(alertInterval);
      triggerEmergency();
    }
  };

  const triggerEmergency = async () => {
    let jobId = null;
    const user = await base44.auth.me();
    
    try {
      // CREATE JOB: Fall event started
      const jobResponse = await base44.functions.invoke('factoryJobManager', {
        action: 'create',
        jobData: {
          job_type: 'FALL_EVENT',
          patient_email: user.email,
          initial_stage: 'DETECTION_TRIGGERED',
          context: { detection_method: 'phone_accelerometer', test_mode: testMode }
        }
      });
      jobId = jobResponse.data.job_id;

      // STAGE 1: Get location
      let location = null;
      try {
        location = await getCurrentLocation();
        await base44.functions.invoke('factoryJobManager', {
          action: 'signoff',
          jobData: {
            job_id: jobId,
            stage_name: 'LOCATION_ACQUIRED',
            occurred_at: new Date().toISOString(),
            source: 'device_clock',
            certainty: location ? 'CONFIRMED' : 'FAILED',
            details: location ? `Location obtained: ${location.latitude},${location.longitude}` : 'Location unavailable',
            next_stage: 'LOGGING_EVENT'
          }
        });
      } catch (locError) {
        // FAIL-CLOSED: Mark location as failed
        await base44.functions.invoke('factoryJobManager', {
          action: 'degrade',
          jobData: {
            job_id: jobId,
            stage_name: 'LOCATION_ACQUISITION_FAILED',
            reason: `Location permission denied or unavailable: ${locError.message}`,
            mark_waiting: false
          }
        });
      }

      // STAGE 2: Log to BlackBox
      try {
        await base44.entities.BlackBoxEvent.create({
          event_type: 'fall_detected',
          severity_level: 'critical',
          location: location ? `${location.latitude},${location.longitude}` : null,
          timestamp: new Date().toISOString(),
          notes: `Fall detected by accelerometer. Job: ${jobId}`,
          contacts_notified: contacts.map(c => c.id)
        });
        
        await base44.functions.invoke('factoryJobManager', {
          action: 'signoff',
          jobData: {
            job_id: jobId,
            stage_name: 'EVENT_LOGGED',
            occurred_at: new Date().toISOString(),
            source: 'server_clock',
            certainty: 'CONFIRMED',
            details: 'Fall event logged to BlackBox',
            next_stage: 'NOTIFYING_CONTACTS'
          }
        });
      } catch (logError) {
        // FAIL-CLOSED: Cannot log event
        await base44.functions.invoke('factoryJobManager', {
          action: 'fail',
          jobData: {
            job_id: jobId,
            stage_name: 'EVENT_LOGGING_FAILED',
            reason: `Failed to log event: ${logError.message}`,
            occurred_at: new Date().toISOString(),
            source: 'server_clock'
          }
        });
        throw logError; // Stop the line
      }

      // STAGE 3: Notify contacts
      const notificationResults = [];
      for (const contact of contacts.filter(c => c.is_primary || c.notify_for_black_box)) {
        try {
          await base44.integrations.Core.SendEmail({
            to: contact.email || contact.phone_number + '@sms.gateway',
            subject: '🚨 FALL DETECTED - Immediate Assistance Needed',
            body: `
🚨 FALL DETECTED - SORO Medical Alert

${profile?.full_name || 'User'} has experienced a detected fall and may need immediate assistance.

JOB ID: ${jobId}

FALL DETAILS:
- Time: ${new Date().toLocaleString()}
- Detection Method: Phone accelerometer
- Location: ${location ? `https://maps.google.com/?q=${location.latitude},${location.longitude}` : 'Location unavailable'}

PATIENT INFORMATION:
- Blood Type: ${profile?.blood_type || 'Unknown'}
- Age: ${profile?.date_of_birth ? new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear() : 'Unknown'}
- Allergies: ${profile?.allergies?.join(', ') || 'None'}
- Medical Conditions: ${profile?.medical_conditions?.join(', ') || 'None'}

${profile?.cardiac_history ? '⚠️ CARDIAC PATIENT - Exercise caution' : ''}

RECOMMENDED ACTIONS:
1. Call ${profile?.full_name || 'the patient'} immediately: ${profile?.phone_number || 'Number not available'}
2. If no response, check location and consider calling 000
3. Be aware this may be a false positive - verify before escalating

Emergency Contact: ${contact.name} (${contact.relationship})
Your Phone: ${contact.phone_number}

This is an automated alert from SORO Medical Guardian.
            `
          });
          notificationResults.push({ contact: contact.name, status: 'success' });
        } catch (notifyError) {
          notificationResults.push({ contact: contact.name, status: 'failed', error: notifyError.message });
        }
      }

      const failedNotifications = notificationResults.filter(r => r.status === 'failed');
      
      if (failedNotifications.length > 0) {
        // PARTIAL FAILURE: Some contacts notified, some failed
        await base44.functions.invoke('factoryJobManager', {
          action: 'degrade',
          jobData: {
            job_id: jobId,
            stage_name: 'PARTIAL_NOTIFICATION_FAILURE',
            reason: `Failed to notify ${failedNotifications.length} contacts: ${failedNotifications.map(f => f.contact).join(', ')}`,
            mark_waiting: false
          }
        });
      }

      // FINAL STAGE: Complete
      await base44.functions.invoke('factoryJobManager', {
        action: 'signoff',
        jobData: {
          job_id: jobId,
          stage_name: 'CONTACTS_NOTIFIED',
          occurred_at: new Date().toISOString(),
          source: 'server_clock',
          certainty: failedNotifications.length > 0 ? 'DEGRADED' : 'CONFIRMED',
          details: `Notified ${notificationResults.filter(r => r.status === 'success').length}/${notificationResults.length} contacts`,
          next_stage: null // Job complete
        }
      });

      alert(`✅ Fall alert sent!\n\nJob ID: ${jobId}\n${notificationResults.filter(r => r.status === 'success').length}/${notificationResults.length} contacts notified.`);
    } catch (error) {
      console.error("Error triggering fall emergency:", error);
      
      if (jobId) {
        // Mark job as failed
        await base44.functions.invoke('factoryJobManager', {
          action: 'fail',
          jobData: {
            job_id: jobId,
            stage_name: 'CRITICAL_FAILURE',
            reason: `Emergency cascade failed: ${error.message}`,
            occurred_at: new Date().toISOString(),
            source: 'device_clock'
          }
        });
      }
      
      alert(`❌ Error sending fall alert.\n\nJob ID: ${jobId || 'Not created'}\nError: ${error.message}\n\nPlease call emergency contacts manually.`);
    }
  };

  const getCurrentLocation = () => {
    return new Promise((resolve) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          }),
          () => resolve(null)
        );
      } else {
        resolve(null);
      }
    });
  };

  const testFallDetection = () => {
    setTestMode(true);
    handleFallDetected();
    setTimeout(() => setTestMode(false), 31000);
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            🤕 Fall Detection
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            Automatic emergency alert if you fall - help is always nearby
          </p>
        </div>

        {/* Status Card */}
        <Card className={`soro-card shadow-lg border-4 ${isActive ? 'border-green-500' : 'border-gray-500'}`}>
          <CardHeader className={isActive ? 'bg-green-50' : 'bg-gray-50'}>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className={`w-6 h-6 ${isActive ? 'text-green-600 animate-pulse' : 'text-gray-600'}`} />
                <span className={isActive ? 'text-green-900' : 'text-gray-900'}>
                  Fall Detection Status
                </span>
              </div>
              <Badge className={isActive ? 'bg-green-600 text-white' : 'bg-gray-400 text-white'}>
                {isActive ? 'ACTIVE' : 'OFF'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {/* Toggle Button */}
            <Button
              onClick={() => setIsActive(!isActive)}
              className={`w-full h-20 text-2xl font-bold shadow-lg ${
                isActive 
                  ? 'bg-red-600 hover:bg-red-700 text-white' 
                  : 'bg-green-600 hover:bg-green-700 text-white'
              }`}
            >
              {isActive ? (
                <>
                  <XCircle className="w-8 h-8 mr-3" />
                  Turn Off Fall Detection
                </>
              ) : (
                <>
                  <CheckCircle className="w-8 h-8 mr-3" />
                  Turn On Fall Detection
                </>
              )}
            </Button>

            {/* Sensitivity Settings */}
            {isActive && (
              <div className="bg-white p-4 rounded-lg border-2 border-blue-200">
                <h3 className="font-bold text-gray-900 mb-3">Detection Sensitivity</h3>
                <div className="grid grid-cols-3 gap-3">
                  {['low', 'medium', 'high'].map(level => (
                    <Button
                      key={level}
                      onClick={() => setSensitivity(level)}
                      variant={sensitivity === level ? 'default' : 'outline'}
                      className={sensitivity === level ? 'bg-blue-600 text-white' : ''}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  {sensitivity === 'low' && '• Only detects hard falls (recommended for active users)'}
                  {sensitivity === 'medium' && '• Balanced detection (recommended for most users)'}
                  {sensitivity === 'high' && '• Detects gentle falls (may have false positives)'}
                </p>
              </div>
            )}

            {/* Test Button */}
            {isActive && (
              <Button
                onClick={testFallDetection}
                variant="outline"
                className="w-full"
                disabled={testMode}
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                {testMode ? 'Test in Progress...' : 'Test Fall Detection'}
              </Button>
            )}

            {/* Last Fall */}
            {lastFallTime && (
              <Alert className="border-orange-500 bg-orange-50">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                <AlertDescription className="text-orange-900">
                  <strong>Last detected fall:</strong><br />
                  {lastFallTime.toLocaleString()}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card className="soro-card shadow-lg bg-blue-50 border-2 border-blue-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-blue-900 text-lg mb-3">
              <Shield className="w-5 h-5 inline mr-2" />
              How Fall Detection Works
            </h3>
            <ul className="space-y-2 text-blue-800">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span><strong>Automatic Monitoring:</strong> Your phone's accelerometer constantly monitors for sudden impacts</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span><strong>30-Second Countdown:</strong> If a fall is detected, you get 30 seconds to cancel the alert</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span><strong>Auto-Alert:</strong> If you don't respond, emergency contacts receive your location immediately</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span><strong>Battery Friendly:</strong> Uses minimal battery - safe to keep on all day</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                <span><strong>Keep Phone With You:</strong> Wear phone in pocket or use armband for best detection</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Emergency Contacts */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-red-600" />
              Fall Alerts Will Be Sent To
            </CardTitle>
          </CardHeader>
          <CardContent>
            {contacts.length > 0 ? (
              <div className="space-y-2">
                {contacts.filter(c => c.is_primary || c.notify_for_black_box).map(contact => (
                  <div key={contact.id} className="p-3 bg-white rounded-lg border-2 border-gray-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-gray-900">{contact.name}</p>
                        <p className="text-sm text-gray-700">{contact.relationship}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-blue-600">{contact.phone_number}</p>
                        {contact.is_primary && (
                          <Badge className="bg-blue-100 text-blue-800 text-xs mt-1">Primary</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Alert>
                <AlertTriangle className="w-4 h-4" />
                <AlertDescription>
                  No emergency contacts set up. Add contacts in Medical Profile.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}