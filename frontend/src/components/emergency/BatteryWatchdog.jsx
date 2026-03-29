import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Battery, 
  BatteryLow,
  BatteryWarning,
  AlertTriangle,
  Zap,
  CheckCircle
} from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * BATTERY WATCHDOG
 * 
 * Monitors phone battery level and pre-emptively triggers emergency
 * cascade when battery drops critically low.
 * 
 * This prevents the scenario where phone dies before emergency can be triggered.
 */
export default function BatteryWatchdog({ onBatteryEmergency }) {
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [isCharging, setIsCharging] = useState(false);
  const [watchdogActive, setWatchdogActive] = useState(false);
  const [criticalAlertSent, setCriticalAlertSent] = useState(false);
  const [warningAlertSent, setWarningAlertSent] = useState(false);
  const [batterySupported, setBatterySupported] = useState(true);

  const checkIntervalRef = useRef(null);

  useEffect(() => {
    checkBatterySupport();
    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (watchdogActive && batterySupported) {
      updateBatteryStatus();
      
      // Check battery every 30 seconds
      checkIntervalRef.current = setInterval(updateBatteryStatus, 30000);

      return () => {
        if (checkIntervalRef.current) {
          clearInterval(checkIntervalRef.current);
        }
      };
    }
  }, [watchdogActive, batterySupported]);

  const checkBatterySupport = async () => {
    if ('getBattery' in navigator) {
      try {
        await navigator.getBattery();
        setBatterySupported(true);
      } catch (error) {
        console.log('Battery API not supported:', error);
        setBatterySupported(false);
      }
    } else {
      setBatterySupported(false);
    }
  };

  const updateBatteryStatus = async () => {
    if (!('getBattery' in navigator)) {
      return;
    }

    try {
      const battery = await navigator.getBattery();
      const level = Math.floor(battery.level * 100);
      
      setBatteryLevel(level);
      setIsCharging(battery.charging);

      // Reset alerts if charging
      if (battery.charging) {
        setCriticalAlertSent(false);
        setWarningAlertSent(false);
        return;
      }

      // CRITICAL: Battery ≤ 10% → Trigger emergency immediately
      if (level <= 10 && !criticalAlertSent) {
        handleCriticalBattery(level);
      }
      // WARNING: Battery ≤ 20% → Send warning
      else if (level <= 20 && !warningAlertSent) {
        handleBatteryWarning(level);
      }

    } catch (error) {
      console.error('Error reading battery:', error);
    }
  };

  const handleCriticalBattery = async (level) => {
    setCriticalAlertSent(true);

    try {
      const user = await base44.auth.me();
      
      // Get cached location
      const cachedLocation = localStorage.getItem('soro_last_location');
      let locationData = null;
      if (cachedLocation) {
        try {
          locationData = JSON.parse(cachedLocation);
        } catch (e) {
          console.error('Error parsing cached location:', e);
        }
      }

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
        emergency_type: 'battery_critical',
        location_data: locationData,
        vitals_data: vitalsData,
        retry_attempt: 0,
        max_retries: 3
      });

      // Notify parent component
      if (onBatteryEmergency) {
        onBatteryEmergency({
          level,
          location: locationData,
          vitals: vitalsData
        });
      }

      // Log as black box event
      await base44.entities.BlackBoxEvent.create({
        event_type: 'battery_critical',
        severity_level: 'critical',
        location: locationData ? `${locationData.latitude},${locationData.longitude}` : null,
        timestamp: new Date().toISOString(),
        notes: `Critical battery level detected: ${level}%. Emergency cascade triggered automatically.`
      });

      alert(`🔋 CRITICAL BATTERY ALERT\n\nYour battery is at ${level}%.\n\nEmergency contacts have been notified with your location and medical info.\n\nPLEASE CHARGE YOUR PHONE IMMEDIATELY.`);

    } catch (error) {
      console.error('Error handling critical battery:', error);
    }
  };

  const handleBatteryWarning = async (level) => {
    setWarningAlertSent(true);

    try {
      const user = await base44.auth.me();

      // Log warning event
      await base44.entities.BlackBoxEvent.create({
        event_type: 'battery_warning',
        severity_level: 'medium',
        timestamp: new Date().toISOString(),
        notes: `Battery warning: ${level}%. User should charge phone soon.`
      });

      // Show user warning
      if (confirm(
        `⚠️ LOW BATTERY WARNING\n\n` +
        `Your battery is at ${level}%.\n\n` +
        `If battery drops to 10%, emergency contacts will be automatically notified.\n\n` +
        `Would you like to charge your phone now?`
      )) {
        // User acknowledged - reset watchdog temporarily
        setTimeout(() => setWarningAlertSent(false), 300000); // Reset after 5 minutes
      }

    } catch (error) {
      console.error('Error handling battery warning:', error);
    }
  };

  const getBatteryIcon = () => {
    if (isCharging) return Zap;
    if (batteryLevel <= 10) return BatteryWarning;
    if (batteryLevel <= 20) return BatteryLow;
    return Battery;
  };

  const getBatteryColor = () => {
    if (isCharging) return 'text-green-600';
    if (batteryLevel <= 10) return 'text-red-600';
    if (batteryLevel <= 20) return 'text-orange-600';
    if (batteryLevel <= 50) return 'text-yellow-600';
    return 'text-green-600';
  };

  const BatteryIcon = getBatteryIcon();

  if (!batterySupported) {
    return (
      <Card className="soro-card shadow-lg border-gray-400">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Battery className="w-5 h-5 text-gray-400" />
            Battery Watchdog
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="border-gray-300 bg-gray-50">
            <AlertTriangle className="h-4 w-4 text-gray-600" />
            <AlertDescription className="text-gray-900">
              Battery monitoring not supported on this device/browser.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg border-green-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Battery className="w-5 h-5 text-green-400" />
          Battery Watchdog
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
          <div>
            <p className="font-semibold text-white">Battery Monitoring</p>
            <p className="text-sm text-gray-300">
              Auto-alert at critical battery levels
            </p>
          </div>
          <Badge variant={watchdogActive ? "success" : "secondary"}>
            {watchdogActive ? "Active" : "Inactive"}
          </Badge>
        </div>

        {watchdogActive && (
          <>
            <div className="p-4 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BatteryIcon className={`w-6 h-6 ${getBatteryColor()}`} />
                  <span className="font-semibold text-white">Battery Level</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-2xl font-bold ${getBatteryColor()}`}>
                    {batteryLevel}%
                  </span>
                  {isCharging && (
                    <Badge className="bg-green-100 text-green-800">
                      Charging
                    </Badge>
                  )}
                </div>
              </div>

              {/* Battery Bar */}
              <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 ${
                    isCharging ? 'bg-green-500' :
                    batteryLevel <= 10 ? 'bg-red-500' :
                    batteryLevel <= 20 ? 'bg-orange-500' :
                    batteryLevel <= 50 ? 'bg-yellow-500' :
                    'bg-green-500'
                  }`}
                  style={{ width: `${batteryLevel}%` }}
                />
              </div>

              <div className="mt-3 space-y-1">
                {batteryLevel <= 10 && !isCharging && (
                  <Alert className="border-red-300 bg-red-50">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-900 font-semibold">
                      CRITICAL! Emergency contacts will be notified if phone dies.
                    </AlertDescription>
                  </Alert>
                )}
                
                {batteryLevel <= 20 && batteryLevel > 10 && !isCharging && (
                  <Alert className="border-orange-300 bg-orange-50">
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-orange-900 font-semibold">
                      LOW BATTERY! Please charge your phone soon.
                    </AlertDescription>
                  </Alert>
                )}

                {criticalAlertSent && (
                  <Alert className="border-red-300 bg-red-50">
                    <CheckCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-900 font-semibold">
                      Emergency alert sent to contacts due to critical battery.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </div>
          </>
        )}

        <Button
          onClick={() => setWatchdogActive(!watchdogActive)}
          className={watchdogActive ? "w-full bg-red-600 hover:bg-red-700" : "w-full soro-btn"}
        >
          {watchdogActive ? (
            <>
              <BatteryWarning className="w-4 h-4 mr-2" />
              Disable Battery Watchdog
            </>
          ) : (
            <>
              <Battery className="w-4 h-4 mr-2" />
              Enable Battery Watchdog
            </>
          )}
        </Button>

        <div className="text-xs text-gray-300 p-3 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
          <p className="font-semibold mb-2 text-white">How it works:</p>
          <ul className="space-y-1">
            <li>• Monitors phone battery level every 30 seconds</li>
            <li>• <strong>At 20%:</strong> Shows warning to charge phone</li>
            <li>• <strong>At 10%:</strong> AUTOMATICALLY triggers emergency cascade</li>
            <li>• Sends your location + medical info to all contacts</li>
            <li>• Prevents phone death before emergency can be triggered</li>
            <li>• Pauses alerts when phone is charging</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}