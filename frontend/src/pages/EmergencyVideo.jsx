import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Heart, Pause, Play, Volume2 } from "lucide-react";

export default function EmergencyVideo() {
  const [profile, setProfile] = useState(null);
  const [currentBPM, setCurrentBPM] = useState(72);
  const [isVTEpisode, setIsVTEpisode] = useState(false);
  const [heartScale, setHeartScale] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [timestamp, setTimestamp] = useState(new Date().toISOString());
  const [hasWarned140, setHasWarned140] = useState(false);
  const [hasWarned148, setHasWarned148] = useState(false);
  const [isStabilizing, setIsStabilizing] = useState(false);
  
  const audioContextRef = useRef(null);
  const heartbeatIntervalRef = useRef(null);
  const vitalsCheckIntervalRef = useRef(null);
  const previousBPMRef = useRef(72);

  useEffect(() => {
    loadProfileAndQR();
    startVitalsMonitoring();
    
    return () => {
      if (vitalsCheckIntervalRef.current) {
        clearInterval(vitalsCheckIntervalRef.current);
      }
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
    };
  }, []);

  const loadProfileAndQR = async () => {
    try {
      const currentUser = await base44.auth.me();
      const profileData = await base44.entities.MedicalProfile.list();
      setProfile(profileData[0] || null);

      // Generate timestamped QR code
      const publicProfileRecords = await base44.entities.UserPublicProfile.filter({ 
        user_email: currentUser.email 
      });

      if (publicProfileRecords.length > 0) {
        const publicId = publicProfileRecords[0].public_id;
        const now = new Date().toISOString();
        const emergencyUrl = window.location.origin + `/EmergencyProfile?id=${publicId}&ts=${now}`;
        const encodedUrl = encodeURIComponent(emergencyUrl);
        setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodedUrl}`);
        setTimestamp(now);
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    }
  };

  const startVitalsMonitoring = () => {
    // Check for new vitals every 5 seconds
    vitalsCheckIntervalRef.current = setInterval(async () => {
      try {
        const vitals = await base44.entities.VitalSign.list('-recorded_at', 1);
        if (vitals.length > 0) {
          const latestVital = vitals[0];
          const newBPM = latestVital.heart_rate;
          
          // Check if heart rate is stabilizing
          if (previousBPMRef.current > 140 && newBPM < 120 && !isStabilizing) {
            setIsStabilizing(true);
            speakMessage("Heart rate stabilising");
            setTimeout(() => setIsStabilizing(false), 5000);
          }
          
          previousBPMRef.current = newBPM;
          setCurrentBPM(newBPM);
          setIsVTEpisode(latestVital.is_vt_episode || newBPM > 150);
        }
      } catch (error) {
        console.error("Error fetching vitals:", error);
      }
    }, 5000);
  };

  // Heartbeat visual and audio
  useEffect(() => {
    if (isPaused) return;

    const beatInterval = 60000 / currentBPM;
    
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
    }

    heartbeatIntervalRef.current = setInterval(() => {
      // Visual beat
      setHeartScale(1.3);
      setTimeout(() => setHeartScale(1), 150);
      
      // Audio beat (always play, volume based on BPM)
      playHeartbeatSound();
    }, beatInterval);

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
    };
  }, [currentBPM, isPaused]);

  // BPM threshold warnings
  useEffect(() => {
    if (currentBPM >= 148 && !hasWarned148) {
      setHasWarned148(true);
      speakMessage(`Please stand back from ${profile?.full_name || 'patient'}. Defibrillator imminent.`);
    } else if (currentBPM >= 140 && currentBPM < 148 && !hasWarned140) {
      setHasWarned140(true);
      speakMessage("Please ready yourself for possible defibrillation");
    }
    
    // Reset warnings when BPM drops
    if (currentBPM < 140) {
      setHasWarned140(false);
      setHasWarned148(false);
    }
  }, [currentBPM, hasWarned140, hasWarned148, profile]);

  const playHeartbeatSound = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      
      const audioContext = audioContextRef.current;
      const volume = currentBPM >= 140 ? 1.0 : 0.4; // Full volume at 140+
      
      // First beat (lub)
      const oscillator1 = audioContext.createOscillator();
      const gainNode1 = audioContext.createGain();
      
      oscillator1.connect(gainNode1);
      gainNode1.connect(audioContext.destination);
      
      oscillator1.frequency.value = isVTEpisode ? 140 : 80;
      oscillator1.type = 'sine';
      
      gainNode1.gain.setValueAtTime(volume * 0.4, audioContext.currentTime);
      gainNode1.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.08);
      
      oscillator1.start(audioContext.currentTime);
      oscillator1.stop(audioContext.currentTime + 0.08);
      
      // Second beat (dub) - delayed
      setTimeout(() => {
        const oscillator2 = audioContext.createOscillator();
        const gainNode2 = audioContext.createGain();
        
        oscillator2.connect(gainNode2);
        gainNode2.connect(audioContext.destination);
        
        oscillator2.frequency.value = isVTEpisode ? 120 : 60;
        oscillator2.type = 'sine';
        
        gainNode2.gain.setValueAtTime(volume * 0.35, audioContext.currentTime);
        gainNode2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.06);
        
        oscillator2.start(audioContext.currentTime);
        oscillator2.stop(audioContext.currentTime + 0.06);
      }, 80);
      
    } catch (e) {
      console.log("Audio playback error:", e);
    }
  };

  const speakMessage = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Cancel any ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      utterance.lang = 'en-AU';
      window.speechSynthesis.speak(utterance);
    }
  };

  const formatTimestamp = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString('en-AU', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex items-center justify-center overflow-hidden" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {!isPaused ? (
        // HEARTBEAT VIDEO MODE
        <div className="relative w-full h-full flex flex-col items-center justify-center">
          {/* Background gradient based on BPM */}
          <div 
            className={`absolute inset-0 transition-all duration-1000 ${
              isVTEpisode 
                ? 'bg-gradient-to-br from-red-900 via-red-800 to-black' 
                : currentBPM >= 140
                ? 'bg-gradient-to-br from-orange-900 via-red-900 to-black'
                : 'bg-gradient-to-br from-blue-900 via-purple-900 to-black'
            }`}
          />

          {/* Warning overlay for high BPM */}
          {currentBPM >= 140 && (
            <div className="absolute inset-0 bg-red-600 opacity-10 animate-pulse" />
          )}

          {/* Beating Heart */}
          <div className="relative z-10 flex flex-col items-center">
            <Heart 
              className={`w-96 h-96 transition-all duration-150 ${
                isVTEpisode ? 'text-red-500' : 'text-red-400'
              }`}
              style={{ 
                transform: `scale(${heartScale})`,
                filter: `drop-shadow(0 0 ${currentBPM >= 140 ? '60px' : '40px'} rgba(239, 68, 68, 0.8))`
              }}
              fill="currentColor"
            />
            
            {/* BPM Display */}
            <div className="mt-8 text-center">
              <p className={`text-9xl font-bold transition-all duration-300 ${
                isVTEpisode ? 'text-red-400 animate-pulse' : 'text-white'
              }`}>
                {currentBPM}
              </p>
              <p className="text-4xl text-white mt-2">BPM</p>
              
              {/* Status */}
              {isVTEpisode && (
                <p className="text-3xl text-red-400 font-bold mt-4 animate-pulse">
                  ⚡ VT EPISODE ⚡
                </p>
              )}
              
              {currentBPM >= 148 && (
                <p className="text-2xl text-yellow-400 font-bold mt-4 animate-pulse">
                  ⚠️ DEFIBRILLATOR IMMINENT
                </p>
              )}
              
              {currentBPM >= 140 && currentBPM < 148 && (
                <p className="text-2xl text-orange-400 font-bold mt-4 animate-pulse">
                  ⚠️ READY FOR DEFIBRILLATION
                </p>
              )}
              
              {isStabilizing && (
                <p className="text-2xl text-green-400 font-bold mt-4">
                  ✓ HEART RATE STABILISING
                </p>
              )}
            </div>

            {/* Audio indicator */}
            <div className="flex items-center gap-3 mt-8">
              <Volume2 className={`w-8 h-8 ${currentBPM >= 140 ? 'text-red-400 animate-pulse' : 'text-white'}`} />
              <span className="text-white text-xl">
                {currentBPM >= 140 ? 'FULL VOLUME ALERTS ACTIVE' : 'Background Monitoring'}
              </span>
            </div>
          </div>

          {/* Pause Button */}
          <div className="absolute bottom-12 left-1/2 transform -translate-x-1/2 z-20">
            <Button
              onClick={() => setIsPaused(true)}
              className="bg-white/20 backdrop-blur-lg hover:bg-white/30 text-white border-2 border-white/40 px-8 py-6 text-xl font-bold rounded-2xl shadow-2xl"
            >
              <Pause className="w-8 h-8 mr-3" />
              Pause for QR Code
            </Button>
          </div>

          {/* Timestamp overlay */}
          <div className="absolute top-8 right-8 bg-black/60 backdrop-blur-lg px-6 py-3 rounded-xl border-2 border-white/30">
            <p className="text-white text-sm font-mono">
              Emergency Activated: {formatTimestamp(timestamp)}
            </p>
          </div>

          {/* Patient name */}
          {profile && (
            <div className="absolute top-8 left-8 bg-black/60 backdrop-blur-lg px-6 py-3 rounded-xl border-2 border-white/30">
              <p className="text-white text-2xl font-bold">{profile.full_name}</p>
              <p className="text-gray-300 text-sm">Blood Type: {profile.blood_type || 'Unknown'}</p>
            </div>
          )}
        </div>
      ) : (
        // QR CODE + PHOTO MODE
        <div className="relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-black p-8">
          <div className="max-w-4xl w-full bg-white/10 backdrop-blur-2xl rounded-3xl p-12 border-4 border-white/30 shadow-2xl">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              {/* Patient Photo */}
              <div className="flex flex-col items-center">
                <div className="w-72 h-72 rounded-3xl overflow-hidden border-4 border-blue-400 shadow-2xl mb-6">
                  {profile?.photo_url ? (
                    <img 
                      src={profile.photo_url} 
                      alt={profile.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                      <Heart className="w-32 h-32 text-white" />
                    </div>
                  )}
                </div>
                
                <h2 className="text-4xl font-bold text-white mb-2">{profile?.full_name || 'Patient'}</h2>
                <p className="text-2xl text-blue-300">Blood Type: <strong>{profile?.blood_type || 'Unknown'}</strong></p>
                
                {/* Current vitals snapshot */}
                <div className="mt-6 bg-black/40 rounded-xl px-6 py-4 border-2 border-blue-400/40">
                  <p className="text-white text-xl">Current BPM: <strong className={currentBPM >= 140 ? 'text-red-400' : 'text-green-400'}>{currentBPM}</strong></p>
                  {isVTEpisode && (
                    <p className="text-red-400 font-bold text-lg mt-2">⚡ VT EPISODE ACTIVE</p>
                  )}
                </div>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center">
                <div className="bg-white p-6 rounded-2xl shadow-2xl mb-6">
                  {qrCodeUrl ? (
                    <img 
                      src={qrCodeUrl} 
                      alt="Emergency QR Code" 
                      className="w-80 h-80 object-contain"
                    />
                  ) : (
                    <div className="w-80 h-80 bg-gray-200 flex items-center justify-center">
                      <p className="text-gray-600">Loading QR Code...</p>
                    </div>
                  )}
                </div>
                
                <div className="bg-green-600/90 backdrop-blur-lg px-6 py-4 rounded-xl border-2 border-green-400 shadow-lg mb-4">
                  <p className="text-white font-bold text-center text-lg">
                    ✓ TIMESTAMPED DATA
                  </p>
                  <p className="text-white text-center text-sm mt-1">
                    {formatTimestamp(timestamp)}
                  </p>
                </div>

                <p className="text-white text-center text-lg max-w-md">
                  Scan this QR code for <strong>complete medical information</strong>. This code is timestamped with the most recent data.
                </p>
              </div>
            </div>

            {/* Resume Button */}
            <div className="mt-12 flex justify-center">
              <Button
                onClick={() => setIsPaused(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-12 py-6 text-2xl font-bold rounded-2xl shadow-2xl"
              >
                <Play className="w-8 h-8 mr-3" />
                Resume Heartbeat Monitor
              </Button>
            </div>

            {/* Emergency info */}
            <div className="mt-8 bg-red-600/20 backdrop-blur-lg border-2 border-red-400/40 rounded-xl p-6">
              <p className="text-white text-center font-semibold">
                🚨 <strong>FOR PARAMEDICS:</strong> This video syncs with live heart rate data from patient's wearable device. Audio warnings activate at 140+ BPM.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}