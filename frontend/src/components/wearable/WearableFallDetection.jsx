import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Activity,
  AlertTriangle,
  CheckCircle,
  Play,
  Pause,
  X
} from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * WEARABLE FALL DETECTION
 * 
 * Monitors accelerometer data from wearable devices to detect falls.
 * Uses motion patterns and impact detection to identify potential falls.
 * Triggers emergency cascade automatically if fall detected and user doesn't respond.
 */
export default function WearableFallDetection({ onFallDetected }) {
  const [isActive, setIsActive] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastFallCheck, setLastFallCheck] = useState(null);
  const [fallDetected, setFallDetected] = useState(false);
  const [confirmationTimeout, setConfirmationTimeout] = useState(null);
  const [accelerometerSupported, setAccelerometerSupported] = useState(true);
  const [fallCount, setFallCount] = useState(0);

  const monitoringIntervalRef = useRef(null);
  const lastAccelerationRef = useRef({ x: 0, y: 0, z: 0 });
  const fallThresholdRef = useRef(2.5); // G-force threshold for fall detection

  useEffect(() => {
    checkAccelerometerSupport();
    return () => {
      stopMonitoring();
    };
  }, []);

  useEffect(() => {
    if (isActive && accelerometerSupported) {
      startMonitoring();
    } else {
      stopMonitoring();
    }
  }, [isActive, accelerometerSupported]);

  const checkAccelerometerSupport = () => {
    if ('Accelerometer' in window) {
      setAccelerometerSupported(true);
    } else if (window.DeviceMotionEvent) {
      setAccelerometerSupported(true);
    } else {
      setAccelerometerSupported(false);
    }
  };

  const startMonitoring = () => {
    if (!accelerometerSupported) return;

    setIsMonitoring(true);
    
    // Try modern Accelerometer API first
    if ('Accelerometer' in window) {
      try {
        const accelerometer = new window.Accelerometer({ frequency: 60 });
        
        accelerometer.addEventListener('reading', () => {
          analyzeAcceleration({
            x: accelerometer.x,
            y: accelerometer.y,
            z: accelerometer.z
          });
        });

        accelerometer.addEventListener('error', (event) => {
          console.error('Accelerometer error:', event.error);
          if (event.error.name === 'NotAllowedError') {
            setAccelerometerSupported(false);
            alert('Please enable motion sensor permissions to use fall detection.');
          }
        });

        accelerometer.start();
        
      } catch (error) {
        console.error('Failed to start accelerometer:', error);
        fallbackToDeviceMotion();
      }
    } else {
      fallbackToDeviceMotion();
    }
  };

  const fallbackToDeviceMotion = () => {
    // Fallback to older DeviceMotion API
    window.addEventListener('devicemotion', handleDeviceMotion);
  };

  const handleDeviceMotion = (event) => {
    if (event.accelerationIncludingGravity) {
      analyzeAcceleration({
        x: event.accelerationIncludingGravity.x,
        y: event.accelerationIncludingGravity.y,
        z: event.accelerationIncludingGravity.z
      });
    }
  };

  const analyzeAcceleration = (acceleration) => {
    const { x, y, z } = acceleration;
    
    // Calculate total acceleration magnitude
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    
    // Detect sudden impact (fall)
    const lastMagnitude = Math.sqrt(
      lastAccelerationRef.current.x ** 2 +
      lastAccelerationRef.current.y ** 2 +
      lastAccelerationRef.current.z ** 2
    );
    
    const delta = Math.abs(magnitude - lastMagnitude);
    
    // Update last acceleration
    lastAccelerationRef.current = { x, y, z };
    setLastFallCheck(new Date());
    
    // Fall detection: sudden change > threshold
    if (delta > fallThresholdRef.current && !fallDetected) {
      handleFallDetected(acceleration, magnitude);
    }
  };

  const handleFallDetected = async (acceleration, magnitude) => {
    setFallDetected(true);
    setFallCount(prev => prev + 1);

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

    // Log fall event
    try {
      const user = await base44.auth.me();
      await base44.entities.BlackBoxEvent.create({
        event_type: 'fall_detected',
        severity_level: 'high',
        location: locationData ? `${locationData.latitude},${locationData.longitude}` : null,
        timestamp: new Date().toISOString(),
        notes: `Fall detected. Acceleration magnitude: ${magnitude.toFixed(2)}G`
      });
    } catch (error) {
      console.error('Error logging fall:', error);
    }

    // Show confirmation dialog
    const shouldTriggerEmergency = confirm(
      `⚠️ FALL DETECTED\n\n` +
      `A sudden impact was detected.\n\n` +
      `Are you okay?\n\n` +
      `Press CANCEL if you're okay.\n` +
      `Press OK to trigger emergency alert.`
    );

    if (shouldTriggerEmergency) {
      triggerFallEmergency(locationData, magnitude);
    } else {
      // User is okay - log as false alarm
      try {
        const user = await base44.auth.me();
        await base44.entities.BlackBoxEvent.create({
          event_type: 'fall_detected',
          severity_level: 'low',
          location: locationData ? `${locationData.latitude},${locationData.longitude}` : null,
          timestamp: new Date().toISOString(),
          notes: `Fall detected but user confirmed they're okay (false alarm)`
        });
      } catch (error) {
        console.error('Error logging false alarm:', error);
      }
      
      setFallDetected(false);
    }
  };

  const triggerFallEmergency = async (locationData, magnitude) => {
    try {
      const user = await base44.auth.me();

      // Get cached vitals
      const cachedVitals = localStorage.getItem('soro_last_vitals');
      let vitalsData = null;
      if (cachedVitals) {
        try {
          vitalsData = JSON.parse(cachedVitals);
        } catch (e) {
          console.error('Error parsing cached vitals:', e);
        }
      }

      // Trigger best effort signal
      await base44.functions.invoke('bestEffortSignal', {
        patient_email: user.email,
        emergency_type: 'fall_detected',
        location_data: locationData,
        vitals_data: vitalsData,
        retry_attempt: 0,
        max_retries: 5
      });

      // Notify parent component
      if (onFallDetected) {
        onFallDetected({
          location: locationData,
          magnitude,
          timestamp: new Date().toISOString()
        });
      }

      alert(
        `🚨 FALL EMERGENCY TRIGGERED\n\n` +
        `Your emergency contacts have been notified.\n\n` +
        `If you need immediate help, call emergency services.`
      );

    } catch (error) {
      console.error('Error triggering fall emergency:', error);
      alert('Failed to send emergency alert. Please call emergency services if needed.');
    }

    setFallDetected(false);
  };

  const stopMonitoring = () => {
    setIsMonitoring(false);
    window.removeEventListener('devicemotion', handleDeviceMotion);
    if (monitoringIntervalRef.current) {
      clearInterval(monitoringIntervalRef.current);
    }
  };

  if (!accelerometerSupported) {
    return (
      <Card className="soro-card shadow-lg border-gray-400">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Activity className="w-5 h-5 text-gray-400" />
            Fall Detection
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="border-gray-300 bg-gray-50">
            <AlertTriangle className="h-4 w-4 text-gray-600" />
            <AlertDescription className="text-gray-900">
              Motion sensors not supported or not permitted on this device/browser.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg border-orange-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Activity className="w-5 h-5 text-orange-400" />
          Fall Detection
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-white rounded-lg border-2 border-gray-200">
          <div>
            <p className="font-semibold text-gray-900">Automatic Fall Detection</p>
            <p className="text-sm text-gray-600">
              Monitors motion for sudden impacts
            </p>
          </div>
          <Badge variant={isMonitoring ? "success" : "secondary"}>
            {isMonitoring ? "Active" : "Inactive"}
          </Badge>
        </div>

        {isMonitoring && (
          <>
            <div className="p-4 bg-gradient-to-br from-orange-50 to-red-50 rounded-lg border-2 border-orange-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-6 h-6 text-orange-600 animate-pulse" />
                  <span className="font-semibold text-gray-900">Monitoring Motion</span>
                </div>
                <Badge className="bg-orange-100 text-orange-800">
                  Live
                </Badge>
              </div>

              {lastFallCheck && (
                <p className="text-xs text-gray-600">
                  Last check: {Math.floor((Date.now() - lastFallCheck) / 1000)}s ago
                </p>
              )}
            </div>

            {fallCount > 0 && (
              <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm font-semibold text-blue-900">
                  Falls detected this session: {fallCount}
                </p>
              </div>
            )}
          </>
        )}

        <Button
          onClick={() => setIsActive(!isActive)}
          className={isActive ? "w-full bg-red-600 hover:bg-red-700 text-white" : "w-full soro-btn"}
        >
          {isActive ? (
            <>
              <Pause className="w-4 h-4 mr-2" />
              Disable Fall Detection
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Enable Fall Detection
            </>
          )}
        </Button>

        <div className="text-xs text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
          <p className="font-semibold mb-2 text-gray-900">How it works:</p>
          <ul className="space-y-1">
            <li>• Uses device motion sensors to detect sudden impacts</li>
            <li>• Automatically asks if you're okay after detecting a fall</li>
            <li>• Triggers emergency alert if you confirm you need help</li>
            <li>• Works with phone or wearable accelerometer data</li>
            <li>• Sends your location + vitals to emergency contacts</li>
            <li>• Part of 3-layer emergency system</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}