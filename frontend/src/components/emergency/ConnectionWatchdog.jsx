import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Wifi, 
  WifiOff, 
  AlertTriangle, 
  Activity, 
  Signal,
  SignalHigh,
  SignalMedium,
  SignalLow,
  SignalZero
} from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * CONNECTION WATCHDOG
 * 
 * Monitors network connectivity and automatically triggers emergency
 * cascade when connection is lost or very weak.
 * 
 * This gives us some "last ditch" capability by detecting network
 * problems BEFORE they become critical and pre-emptively sending alerts.
 */
export default function ConnectionWatchdog({ onConnectionLost }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [connectionQuality, setConnectionQuality] = useState('excellent');
  const [lastSuccessfulPing, setLastSuccessfulPing] = useState(Date.now());
  const [watchdogActive, setWatchdogActive] = useState(false);
  const [emergencyTriggered, setEmergencyTriggered] = useState(false);
  const [cachedLocation, setCachedLocation] = useState(null);

  const pingIntervalRef = useRef(null);
  const locationIntervalRef = useRef(null);

  // Cache location every 60 seconds
  useEffect(() => {
    const cacheLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const locationData = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: Date.now()
            };
            setCachedLocation(locationData);
            localStorage.setItem('soro_last_location', JSON.stringify(locationData));
          },
          (error) => console.log('Location cache error:', error),
          { enableHighAccuracy: true }
        );
      }
    };

    // Cache location immediately
    cacheLocation();

    // Then every minute
    locationIntervalRef.current = setInterval(cacheLocation, 60000);

    // Load cached location from localStorage
    const savedLocation = localStorage.getItem('soro_last_location');
    if (savedLocation) {
      try {
        setCachedLocation(JSON.parse(savedLocation));
      } catch (e) {
        console.error('Error parsing cached location:', e);
      }
    }

    return () => {
      if (locationIntervalRef.current) {
        clearInterval(locationIntervalRef.current);
      }
    };
  }, []);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setConnectionQuality('excellent');
      setLastSuccessfulPing(Date.now());
    };

    const handleOffline = () => {
      setIsOnline(false);
      setConnectionQuality('offline');
      if (watchdogActive && !emergencyTriggered) {
        handleConnectionLost();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [watchdogActive, emergencyTriggered]);

  // Connection quality monitoring via periodic pings
  useEffect(() => {
    if (!watchdogActive) return;

    const pingServer = async () => {
      try {
        const startTime = Date.now();
        
        // Ping Base44 with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch('/api/health', {
          signal: controller.signal,
          cache: 'no-store'
        });

        clearTimeout(timeoutId);
        const pingTime = Date.now() - startTime;

        if (response.ok) {
          setLastSuccessfulPing(Date.now());
          
          // Determine connection quality based on response time
          if (pingTime < 200) {
            setConnectionQuality('excellent');
          } else if (pingTime < 500) {
            setConnectionQuality('good');
          } else if (pingTime < 1000) {
            setConnectionQuality('fair');
          } else {
            setConnectionQuality('poor');
          }
        } else {
          setConnectionQuality('poor');
        }
      } catch (error) {
        console.log('Ping failed:', error.message);
        setConnectionQuality('offline');
        
        // If we haven't had successful contact in 30 seconds, trigger emergency
        const timeSinceLastSuccess = Date.now() - lastSuccessfulPing;
        if (timeSinceLastSuccess > 30000 && !emergencyTriggered) {
          handleConnectionLost();
        }
      }
    };

    // Ping every 10 seconds
    pingIntervalRef.current = setInterval(pingServer, 10000);
    pingServer(); // Ping immediately

    return () => {
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
      }
    };
  }, [watchdogActive, lastSuccessfulPing, emergencyTriggered]);

  const handleConnectionLost = async () => {
    setEmergencyTriggered(true);

    try {
      const user = await base44.auth.me();
      
      // Get cached vitals if available
      const cachedVitals = localStorage.getItem('soro_last_vitals');
      let vitalsData = null;
      if (cachedVitals) {
        try {
          vitalsData = JSON.parse(cachedVitals);
        } catch (e) {
          console.error('Error parsing cached vitals:', e);
        }
      }

      // Trigger best effort signal with exponential retry
      const triggerWithRetry = async (attempt = 0, maxAttempts = 5) => {
        try {
          const response = await base44.functions.invoke('bestEffortSignal', {
            patient_email: user.email,
            emergency_type: 'connection_lost',
            location_data: cachedLocation,
            vitals_data: vitalsData,
            retry_attempt: attempt,
            max_retries: maxAttempts
          });

          if (response.data.success) {
            console.log('✅ Emergency signal sent successfully');
            return true;
          } else if (response.data.retry_recommended) {
            // Wait with exponential backoff then retry
            const delaySeconds = response.data.next_retry_delay_seconds || Math.pow(2, attempt) * 15;
            console.log(`⏳ Retrying in ${delaySeconds} seconds...`);
            
            setTimeout(() => {
              triggerWithRetry(attempt + 1, maxAttempts);
            }, delaySeconds * 1000);
          }
        } catch (error) {
          console.error('Emergency signal error:', error);
          
          // Retry even on error
          if (attempt < maxAttempts - 1) {
            const delaySeconds = Math.pow(2, attempt) * 15;
            setTimeout(() => {
              triggerWithRetry(attempt + 1, maxAttempts);
            }, delaySeconds * 1000);
          }
        }
      };

      // Start retry loop
      triggerWithRetry();

      // Notify parent component
      if (onConnectionLost) {
        onConnectionLost({
          location: cachedLocation,
          vitals: vitalsData
        });
      }

    } catch (error) {
      console.error('Error handling connection loss:', error);
    }
  };

  const getQualityIcon = () => {
    switch (connectionQuality) {
      case 'excellent': return SignalHigh;
      case 'good': return SignalMedium;
      case 'fair': return SignalLow;
      case 'poor': return SignalZero;
      case 'offline': return WifiOff;
      default: return Signal;
    }
  };

  const getQualityColor = () => {
    switch (connectionQuality) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-blue-600';
      case 'fair': return 'text-yellow-600';
      case 'poor': return 'text-orange-600';
      case 'offline': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const QualityIcon = getQualityIcon();

  return (
    <Card className="soro-card shadow-lg border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Activity className="w-5 h-5 text-blue-400" />
          Connection Watchdog
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
          <div>
            <p className="font-semibold text-white">Network Monitoring</p>
            <p className="text-sm text-gray-300">
              Auto-alerts if connection lost
            </p>
          </div>
          <Badge variant={watchdogActive ? "success" : "secondary"}>
            {watchdogActive ? "Active" : "Inactive"}
          </Badge>
        </div>

        {watchdogActive && (
          <>
            <div className="p-4 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <QualityIcon className={`w-5 h-5 ${getQualityColor()}`} />
                  <span className="font-semibold text-white">Connection Quality</span>
                </div>
                <Badge className={getQualityColor()}>
                  {connectionQuality}
                </Badge>
              </div>
              
              <div className="text-xs text-gray-300 mt-2">
                {isOnline ? (
                  <>
                    <Wifi className="w-3 h-3 inline mr-1" />
                    Online - Last successful contact: {Math.floor((Date.now() - lastSuccessfulPing) / 1000)}s ago
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 inline mr-1" />
                    Offline - Emergency cascade activated
                  </>
                )}
              </div>

              {cachedLocation && (
                <div className="mt-3 p-2 rounded text-xs border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.04)'}}>
                  <p className="font-semibold text-white">📍 Last Known Location Cached</p>
                  <p className="text-gray-300">
                    {cachedLocation.latitude.toFixed(6)}, {cachedLocation.longitude.toFixed(6)}
                  </p>
                  <p className="text-gray-400">
                    {Math.floor((Date.now() - cachedLocation.timestamp) / 1000)}s ago
                  </p>
                </div>
              )}
            </div>

            {emergencyTriggered && (
              <Alert className="border-red-300 bg-red-50">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-900 font-semibold">
                  Connection lost! Emergency cascade activated - repeatedly attempting to reach your emergency contacts.
                </AlertDescription>
              </Alert>
            )}
          </>
        )}

        <div className="space-y-2">
          <Button
            onClick={() => setWatchdogActive(!watchdogActive)}
            className={watchdogActive ? "w-full bg-red-600 hover:bg-red-700" : "w-full soro-btn"}
          >
            {watchdogActive ? (
              <>
                <WifiOff className="w-4 h-4 mr-2" />
                Disable Watchdog
              </>
            ) : (
              <>
                <Wifi className="w-4 h-4 mr-2" />
                Enable Watchdog
              </>
            )}
          </Button>

          {emergencyTriggered && (
            <Button
              onClick={() => setEmergencyTriggered(false)}
              variant="outline"
              className="w-full"
            >
              Reset Emergency
            </Button>
          )}
        </div>

        <div className="text-xs text-gray-300 p-3 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
          <p className="font-semibold mb-2 text-white">How it works:</p>
          <ul className="space-y-1">
            <li>• Caches your GPS location every 60 seconds</li>
            <li>• Monitors network connection quality</li>
            <li>• If connection lost for 30+ seconds → triggers emergency</li>
            <li>• Tries SMS + Email to all contacts (3 attempts each)</li>
            <li>• Exponential backoff retry (15s, 30s, 60s, 120s...)</li>
            <li>• Continues retrying until successful or max attempts</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}