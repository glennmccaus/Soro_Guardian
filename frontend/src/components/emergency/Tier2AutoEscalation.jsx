import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  AlertTriangle, 
  Phone, 
  Heart,
  Activity,
  Clock,
  CheckCircle,
  X
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getCachedEmergencyData } from './EmergencyCacheManager';

/**
 * TIER 2 AUTO-ESCALATION SYSTEM
 * 
 * Automatically dials 000 when critical conditions detected:
 * A) Tier 2 conditions + 10 second non-response → CARDIAC EVENT SUSPECTED
 * B) User confirms distress (taps "NO" = not okay) → CARDIAC EVENT SUSPECTED
 * C) HR > 85% Max Target + Irregular rhythm → CARDIAC EVENT SUSPECTED
 * 
 * Priority: Life safety over diagnostic perfection
 */
export default function Tier2AutoEscalation({ vitals, emergencyNumber = '000' }) {
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [criticalCondition, setCriticalCondition] = useState(null);
  const [showSymptomCheck, setShowSymptomCheck] = useState(false);
  const [hasResponded, setHasResponded] = useState(false);
  const [autoDialCount, setAutoDialCount] = useState(0);
  const [patientAge, setPatientAge] = useState(null);
  
  const countdownIntervalRef = useRef(null);
  const alarmAudioRef = useRef(null);
  const lastVitalsRef = useRef(null);

  useEffect(() => {
    loadPatientAge();
  }, []);

  useEffect(() => {
    if (!vitals || vitals.length === 0) return;
    
    const latestVital = vitals[0];
    checkForCriticalConditions(latestVital);
    
    lastVitalsRef.current = latestVital;
  }, [vitals, patientAge]);

  useEffect(() => {
    if (isCountingDown && countdown > 0) {
      countdownIntervalRef.current = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
    } else if (isCountingDown && countdown === 0 && !hasResponded) {
      // TRIGGER A: NON-RESPONSE DETECTED - AUTO DIAL 000
      autoDial000('verified_non_response_tier2');
    }

    return () => {
      if (countdownIntervalRef.current) {
        clearTimeout(countdownIntervalRef.current);
      }
    };
  }, [isCountingDown, countdown, hasResponded]);

  const loadPatientAge = async () => {
    try {
      const profiles = await base44.entities.MedicalProfile.list();
      if (profiles.length > 0 && profiles[0].date_of_birth) {
        const birthDate = new Date(profiles[0].date_of_birth);
        const today = new Date();
        let calculatedAge = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
          calculatedAge--;
        }
        setPatientAge(calculatedAge);
      }
    } catch (error) {
      console.error('Error loading patient age:', error);
    }
  };

  const checkForCriticalConditions = (vital) => {
    const hr = vital.heart_rate;
    const spo2 = vital.oxygen_saturation;
    const hasCardiacEvent = vital.is_vt_episode;

    // TIER 2 CONDITIONS (Cardiac Event Suspected triggers)
    const tier2Conditions = {
      cardiac_event: hasCardiacEvent,
      extreme_tachycardia: hr > 180,
      extreme_bradycardia: hr < 40,
      critical_spo2: spo2 && spo2 < 85
    };

    // TRIGGER C: HR > 85% Max Target + Irregular
    if (patientAge && hr) {
      const maxHeartRate = 220 - patientAge;
      const targetMax = maxHeartRate * 0.85; // 85% of max
      
      // Check if HR exceeds 85% max AND rhythm is irregular
      // Irregular can be detected from Rook's PPG variance or marked in vital data
      const isIrregular = vital.rhythm_irregular || false; // Rook should provide this
      
      if (hr > targetMax && isIrregular) {
        triggerTier2Response('HR > 85% Max + Irregular', vital, 'instant');
        autoDial000('rate_exceeds_max_target_irregular', vital);
        return;
      }
    }

    // TRIGGER A: Tier 2 detected - Start 10 second countdown
    if (tier2Conditions.cardiac_event || 
        tier2Conditions.extreme_tachycardia || 
        tier2Conditions.extreme_bradycardia ||
        tier2Conditions.critical_spo2) {
      
      const condition = tier2Conditions.cardiac_event ? 'Cardiac Event' :
                       tier2Conditions.extreme_tachycardia ? 'Extreme Tachycardia' :
                       tier2Conditions.extreme_bradycardia ? 'Extreme Bradycardia' :
                       'Critical SpO2';
      
      triggerTier2Response(condition, vital, 'countdown');
    }
  };

  const triggerTier2Response = (condition, vital, mode = 'countdown') => {
    if (mode === 'instant') {
      // Instant trigger - no countdown
      return;
    }

    setCriticalCondition({ type: condition, vital });
    setIsCountingDown(true);
    setCountdown(10);
    setHasResponded(false);
    setShowSymptomCheck(true);

    // Play loud alarm
    playAlarm();

    // Vibrate phone (if supported)
    if (navigator.vibrate) {
      navigator.vibrate([500, 200, 500, 200, 500]);
    }

    // Log the trigger
    logTier2Event(condition, vital);
  };

  const playAlarm = () => {
    try {
      // Create loud beeping sound
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 1000; // 1kHz beep
      oscillator.type = 'square';
      
      gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
      
      // Repeat beeping
      const interval = setInterval(() => {
        if (!isCountingDown || hasResponded) {
          clearInterval(interval);
          return;
        }
        
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = 1000;
        osc.type = 'square';
        gain.gain.setValueAtTime(0.5, audioContext.currentTime);
        osc.start(audioContext.currentTime);
        osc.stop(audioContext.currentTime + 0.5);
      }, 1000);
      
    } catch (e) {
      console.error('Alarm error:', e);
    }
  };

  const handleUserResponse = async (responseType) => {
    setHasResponded(true);
    setIsCountingDown(false);
    
    if (responseType === 'not_okay') {
      // TRIGGER B: User confirmed distress (tapped "NO, I NEED HELP")
      autoDial000('user_distress_confirmed', criticalCondition?.vital);
    } else if (responseType === 'okay') {
      // User is okay - cancel escalation
      setShowSymptomCheck(false);
      setCriticalCondition(null);
      
      // Log false alarm
      await base44.entities.BlackBoxEvent.create({
        event_type: 'tier2_false_alarm',
        severity_level: 'medium',
        timestamp: new Date().toISOString(),
        notes: `User responded OK to Tier 2 alert. Condition: ${criticalCondition?.type}`
      });
    }
  };

  const autoDial000 = async (trigger, vital) => {
    setAutoDialCount(prev => prev + 1);
    
    try {
      const cachedData = getCachedEmergencyData();
      
      // Notify contacts FIRST (instant, don't wait)
      if (cachedData?.contacts) {
        base44.functions.invoke('instantEmergency', {
            emergency_type: `cardiac_event_suspected_${trigger}`,
          cached_data: cachedData
        }).catch(err => console.error('Contact notification failed:', err));
      }

      // Log black box event
      await base44.entities.BlackBoxEvent.create({
        event_type: `auto_dial_000_${trigger}`,
        severity_level: 'critical',
        location: cachedData?.location ? `${cachedData.location.latitude},${cachedData.location.longitude}` : null,
        timestamp: new Date().toISOString(),
        notes: `CARDIAC EVENT SUSPECTED - Automatic 000 dial. Trigger: ${trigger}. HR: ${vital?.heart_rate || 'N/A'} BPM. SpO2: ${vital?.oxygen_saturation || 'N/A'}%`
      });

      // Show confirmation alert
      alert(
        `🚨 CARDIAC EVENT SUSPECTED - CRITICAL EMERGENCY\n\n` +
        `Trigger: ${trigger.replace(/_/g, ' ').toUpperCase()}\n\n` +
        `Your emergency contacts have been notified.\n\n` +
        `AUTO-DIALING ${emergencyNumber} NOW...\n\n` +
        `Priority: Life safety over diagnostic perfection.`
      );

      // AUTO-DIAL EMERGENCY SERVICES
      window.location.href = `tel:${emergencyNumber}`;

    } catch (error) {
      console.error('Auto-dial 000 error:', error);
      // Even if logging fails, still try to dial
      window.location.href = `tel:${emergencyNumber}`;
    }
  };

  const logTier2Event = async (condition, vital) => {
    try {
      await base44.entities.BlackBoxEvent.create({
        event_type: 'tier2_alert_triggered',
        severity_level: 'high',
        timestamp: new Date().toISOString(),
        notes: `Tier 2 condition detected: ${condition}. HR: ${vital?.heart_rate} BPM. SpO2: ${vital?.oxygen_saturation || 'N/A'}%. 10-second countdown initiated.`
      });
    } catch (error) {
      console.error('Tier 2 logging error:', error);
    }
  };

  const calculateMaxTargetHR = () => {
    if (!patientAge) return null;
    const maxHR = 220 - patientAge;
    return Math.round(maxHR * 0.85);
  };

  return (
    <>
      <Card className="soro-card shadow-lg border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            Tier 2 Auto-Escalation (Cardiac Event)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-red-300 bg-red-50">
            <Phone className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-900">
              <strong>Auto-Dial {emergencyNumber}</strong> when critical cardiac conditions detected
            </AlertDescription>
          </Alert>

          <div className="p-4 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
            <p className="font-semibold text-white mb-2">Cardiac Event Auto-Dial Triggers:</p>
            <ul className="text-sm text-gray-300 space-y-1">
              <li>🔴 <strong>A)</strong> Tier 2 vitals + 10s no response</li>
              <li>🔴 <strong>B)</strong> User taps "NO, I NEED HELP"</li>
              <li>🔴 <strong>C)</strong> HR &gt; 85% Max Target{patientAge && ` (${calculateMaxTargetHR()} BPM)`} + Irregular</li>
            </ul>
          </div>

          {patientAge && (
            <div className="p-3 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
              <p className="text-sm text-white">
                <strong>Your 85% Max Target HR:</strong> {calculateMaxTargetHR()} BPM
              </p>
              <p className="text-xs text-gray-400 mt-1">
                (Based on age {patientAge}, Max HR = {220 - patientAge})
              </p>
            </div>
          )}

          {autoDialCount > 0 && (
            <div className="p-3 rounded-lg border border-[rgba(212,175,55,0.3)]" style={{background:'rgba(212,175,55,0.08)'}}>
              <p className="text-sm font-semibold text-white">
                Auto-dials this session: {autoDialCount}
              </p>
            </div>
          )}

          <div className="text-xs text-gray-300 p-3 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
            <p className="font-semibold mb-2 text-white">Conservative Safety Approach:</p>
            <ul className="space-y-1">
              <li>• Monitors vitals 24/7 for critical cardiac conditions</li>
              <li>• 10 second response window for Tier 2 alerts</li>
              <li>• User confirmation triggers instant {emergencyNumber} dial</li>
              <li>• 85% max target + irregular = instant dial (no countdown)</li>
              <li>• Priority: Your life over perfect diagnosis</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* TIER 2 COUNTDOWN OVERLAY - FULL SCREEN */}
      {showSymptomCheck && isCountingDown && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl border-4 border-red-600 animate-pulse">
            <div className="text-center mb-6">
              <AlertTriangle className="w-20 h-20 text-red-600 mx-auto mb-4 animate-bounce" />
              <h2 className="text-3xl font-bold text-red-600 mb-2">
                🚨 CARDIAC ALERT
              </h2>
              <p className="text-lg text-gray-900 font-semibold">
                {criticalCondition?.type} Detected
              </p>
            </div>

            <div className="bg-red-50 p-6 rounded-lg mb-6 text-center border-2 border-red-300">
              <p className="text-6xl font-bold text-red-600 mb-2">
                {countdown}
              </p>
              <p className="text-sm text-red-800 font-semibold">
                seconds until auto-dial {emergencyNumber}
              </p>
            </div>

            <div className="mb-6 p-4 bg-yellow-50 rounded-lg border-2 border-yellow-300">
              <p className="font-bold text-gray-900 mb-3 text-center text-lg">
                ARE YOU OKAY?
              </p>
              <ul className="text-sm text-gray-800 space-y-1">
                <li>💔 Chest pain or pressure?</li>
                <li>🫁 Shortness of breath?</li>
                <li>😵 Dizziness or confusion?</li>
                <li>💪 Arm pain or numbness?</li>
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={() => handleUserResponse('okay')}
                className="h-20 text-xl font-bold bg-green-600 hover:bg-green-700 text-white"
              >
                <CheckCircle className="w-8 h-8 mr-2" />
                YES,<br/>I'M OKAY
              </Button>

              <Button
                onClick={() => handleUserResponse('not_okay')}
                className="h-20 text-xl font-bold bg-red-600 hover:bg-red-700 text-white animate-pulse"
              >
                <Phone className="w-8 h-8 mr-2" />
                NO,<br/>CALL {emergencyNumber}
              </Button>
            </div>

            <p className="text-xs text-gray-600 text-center mt-4">
              No response in {countdown} seconds → Automatic {emergencyNumber} dial
            </p>
          </div>
        </div>
      )}
    </>
  );
}