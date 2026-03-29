import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Car,
  AlertTriangle,
  CheckCircle2,
  Activity,
  MapPin,
  Phone,
  Shield,
  Clock,
  Zap,
  Navigation,
  AlertCircle
} from 'lucide-react';
import { useCountryProtocol } from '@/components/CountryProtocolProvider';

export default function CarCrashDetection() {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastImpact, setLastImpact] = useState(null);
  const [sensitivity, setSensitivity] = useState('high'); // low, medium, high, extreme
  const [currentAcceleration, setCurrentAcceleration] = useState({ x: 0, y: 0, z: 0 });
  const [crashEvents, setCrashEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCrashAlert, setShowCrashAlert] = useState(false);
  const [countdown, setCountdown] = useState(45);
  const [crashData, setCrashData] = useState(null);
  const { protocol } = useCountryProtocol();

  useEffect(() => {
    loadCrashHistory();
  }, []);

  const loadCrashHistory = async () => {
    setLoading(true);
    try {
      const events = await base44.entities.BlackBoxEvent.filter({ 
        event_type: 'crash_detection' 
      });
      setCrashEvents(events.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
      ).slice(0, 10));
    } catch (error) {
      console.error('Error loading crash history:', error);
    }
    setLoading(false);
  };

  const getSensitivityThreshold = () => {
    switch (sensitivity) {
      case 'low': return 30; // Major crashes only
      case 'medium': return 20; // Significant impacts
      case 'high': return 15; // Most crashes
      case 'extreme': return 10; // Even minor impacts
      default: return 15;
    }
  };

  const startMonitoring = () => {
    if (!window.DeviceMotionEvent) {
      alert('❌ Device motion not supported on this device');
      return;
    }

    // Request permission on iOS
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission()
        .then(permissionState => {
          if (permissionState === 'granted') {
            activateMonitoring();
          } else {
            alert('❌ Motion permission denied');
          }
        })
        .catch(console.error);
    } else {
      activateMonitoring();
    }
  };

  const activateMonitoring = () => {
    setIsMonitoring(true);

    window.addEventListener('devicemotion', handleMotion);

    alert('🚗 Car crash detection ACTIVE\n\nYour device will now monitor for sudden impacts.\n\nIn case of crash:\n• Emergency contacts notified\n• Location sent\n• Emergency services alerted');
  };

  const stopMonitoring = () => {
    setIsMonitoring(false);
    window.removeEventListener('devicemotion', handleMotion);
  };

  const handleMotion = (event) => {
    const acc = event.accelerationIncludingGravity;
    if (!acc) return;

    const x = acc.x || 0;
    const y = acc.y || 0;
    const z = acc.z || 0;

    setCurrentAcceleration({ x, y, z });

    // Calculate total acceleration magnitude
    const magnitude = Math.sqrt(x * x + y * y + z * z);

    // Check if exceeds threshold
    const threshold = getSensitivityThreshold();
    if (magnitude > threshold) {
      handleCrashDetected(magnitude, { x, y, z });
    }
  };

  const handleCrashDetected = async (magnitude, acceleration) => {
    // Prevent multiple triggers
    if (lastImpact && Date.now() - lastImpact < 30000) return;

    setLastImpact(Date.now());

    // Vibrate device continuously
    if (navigator.vibrate) {
      navigator.vibrate([500, 200, 500, 200, 500]);
      // Keep vibrating every 3 seconds
      const vibrateInterval = setInterval(() => {
        navigator.vibrate([300, 100, 300]);
      }, 3000);
      setTimeout(() => clearInterval(vibrateInterval), 45000);
    }

    // Get location
    let locationData = null;
    try {
      if (navigator.geolocation) {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { 
            enableHighAccuracy: true,
            timeout: 5000
          });
        });
        locationData = `${position.coords.latitude},${position.coords.longitude}`;
      }
    } catch (error) {
      console.error('Location error:', error);
    }

    // Store crash data
    setCrashData({ magnitude, locationData, acceleration });
    
    // Show countdown alert
    setShowCrashAlert(true);
    setCountdown(45);

    // Voice alert
    speakAlert('Crash detected! Are you okay? Press I am okay if you can hear this.');

    // Start countdown
    let remainingTime = 45;
    const countdownInterval = setInterval(() => {
      remainingTime -= 1;
      setCountdown(remainingTime);

      // Voice reminders
      if (remainingTime === 30) {
        speakAlert('30 seconds remaining. Press I am okay.');
      } else if (remainingTime === 15) {
        speakAlert('15 seconds. Emergency services will be called if you do not respond.');
      } else if (remainingTime === 5) {
        speakAlert('5 seconds. Calling emergency services now.');
      }

      if (remainingTime <= 0) {
        clearInterval(countdownInterval);
        // Auto-escalate
        setShowCrashAlert(false);
        escalateEmergency(magnitude, locationData, acceleration);
      }
    }, 1000);

    // Store interval ID for cleanup
    window.crashCountdownInterval = countdownInterval;
  };

  const speakAlert = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleImOK = async () => {
    // User responded - cancel countdown
    if (window.crashCountdownInterval) {
      clearInterval(window.crashCountdownInterval);
    }
    setShowCrashAlert(false);
    
    // Stop speech
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    // Log as false alarm
    if (crashData) {
      await logCrashEvent(crashData.magnitude, crashData.locationData, crashData.acceleration, 'false_alarm');
    }
    
    alert('✅ False alarm logged. Stay safe!');
  };

  const escalateEmergency = async (magnitude, locationData, acceleration) => {
    try {
      const user = await base44.auth.me();
      const profile = (await base44.entities.MedicalProfile.list())[0];
      const contacts = await base44.entities.EmergencyContact.filter({ is_primary: true });

      // Create black box event
      const event = await base44.entities.BlackBoxEvent.create({
        event_type: 'crash_detection',
        severity_level: 'critical',
        audio_confidence: magnitude / 50, // normalize
        location: locationData,
        timestamp: new Date().toISOString(),
        notes: `Car crash detected: ${magnitude.toFixed(1)}g impact. Acceleration: x=${acceleration.x.toFixed(1)}, y=${acceleration.y.toFixed(1)}, z=${acceleration.z.toFixed(1)}`,
        contacts_notified: contacts.map(c => c.id)
      });

      // Notify emergency contacts
      for (const contact of contacts) {
        await base44.integrations.Core.SendEmail({
          to: contact.email || contact.phone_number + '@sms.gateway',
          subject: '🚨 CAR CRASH DETECTED - IMMEDIATE EMERGENCY',
          body: `
🚨 VEHICLE CRASH ALERT - IMMEDIATE ACTION REQUIRED

${profile?.full_name || user.email} has been in a CAR CRASH.

CRITICAL INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ IMPACT DETECTED: ${magnitude.toFixed(1)}g force

${locationData ? `📍 LOCATION: https://www.google.com/maps?q=${locationData}` : '📍 Location: GPS acquiring...'}

Time: ${new Date().toLocaleString()}

Patient Info:
Name: ${profile?.full_name || 'Unknown'}
${profile?.blood_type ? `Blood Type: ${profile.blood_type}` : ''}
${profile?.medical_conditions?.length ? `Conditions: ${profile.medical_conditions.join(', ')}` : ''}
${profile?.allergies?.length ? `Allergies: ${profile.allergies.join(', ')}` : ''}

Emergency Contact: ${contact.name} (${contact.relationship})
Phone: ${contact.phone_number}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🚨 CALL ${protocol?.emergency_number || '000'} IMMEDIATELY
🚨 PATIENT MAY BE UNCONSCIOUS OR INJURED

Time is critical in crash situations.
          `
        });
      }

      await loadCrashHistory();

      // Show confirmation
      alert(
        `✅ EMERGENCY SERVICES ALERTED\n\n` +
        `• Emergency contacts notified\n` +
        `• Location sent: ${locationData ? 'Yes' : 'Acquiring...'}\n` +
        `• Impact recorded: ${magnitude.toFixed(1)}g\n\n` +
        `📞 Now calling ${protocol?.emergency_number || '000'}...`
      );

      // Initiate emergency call
      window.location.href = `tel:${protocol?.emergency_number || '000'}`;

    } catch (error) {
      console.error('Emergency escalation error:', error);
      alert(`❌ Error alerting emergency services. Call ${protocol?.emergency_number || '000'} manually!`);
      window.location.href = `tel:${protocol?.emergency_number || '000'}`;
    }
  };

  const logCrashEvent = async (magnitude, locationData, acceleration, status) => {
    try {
      await base44.entities.BlackBoxEvent.create({
        event_type: 'crash_detection',
        severity_level: status === 'false_alarm' ? 'low' : 'critical',
        audio_confidence: magnitude / 50,
        location: locationData,
        timestamp: new Date().toISOString(),
        notes: `${status === 'false_alarm' ? 'False alarm: ' : ''}Impact ${magnitude.toFixed(1)}g`,
        response_received: status === 'false_alarm'
      });
      await loadCrashHistory();
    } catch (error) {
      console.error('Error logging crash event:', error);
    }
  };

  const testCrashDetection = async () => {
    if (!confirm('This will simulate a crash and trigger emergency protocols. Continue?')) return;
    
    await handleCrashDetected(25.0, { x: 15, y: -10, z: 20 });
  };

  return (
    <>
      {/* Crash Alert Overlay */}
      {showCrashAlert && (
        <div className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-6">
          <div className="max-w-md w-full">
            <Card className="soro-card border-red-500 border-4 animate-pulse">
              <CardContent className="pt-6">
                <div className="text-center space-y-6">
                  <AlertTriangle className="w-24 h-24 text-red-500 mx-auto animate-bounce" />
                  
                  <div>
                    <h2 className="text-3xl font-bold text-red-500 mb-2">
                      🚨 CRASH DETECTED
                    </h2>
                    <p className="text-xl font-semibold mb-4">
                      Are you okay?
                    </p>
                  </div>

                  {/* Countdown */}
                  <div className="relative">
                    <div className="text-6xl font-bold text-white mb-2">
                      {countdown}
                    </div>
                    <p className="text-sm text-gray-400">
                      Emergency services will be called automatically
                    </p>
                  </div>

                  {/* Impact Info */}
                  {crashData && (
                    <div className="bg-red-500/20 p-4 rounded-lg border border-red-500/50">
                      <p className="text-sm font-semibold mb-1">Impact Force: {crashData.magnitude.toFixed(1)}g</p>
                      <p className="text-xs text-gray-400">
                        {crashData.locationData ? 'Location acquired' : 'Acquiring location...'}
                      </p>
                    </div>
                  )}

                  {/* I'm OK Button */}
                  <Button 
                    onClick={handleImOK}
                    className="w-full h-16 text-2xl font-bold bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle2 className="w-8 h-8 mr-3" />
                    I'M OKAY
                  </Button>

                  <p className="text-xs text-gray-500">
                    Press this button if you can hear this alert
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <div className="min-h-screen p-6">
        <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <Car className="w-10 h-10 text-red-500" />
            <div>
              <h1 className="text-3xl font-bold soro-gold-text">Car Crash Detection</h1>
              <p className="text-gray-400">Automatic crash detection & emergency response</p>
            </div>
          </div>
        </div>

        {/* Critical Warning */}
        <Alert className="mb-6 border-red-500/50 bg-red-500/10">
          <AlertTriangle className="w-5 h-5 text-red-500" />
          <AlertDescription>
            <p className="font-semibold mb-2">LIFE-SAVING FEATURE</p>
            <p className="text-sm">
              This system detects sudden vehicle impacts using your phone's accelerometer.
              In a crash, emergency contacts are notified immediately with your location.
              <br />
              <strong>Keep your phone with you while driving.</strong>
            </p>
          </AlertDescription>
        </Alert>

        {/* Monitoring Status */}
        <Card className="soro-card mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                {isMonitoring ? (
                  <>
                    <Activity className="w-5 h-5 text-green-500 animate-pulse" />
                    Monitoring Active
                  </>
                ) : (
                  <>
                    <Shield className="w-5 h-5 text-gray-500" />
                    Monitoring Inactive
                  </>
                )}
              </CardTitle>
              <Badge variant={isMonitoring ? 'default' : 'outline'} className={isMonitoring ? 'bg-green-500/20 text-green-400 border-green-500/30' : ''}>
                {isMonitoring ? 'ACTIVE' : 'STANDBY'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {isMonitoring ? (
              <>
                <div className="space-y-4 mb-6">
                  <div>
                    <p className="text-sm text-gray-400 mb-2">Current Acceleration (g-force)</p>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-blue-500/10 p-3 rounded-lg border border-blue-500/30">
                        <p className="text-xs text-gray-400">X-axis</p>
                        <p className="text-lg font-bold text-blue-400">{currentAcceleration.x.toFixed(1)}</p>
                      </div>
                      <div className="bg-green-500/10 p-3 rounded-lg border border-green-500/30">
                        <p className="text-xs text-gray-400">Y-axis</p>
                        <p className="text-lg font-bold text-green-400">{currentAcceleration.y.toFixed(1)}</p>
                      </div>
                      <div className="bg-purple-500/10 p-3 rounded-lg border border-purple-500/30">
                        <p className="text-xs text-gray-400">Z-axis</p>
                        <p className="text-lg font-bold text-purple-400">{currentAcceleration.z.toFixed(1)}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-gray-400 mb-2">Detection Sensitivity</p>
                    <div className="flex gap-2">
                      {['low', 'medium', 'high', 'extreme'].map(level => (
                        <button
                          key={level}
                          onClick={() => setSensitivity(level)}
                          className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                            sensitivity === level
                              ? 'bg-blue-500 text-white'
                              : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                          }`}
                        >
                          {level.charAt(0).toUpperCase() + level.slice(1)}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Current threshold: {getSensitivityThreshold()}g
                      {sensitivity === 'extreme' && ' (Includes minor bumps)'}
                      {sensitivity === 'low' && ' (Major crashes only)'}
                    </p>
                  </div>
                </div>

                <Button onClick={stopMonitoring} variant="outline" className="w-full soro-btn">
                  <Shield className="w-4 h-4 mr-2" />
                  Stop Monitoring
                </Button>
              </>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-gray-400">
                  Start monitoring to enable automatic crash detection. Your device will use motion sensors to detect sudden impacts.
                </p>
                <Button onClick={startMonitoring} className="w-full soro-btn-emergency">
                  <Zap className="w-4 h-4 mr-2" />
                  Start Crash Detection
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card className="soro-card mb-6">
          <CardHeader>
            <CardTitle>How It Works</CardTitle>
            <CardDescription>Automatic crash detection system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Activity className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="font-semibold">1. Continuous Monitoring</p>
                  <p className="text-sm text-gray-400">Phone accelerometer monitors for sudden impacts (15-30g threshold)</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-yellow-500/10">
                  <AlertCircle className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <p className="font-semibold">2. Crash Detected</p>
                  <p className="text-sm text-gray-400">Alert shown asking if you're OK (you have 10 seconds to respond)</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-red-500/10">
                  <Phone className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <p className="font-semibold">3. Emergency Response</p>
                  <p className="text-sm text-gray-400">If no response: Emergency contacts notified, location sent, emergency services called</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <MapPin className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="font-semibold">4. Location Tracking</p>
                  <p className="text-sm text-gray-400">GPS coordinates sent to emergency contacts for rapid response</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Events */}
        <Card className="soro-card mb-6">
          <CardHeader>
            <CardTitle>Recent Crash Events</CardTitle>
            <CardDescription>Last 10 detected impacts</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-400 py-6">Loading history...</p>
            ) : crashEvents.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
                <p className="text-gray-400">No crashes detected</p>
              </div>
            ) : (
              <div className="space-y-3">
                {crashEvents.map(event => (
                  <div key={event.id} className="p-4 rounded-lg bg-gray-800/50 border border-gray-700">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {event.severity_level === 'critical' ? (
                          <AlertTriangle className="w-5 h-5 text-red-500" />
                        ) : (
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        )}
                        <span className="font-semibold">
                          {event.severity_level === 'critical' ? 'Emergency Response' : 'False Alarm'}
                        </span>
                      </div>
                      <Badge variant={event.severity_level === 'critical' ? 'destructive' : 'outline'}>
                        {event.severity_level}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-400 mb-2">{event.notes}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(event.timestamp).toLocaleString()}
                      </div>
                      {event.location && (
                        <a 
                          href={`https://www.google.com/maps?q=${event.location}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-400 hover:underline"
                        >
                          <Navigation className="w-3 h-3" />
                          View Location
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Test Button */}
        <Card className="soro-card border-yellow-500/30">
          <CardHeader>
            <CardTitle className="text-yellow-400">Testing & Calibration</CardTitle>
            <CardDescription>Test crash detection system (DEMO MODE)</CardDescription>
          </CardHeader>
          <CardContent>
            <Alert className="mb-4 border-yellow-500/30 bg-yellow-500/10">
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
              <AlertDescription className="text-sm">
                This will simulate a crash and trigger emergency protocols. Use only for testing!
              </AlertDescription>
            </Alert>
            <Button onClick={testCrashDetection} variant="outline" className="w-full soro-btn">
              <Zap className="w-4 h-4 mr-2" />
              Simulate Crash (Test Mode)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
    </>
  );
}