import React, { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { createTwilioRoom } from "@/functions/createTwilioRoom";
import { getTwilioToken } from "@/functions/getTwilioToken";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Phone, 
  Video, 
  VideoOff, 
  Mic, 
  MicOff,
  Monitor,
  MessageSquare,
  Heart,
  AlertTriangle,
  Clock,
  Loader2,
  FileText,
  QrCode
} from "lucide-react";
import ProviderPanel from "./ProviderPanel";

export default function VideoCallRoom({ consultation, profile, onEndCall }) {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [showMedicalInfo, setShowMedicalInfo] = useState(true);
  const [showProviderPanel, setShowProviderPanel] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState(null);
  const [isConnecting, setIsConnecting] = useState(true);
  const [connectionError, setConnectionError] = useState(null);
  const [twilioRoom, setTwilioRoom] = useState(null);
  const [localParticipant, setLocalParticipant] = useState(null);
  const [remoteParticipants, setRemoteParticipants] = useState([]);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    let durationInterval;
    
    const initializeTwilioCall = async () => {
      try {
        setIsConnecting(true);
        
        // Import Twilio Video SDK dynamically
        const TwilioVideo = await import('https://cdn.jsdelivr.net/npm/twilio-video@2.27.0/+esm');

        // Create or join Twilio room
        let accessToken;
        
        if (!consultation.room_url || consultation.platform !== 'twilio') {
          // Create new Twilio room
          const response = await createTwilioRoom({
            consultationId: consultation.id,
            roomName: consultation.room_name
          });
          
          if (response.data.success) {
            accessToken = response.data.accessToken;
          } else {
            throw new Error('Failed to create Twilio room');
          }
        } else {
          // Get token for existing room
          const response = await getTwilioToken({
            roomName: consultation.room_name
          });
          
          if (response.data.success) {
            accessToken = response.data.accessToken;
          } else {
            throw new Error('Failed to get access token');
          }
        }

        // Connect to Twilio Video room
        const room = await TwilioVideo.connect(accessToken, {
          name: consultation.room_name,
          audio: true,
          video: { width: 1280, height: 720 }
        });

        setTwilioRoom(room);
        setLocalParticipant(room.localParticipant);

        // Attach local video
        room.localParticipant.videoTracks.forEach(publication => {
          if (localVideoRef.current && publication.track) {
            const videoElement = publication.track.attach();
            videoElement.style.width = '100%';
            videoElement.style.height = '100%';
            videoElement.style.objectFit = 'cover';
            localVideoRef.current.innerHTML = '';
            localVideoRef.current.appendChild(videoElement);
          }
        });

        // Handle remote participants
        room.participants.forEach(participant => {
          participantConnected(participant);
        });

        room.on('participantConnected', participantConnected);
        room.on('participantDisconnected', participantDisconnected);

        // Notify that call has started
        await notifyCallStart();
        
        setIsConnecting(false);

        // Start call duration timer
        durationInterval = setInterval(() => {
          setCallDuration(prev => prev + 1);
        }, 1000);

      } catch (error) {
        console.error('Error initializing Twilio call:', error);
        setConnectionError(error.message);
        setIsConnecting(false);
      }
    };

    const participantConnected = (participant) => {
      setRemoteParticipants(prev => [...prev, participant]);

      participant.on('trackSubscribed', track => {
        if (track.kind === 'video' && remoteVideoRef.current) {
          const videoElement = track.attach();
          videoElement.style.width = '100%';
          videoElement.style.height = '100%';
          videoElement.style.objectFit = 'cover';
          remoteVideoRef.current.innerHTML = '';
          remoteVideoRef.current.appendChild(videoElement);
        }
      });

      participant.tracks.forEach(publication => {
        if (publication.isSubscribed && publication.track.kind === 'video') {
          if (remoteVideoRef.current) {
            const videoElement = publication.track.attach();
            videoElement.style.width = '100%';
            videoElement.style.height = '100%';
            videoElement.style.objectFit = 'cover';
            remoteVideoRef.current.innerHTML = '';
            remoteVideoRef.current.appendChild(videoElement);
          }
        }
      });
    };

    const participantDisconnected = (participant) => {
      setRemoteParticipants(prev => prev.filter(p => p.identity !== participant.identity));
    };

    initializeTwilioCall();

    return () => {
      if (durationInterval) clearInterval(durationInterval);
      if (twilioRoom) {
        twilioRoom.disconnect();
      }
    };
  }, []);

  const notifyCallStart = async () => {
    try {
      await base44.entities.TelehealthConsultation.update(consultation.id, {
        status: 'in_progress',
        started_at: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error updating call status:", error);
    }
  };

  const toggleMute = () => {
    if (twilioRoom && localParticipant) {
      localParticipant.audioTracks.forEach(publication => {
        if (isMuted) {
          publication.track.enable();
        } else {
          publication.track.disable();
        }
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (twilioRoom && localParticipant) {
      localParticipant.videoTracks.forEach(publication => {
        if (isVideoOff) {
          publication.track.enable();
        } else {
          publication.track.disable();
        }
      });
      setIsVideoOff(!isVideoOff);
    }
  };

  const handleEndCall = async () => {
    if (twilioRoom) {
      twilioRoom.disconnect();
    }
    onEndCall();
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const generateQRCode = async () => {
    try {
      const user = await base44.auth.me();
      const publicProfiles = await base44.entities.UserPublicProfile.filter({
        user_email: user.email
      });

      if (publicProfiles.length === 0) {
        alert('No emergency QR code found. Please generate one from the Emergency Mode page first.');
        return;
      }

      const publicProfile = publicProfiles[0];
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(
        `${window.location.origin}/emergency-qr/${publicProfile.public_id}`
      )}`;

      setQrCodeUrl(qrUrl);
      setShowQRCode(true);
    } catch (error) {
      console.error('Error generating QR code:', error);
      alert('Failed to generate QR code');
    }
  };

  if (connectionError) {
    return (
      <div className="fixed inset-0 bg-gray-900 z-50 flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Connection Error</h2>
            <p className="text-gray-600 mb-4">{connectionError}</p>
            <Button onClick={onEndCall} variant="outline">
              Return to Telehealth
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-900 z-50 flex flex-col">
      {/* Video Area */}
      <div className="flex-1 relative bg-black">
        {isConnecting ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-white">
              <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin" />
              <p className="text-lg">Connecting to video call...</p>
              <p className="text-sm text-gray-400 mt-2">Setting up secure HIPAA-compliant connection</p>
            </div>
          </div>
        ) : (
          <>
            {/* Remote Video (Main) */}
            <div ref={remoteVideoRef} className="w-full h-full bg-gray-800">
              {remoteParticipants.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-white">
                  <div className="text-center">
                    <Video className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">Waiting for healthcare provider to join...</p>
                  </div>
                </div>
              )}
            </div>

            {/* Local Video (Picture-in-Picture) */}
            <div className="absolute bottom-24 right-4 w-64 h-48 bg-gray-800 rounded-lg overflow-hidden shadow-2xl border-2 border-white">
              <div ref={localVideoRef} className="w-full h-full">
                {isVideoOff && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-700">
                    <VideoOff className="w-12 h-12 text-white opacity-50" />
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Overlay Controls */}
        <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/60 to-transparent">
          <div className="flex items-center justify-between text-white">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Video className="w-5 h-5" />
                Consultation with {consultation.provider_name}
              </h2>
              <p className="text-sm opacity-80">
                {consultation.provider_type} • {consultation.consultation_type}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant="destructive" className="animate-pulse flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-white" />
                LIVE
              </Badge>
              <div className="flex items-center gap-2 bg-black/40 px-3 py-1 rounded-full">
                <Clock className="w-4 h-4" />
                <span className="font-mono">{formatDuration(callDuration)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Medical Context Sidebar */}
        {showMedicalInfo && profile && (
          <div className="absolute top-20 right-4 w-80 max-h-[calc(100vh-200px)] overflow-y-auto">
            <Card className="bg-white/95 backdrop-blur-sm shadow-2xl">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-gray-900">Medical Context</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowMedicalInfo(false)}
                    className="h-6 w-6 p-0"
                  >
                    ×
                  </Button>
                </div>

                <Alert className="bg-red-50 border-red-200 p-3">
                  <Heart className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-900 text-xs">
                    <strong>Cardiac Patient</strong>
                    <p className="mt-1">
                      VT Episodes: {profile.cardiac_history?.vt_episodes || 'Unknown'}
                    </p>
                    {profile.cardiac_history?.pacemaker_defib?.has_device && (
                      <p className="mt-1">
                        ⚡ Has {profile.cardiac_history.pacemaker_defib.device_type}
                      </p>
                    )}
                  </AlertDescription>
                </Alert>

                <div className="text-sm space-y-2">
                  <div>
                    <p className="font-semibold text-gray-700">Blood Type:</p>
                    <p className="text-gray-900">{profile.blood_type}</p>
                  </div>
                  {profile.allergies?.length > 0 && (
                    <div>
                      <p className="font-semibold text-gray-700">Allergies:</p>
                      <p className="text-gray-900">{profile.allergies.join(', ')}</p>
                    </div>
                  )}
                  {profile.medical_conditions?.length > 0 && (
                    <div>
                      <p className="font-semibold text-gray-700">Conditions:</p>
                      <p className="text-gray-900">{profile.medical_conditions.join(', ')}</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 mt-2">
                  <Button
                    onClick={() => {
                      setShowMedicalInfo(false);
                      setShowProviderPanel(true);
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                  >
                    <FileText className="w-3 h-3 mr-1" />
                    Full Details
                  </Button>
                  <Button
                    onClick={generateQRCode}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs"
                  >
                    <QrCode className="w-3 h-3 mr-1" />
                    Show QR
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Provider Panel */}
        {showProviderPanel && (
          <div className="absolute top-20 right-4 w-[600px] max-h-[calc(100vh-200px)] overflow-y-auto">
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowProviderPanel(false)}
                className="absolute -top-2 -right-2 z-10 bg-white rounded-full shadow-lg h-8 w-8 p-0"
              >
                ×
              </Button>
              <ProviderPanel
                consultation={consultation}
                profile={profile}
                onUpdate={() => {}}
              />
            </div>
          </div>
        )}

        {/* QR Code Display with Patient Photo */}
        {showQRCode && qrCodeUrl && (
          <div className="absolute top-20 right-4 w-80">
            <Card className="bg-white/95 backdrop-blur-sm shadow-2xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-gray-900">Emergency QR Code</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowQRCode(false)}
                    className="h-6 w-6 p-0"
                  >
                    ×
                  </Button>
                </div>

                {/* Patient Photo ID */}
                {profile?.photo_url && (
                  <div className="mb-4 text-center">
                    <img 
                      src={profile.photo_url} 
                      alt={profile.full_name}
                      className="w-24 h-24 rounded-full mx-auto object-cover border-4 border-blue-500 shadow-lg"
                    />
                    <p className="font-bold text-gray-900 mt-2">{profile.full_name}</p>
                    <p className="text-xs text-gray-600">DOB: {profile.date_of_birth}</p>
                  </div>
                )}

                <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
                  <img src={qrCodeUrl} alt="Emergency QR Code" className="w-full" />
                </div>
                <p className="text-xs text-gray-600 mt-3 text-center">
                  Scan for complete medical history, medications, allergies & emergency contacts
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Bottom Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
          <div className="flex items-center justify-center gap-4">
            {/* Mute */}
            <Button
              onClick={toggleMute}
              size="lg"
              disabled={isConnecting}
              className={`rounded-full h-14 w-14 ${isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}
            >
              {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </Button>

            {/* Video Toggle */}
            <Button
              onClick={toggleVideo}
              size="lg"
              disabled={isConnecting}
              className={`rounded-full h-14 w-14 ${isVideoOff ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}
            >
              {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
            </Button>

            {/* End Call */}
            <Button
              onClick={handleEndCall}
              size="lg"
              className="rounded-full h-14 w-14 bg-red-600 hover:bg-red-700"
            >
              <Phone className="w-6 h-6 rotate-135" />
            </Button>

            {/* Medical Info / QR Code Toggle */}
            {!showMedicalInfo && !showProviderPanel && !showQRCode && (
              <Button
                onClick={() => setShowMedicalInfo(true)}
                size="lg"
                className="rounded-full h-14 w-14 bg-blue-600 hover:bg-blue-700"
              >
                <Heart className="w-6 h-6" />
              </Button>
            )}

            {!showProviderPanel && !showQRCode && showMedicalInfo && (
              <Button
                onClick={() => {
                  setShowMedicalInfo(false);
                  setShowProviderPanel(true);
                }}
                size="lg"
                className="rounded-full h-14 w-14 bg-purple-600 hover:bg-purple-700"
              >
                <FileText className="w-6 h-6" />
              </Button>
            )}

            {!showMedicalInfo && !showProviderPanel && !showQRCode && (
              <Button
                onClick={generateQRCode}
                size="lg"
                className="rounded-full h-14 w-14 bg-green-600 hover:bg-green-700"
              >
                <QrCode className="w-6 h-6" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Emergency Alert Notice */}
      {consultation.is_emergency && (
        <div className="bg-red-600 text-white px-6 py-2 text-center">
          <AlertTriangle className="w-4 h-4 inline mr-2" />
          <strong>Emergency Consultation</strong> - Provider has been notified of urgency
        </div>
      )}
    </div>
  );
}