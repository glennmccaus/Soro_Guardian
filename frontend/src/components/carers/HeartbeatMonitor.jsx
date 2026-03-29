import React, { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, Activity, AlertTriangle, Volume2, VolumeX, Headphones, TrendingUp, TrendingDown } from "lucide-react";

export default function HeartbeatMonitor({ vitals, patientName }) {
  const [currentBPM, setCurrentBPM] = useState(72);
  const [isVTEpisode, setIsVTEpisode] = useState(false);
  const [heartScale, setHeartScale] = useState(1);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [currentZone, setCurrentZone] = useState('resting');
  const [age, setAge] = useState(null);
  const audioContextRef = useRef(null);
  const heartbeatIntervalRef = useRef(null);

  const latestVital = vitals && vitals.length > 0 ? vitals[0] : null;

  useEffect(() => {
    loadPatientAge();
  }, []);

  useEffect(() => {
    if (latestVital) {
      setCurrentBPM(latestVital.heart_rate);
      setIsVTEpisode(latestVital.is_vt_episode);
      
      // Calculate heart rate zone
      if (age) {
        const zone = calculateHeartRateZone(latestVital.heart_rate, age);
        setCurrentZone(zone);
      }
      
      // Send to vital sign monitor for alert processing
      processVitalSign(latestVital);
    }
  }, [latestVital, age]);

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
        setAge(calculatedAge);
      }
    } catch (error) {
      console.error('Error loading patient age:', error);
    }
  };

  const calculateHeartRateZone = (bpm, patientAge) => {
    const maxHR = 220 - patientAge;
    const percentage = (bpm / maxHR) * 100;

    if (bpm < 60) return 'resting';
    if (percentage < 60) return 'warmup'; // 50-60% max HR
    if (percentage < 70) return 'fatburn'; // 60-70% max HR
    if (percentage < 80) return 'cardio'; // 70-80% max HR
    if (percentage < 90) return 'peak'; // 80-90% max HR
    return 'maximum'; // 90%+ max HR
  };

  const getZoneConfig = (zone) => {
    const configs = {
      resting: {
        color: 'from-blue-400 to-blue-600',
        textColor: 'text-blue-600',
        bgColor: 'bg-blue-50',
        label: 'Resting',
        description: 'Recovery & rest',
        icon: '😌'
      },
      warmup: {
        color: 'from-green-400 to-green-600',
        textColor: 'text-green-600',
        bgColor: 'bg-green-50',
        label: 'Warm-Up',
        description: 'Light activity',
        icon: '🚶'
      },
      fatburn: {
        color: 'from-yellow-400 to-yellow-600',
        textColor: 'text-yellow-600',
        bgColor: 'bg-yellow-50',
        label: 'Fat Burn',
        description: 'Moderate exercise',
        icon: '🏃'
      },
      cardio: {
        color: 'from-orange-400 to-orange-600',
        textColor: 'text-orange-600',
        bgColor: 'bg-orange-50',
        label: 'Cardio',
        description: 'Aerobic training',
        icon: '💪'
      },
      peak: {
        color: 'from-red-400 to-red-600',
        textColor: 'text-red-600',
        bgColor: 'bg-red-50',
        label: 'Peak',
        description: 'High intensity',
        icon: '🔥'
      },
      maximum: {
        color: 'from-purple-600 to-red-700',
        textColor: 'text-red-700',
        bgColor: 'bg-red-100',
        label: 'Maximum',
        description: '⚠️ Extreme exertion',
        icon: '⚡'
      }
    };
    return configs[zone] || configs.resting;
  };

  const processVitalSign = async (vital) => {
    try {
      if (!vital.created_by) return;

      await base44.functions.invoke('vitalSignMonitor', {
        action: 'process_vital_sign',
        vital_sign_id: vital.id,
        patient_email: vital.created_by,
        heart_rate: vital.heart_rate,
        blood_pressure_systolic: vital.blood_pressure_systolic,
        blood_pressure_diastolic: vital.blood_pressure_diastolic,
        oxygen_saturation: vital.oxygen_saturation
      });
    } catch (error) {
      console.error('Error processing vital sign:', error);
    }
  };

  // Heartbeat visual animation
  useEffect(() => {
    const beatInterval = isVTEpisode ? 200 : 60000 / currentBPM;
    
    const interval = setInterval(() => {
      setHeartScale(1.2);
      setTimeout(() => setHeartScale(1), 150);
      
      if (isAudioPlaying) {
        playHeartbeatSound();
      }
    }, beatInterval);

    heartbeatIntervalRef.current = interval;
    return () => clearInterval(interval);
  }, [currentBPM, isVTEpisode, isAudioPlaying]);

  const playHeartbeatSound = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      
      const audioContext = audioContextRef.current;
      
      const oscillator1 = audioContext.createOscillator();
      const gainNode1 = audioContext.createGain();
      
      oscillator1.connect(gainNode1);
      gainNode1.connect(audioContext.destination);
      
      oscillator1.frequency.value = isVTEpisode ? 120 : 80;
      oscillator1.type = 'sine';
      
      gainNode1.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode1.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.08);
      
      oscillator1.start(audioContext.currentTime);
      oscillator1.stop(audioContext.currentTime + 0.08);
      
      setTimeout(() => {
        const oscillator2 = audioContext.createOscillator();
        const gainNode2 = audioContext.createGain();
        
        oscillator2.connect(gainNode2);
        gainNode2.connect(audioContext.destination);
        
        oscillator2.frequency.value = isVTEpisode ? 100 : 60;
        oscillator2.type = 'sine';
        
        gainNode2.gain.setValueAtTime(0.25, audioContext.currentTime);
        gainNode2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.06);
        
        oscillator2.start(audioContext.currentTime);
        oscillator2.stop(audioContext.currentTime + 0.06);
      }, 80);
      
    } catch (e) {
      console.log("Audio playback error:", e);
    }
  };

  const toggleAudio = () => {
    if (!isAudioPlaying) {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      setIsAudioPlaying(true);
    } else {
      setIsAudioPlaying(false);
    }
  };

  const zoneConfig = getZoneConfig(currentZone);

  return (
    <Card className={`shadow-lg ${isVTEpisode ? 'border-red-500 border-2' : 'soro-card'}`}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            Live Heartbeat - {patientName}
          </div>
          <div className="flex items-center gap-3">
            {isVTEpisode && (
              <Badge variant="destructive" className="animate-pulse">
                <AlertTriangle className="w-3 h-3 mr-1" />
                VT Episode
              </Badge>
            )}
            <Button
              onClick={toggleAudio}
              variant={isAudioPlaying ? "default" : "outline"}
              size="sm"
              className={isAudioPlaying ? "bg-blue-600 text-white" : ""}
            >
              {isAudioPlaying ? (
                <>
                  <Volume2 className="w-4 h-4 mr-2" />
                  Audio On
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 mr-2" />
                  Audio Off
                </>
              )}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`relative p-8 rounded-xl ${isVTEpisode ? 'bg-red-50' : 'bg-gradient-to-br from-blue-50 to-purple-50'}`}>
          {isAudioPlaying && (
            <div className="absolute top-4 right-4 flex items-center gap-2 text-blue-600">
              <Headphones className="w-5 h-5 animate-pulse" />
              <span className="text-sm font-medium">Listening to heartbeat...</span>
            </div>
          )}
          
          {/* Animated Heart */}
          <div className="flex flex-col items-center justify-center mb-6">
            <Heart 
              className={`w-32 h-32 transition-all duration-150 ${
                isVTEpisode ? 'text-red-600' : 'text-red-500'
              }`}
              style={{ 
                transform: `scale(${heartScale})`,
                filter: 'drop-shadow(0 0 10px rgba(239, 68, 68, 0.5))'
              }}
              fill="currentColor"
            />
            
            {/* BPM Display with Zone */}
            <div className="mt-6 text-center">
              <p className={`text-6xl font-bold ${isVTEpisode ? 'text-red-600 animate-pulse' : 'text-gray-900'}`}>
                {currentBPM}
              </p>
              <p className="text-xl text-gray-600 mt-2">BPM</p>
              
              {/* Heart Rate Zone Badge */}
              {age && !isVTEpisode && (
                <div className={`mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full ${zoneConfig.bgColor}`}>
                  <span className="text-2xl">{zoneConfig.icon}</span>
                  <div className="text-left">
                    <p className={`text-sm font-bold ${zoneConfig.textColor}`}>{zoneConfig.label} Zone</p>
                    <p className="text-xs text-gray-600">{zoneConfig.description}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Heart Rate Zone Visualization */}
          {age && !isVTEpisode && (
            <div className="mb-6 p-4 bg-white rounded-lg border-2 border-gray-200">
              <p className="text-sm font-semibold text-gray-900 mb-3">Heart Rate Zones</p>
              <div className="space-y-2">
                {['resting', 'warmup', 'fatburn', 'cardio', 'peak', 'maximum'].map(zone => {
                  const config = getZoneConfig(zone);
                  const isActive = currentZone === zone;
                  return (
                    <div key={zone} className={`flex items-center gap-2 p-2 rounded ${isActive ? config.bgColor : ''}`}>
                      <div className={`h-3 flex-1 rounded-full bg-gradient-to-r ${config.color} ${isActive ? 'ring-2 ring-offset-2' : 'opacity-40'}`}></div>
                      <span className="text-xs">{config.icon}</span>
                      <span className={`text-xs font-medium ${isActive ? config.textColor : 'text-gray-500'}`}>
                        {config.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Vital Signs Grid */}
          {latestVital && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              {latestVital.blood_pressure_systolic && (
                <div className="text-center p-3 bg-white rounded-lg">
                  <p className="text-xs text-gray-600">Blood Pressure</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {latestVital.blood_pressure_systolic}/{latestVital.blood_pressure_diastolic}
                  </p>
                </div>
              )}
              {latestVital.oxygen_saturation && (
                <div className="text-center p-3 bg-white rounded-lg">
                  <p className="text-xs text-gray-600">SpO2</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {latestVital.oxygen_saturation}%
                  </p>
                </div>
              )}
              <div className="text-center p-3 bg-white rounded-lg">
                <p className="text-xs text-gray-600">Status</p>
                <Badge variant={isVTEpisode ? "destructive" : "success"}>
                  {isVTEpisode ? "VT Episode" : "Normal"}
                </Badge>
              </div>
              <div className="text-center p-3 bg-white rounded-lg">
                <p className="text-xs text-gray-600">Severity</p>
                <p className="text-sm font-semibold capitalize">
                  {latestVital.episode_severity || 'Normal'}
                </p>
              </div>
            </div>
          )}

          {/* VT Warning */}
          {isVTEpisode && (
            <div className="mt-4 p-4 bg-red-100 border-2 border-red-500 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-700" />
                <p className="font-semibold text-red-900">Ventricular Tachycardia Detected</p>
              </div>
              <p className="text-sm text-red-800 mt-2">
                {patientName} is experiencing a VT episode. Monitor closely and be prepared to assist.
              </p>
            </div>
          )}

          {/* Audio Info */}
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-900 font-medium flex items-center gap-2">
              <Headphones className="w-4 h-4" />
              Heartbeat Audio + Zone Tracking
            </p>
            <p className="text-xs text-blue-700 mt-2">
              {isAudioPlaying 
                ? "You're hearing the actual heartbeat rhythm with real-time heart rate zone monitoring."
                : "Enable audio to hear heartbeat in real-time. Zones help understand activity intensity."
              }
            </p>
          </div>

          {/* Info Note */}
          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              {vitals && vitals.length > 0 
                ? `Last updated: ${new Date(latestVital.recorded_at).toLocaleString()}`
                : "Awaiting wearable connection (Rook)"
              }
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}