import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Video, 
  Calendar, 
  Clock, 
  User, 
  Phone,
  Heart,
  Shield,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Plus
} from "lucide-react";
import { format, isAfter, isBefore, parseISO, addMinutes } from 'date-fns';

import ConsultationScheduler from "../components/telehealth/ConsultationScheduler";
import VideoCallRoom from "../components/telehealth/VideoCallRoom";
import ConsultationHistory from "../components/telehealth/ConsultationHistory";
import SecureMessaging from "../components/telehealth/SecureMessaging";
import PrescriptionManager from "../components/telehealth/PrescriptionManager";

export default function TelehealthPage() {
  const [consultations, setConsultations] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [showScheduler, setShowScheduler] = useState(false);
  const [activeCall, setActiveCall] = useState(null);
  const [activeConsultation, setActiveConsultation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTelehealthData();
    const interval = setInterval(checkForUpcomingCalls, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  const loadTelehealthData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const [consultsData, profileData] = await Promise.all([
        base44.entities.TelehealthConsultation.filter({ 
          patient_email: user.email 
        }),
        base44.entities.MedicalProfile.filter({ created_by: user.email })
      ]);

      setConsultations(consultsData.sort((a, b) => 
        new Date(b.scheduled_time || b.created_date) - new Date(a.scheduled_time || a.created_date)
      ));
      setProfile(profileData[0] || null);
    } catch (error) {
      console.error("Error loading telehealth data:", error);
    }
    setIsLoading(false);
  };

  const checkForUpcomingCalls = () => {
    const now = new Date();
    const upcoming = consultations.find(c => {
      if (c.status !== 'scheduled') return false;
      const scheduledTime = parseISO(c.scheduled_time);
      const joinWindow = addMinutes(scheduledTime, -5); // Can join 5 min early
      return isAfter(now, joinWindow) && isBefore(now, addMinutes(scheduledTime, 30));
    });

    if (upcoming) {
      // Show notification or auto-open
      console.log("Upcoming call:", upcoming);
    }
  };

  const handleRequestConsultation = async (consultationData) => {
    try {
      // Generate unique room name
      const roomName = `soro-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      await base44.entities.TelehealthConsultation.create({
        ...consultationData,
        patient_email: currentUser.email,
        patient_name: profile?.full_name || currentUser.full_name,
        room_name: roomName,
        status: consultationData.is_emergency ? 'requested' : 'scheduled',
        medical_context: {
          recent_vt_episode: false,
          current_symptoms: [],
          vital_signs_shared: false
        }
      });

      // Send notification to provider
      if (consultationData.provider_email) {
        await base44.integrations.Core.SendEmail({
          to: consultationData.provider_email,
          subject: `${consultationData.is_emergency ? '🚨 EMERGENCY' : '📅'} Telehealth Consultation Request - ${profile?.full_name}`,
          body: `
Telehealth Consultation Request

Patient: ${profile?.full_name}
Type: ${consultationData.consultation_type}
${consultationData.is_emergency ? '⚠️ EMERGENCY CONSULTATION' : ''}

Scheduled: ${format(new Date(consultationData.scheduled_time), 'EEEE, MMMM d, yyyy @ h:mm a')}

Reason: ${consultationData.reason}

${profile?.cardiac_history?.vt_episodes ? '⚡ High-risk cardiac patient with VT history' : ''}

To join: Log into Soro Medical Core Telehealth portal

Time: ${new Date().toLocaleString()}
          `
        });
      }

      setShowScheduler(false);
      loadTelehealthData();
    } catch (error) {
      console.error("Error requesting consultation:", error);
    }
  };

  const handleJoinCall = (consultation) => {
    setActiveCall(consultation);
  };

  const handleEndCall = async () => {
    if (activeCall) {
      try {
        await base44.entities.TelehealthConsultation.update(activeCall.id, {
          status: 'completed',
          ended_at: new Date().toISOString(),
          duration_minutes: Math.floor((new Date() - new Date(activeCall.started_at || activeCall.scheduled_time)) / 60000)
        });
      } catch (error) {
        console.error("Error ending call:", error);
      }
    }
    setActiveCall(null);
    loadTelehealthData();
  };

  const getUpcomingConsultations = () => {
    const now = new Date();
    return consultations.filter(c => 
      c.status === 'scheduled' && 
      c.scheduled_time && 
      isAfter(parseISO(c.scheduled_time), now)
    ).slice(0, 3);
  };

  const getRecentConsultations = () => {
    return consultations.filter(c => 
      c.status === 'completed'
    ).slice(0, 5);
  };

  const canJoinCall = (consultation) => {
    if (!consultation.scheduled_time) return false;
    const now = new Date();
    const scheduledTime = parseISO(consultation.scheduled_time);
    const joinWindow = addMinutes(scheduledTime, -5);
    const endWindow = addMinutes(scheduledTime, 30);
    return isAfter(now, joinWindow) && isBefore(now, endWindow);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <Video className="w-12 h-12 text-blue-600 animate-pulse" />
      </div>
    );
  }

  // Active Video Call View
  if (activeCall) {
    return (
      <VideoCallRoom 
        consultation={activeCall}
        profile={profile}
        onEndCall={handleEndCall}
      />
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-blue-900">Telehealth</h1>
            <p className="text-gray-600 mt-1">
              Secure video consultations with healthcare providers
            </p>
          </div>
          <Button 
            onClick={() => setShowScheduler(!showScheduler)}
            className="soro-gradient text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <Plus className="w-4 h-4 mr-2" />
            Request Consultation
          </Button>
        </div>

        {/* HIPAA Compliance Notice */}
        <Alert className="bg-blue-50 border-blue-200">
          <Shield className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-900">
            <strong>HIPAA-Compliant & Secure:</strong> All video consultations are encrypted end-to-end and comply with healthcare privacy standards. Your medical information is protected.
          </AlertDescription>
        </Alert>

        {/* Scheduler */}
        {showScheduler && (
          <ConsultationScheduler
            profile={profile}
            onSubmit={handleRequestConsultation}
            onCancel={() => setShowScheduler(false)}
          />
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Upcoming Consultations */}
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-blue-600" />
                  Upcoming Consultations
                </CardTitle>
              </CardHeader>
              <CardContent>
                {getUpcomingConsultations().length > 0 ? (
                  <div className="space-y-4">
                    {getUpcomingConsultations().map(consultation => (
                      <div 
                        key={consultation.id}
                        className="p-4 rounded-lg border-2 border-blue-200 bg-blue-50 space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold text-gray-900 text-lg">
                                {consultation.provider_name}
                              </h3>
                              <Badge variant="outline" className="capitalize">
                                {consultation.provider_type}
                              </Badge>
                              {consultation.is_emergency && (
                                <Badge variant="destructive">Emergency</Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-700 mb-2">{consultation.reason}</p>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {format(parseISO(consultation.scheduled_time), 'MMM d, yyyy')}
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {format(parseISO(consultation.scheduled_time), 'h:mm a')}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                         {canJoinCall(consultation) ? (
                           <Button
                             onClick={() => handleJoinCall(consultation)}
                             className="bg-green-600 hover:bg-green-700 text-white"
                           >
                             <Video className="w-4 h-4 mr-2" />
                             Join Video
                           </Button>
                         ) : (
                           <Button disabled variant="outline">
                             <Clock className="w-4 h-4 mr-2" />
                             Starts Soon
                           </Button>
                         )}
                         <Button
                           onClick={() => setActiveConsultation(consultation)}
                           variant="outline"
                         >
                           <MessageSquare className="w-4 h-4 mr-2" />
                           Message
                         </Button>
                        </div>

                        {canJoinCall(consultation) && (
                          <Alert className="bg-green-50 border-green-200">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <AlertDescription className="text-green-800 text-sm">
                              Your consultation is ready! You can join now.
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Calendar className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                    <p>No upcoming consultations</p>
                    <p className="text-sm mt-1">Request a consultation to get started</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Consultation History */}
            <ConsultationHistory consultations={getRecentConsultations()} />

            {/* Secure Messaging & Prescriptions for Selected Consultation */}
            {activeConsultation && (
              <>
                <SecureMessaging 
                  consultationId={activeConsultation.id}
                  currentUser={currentUser}
                  profile={profile}
                />
                <PrescriptionManager 
                  consultationId={activeConsultation.id}
                  currentUser={currentUser}
                />
              </>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card className="soro-card shadow-lg border-red-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                  Emergency Consultation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-gray-700">
                  Need immediate medical advice? Request an emergency video consultation.
                </p>
                <Button
                  onClick={() => {
                    setShowScheduler(true);
                    // Auto-fill emergency type
                  }}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  <Video className="w-4 h-4 mr-2" />
                  Request Emergency Call
                </Button>
                <Button
                  onClick={() => setActiveCall({
                    id: 'demo',
                    provider_name: 'Dr. Demo Provider',
                    provider_type: 'specialist',
                    reason: 'Demo Video Call',
                    scheduled_time: new Date().toISOString(),
                    room_name: 'demo-room'
                  })}
                  variant="outline"
                  className="w-full"
                >
                  <Video className="w-4 h-4 mr-2" />
                  Test Video Interface
                </Button>
                <p className="text-xs text-gray-600">
                  For life-threatening emergencies, call 000 immediately
                </p>
              </CardContent>
            </Card>

            {/* Platform Info */}
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-600" />
                  Secure & Private
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-gray-700">
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                  <p>End-to-end encrypted video calls</p>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                  <p>HIPAA-compliant platform</p>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                  <p>Medical context auto-shared</p>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                  <p>Works on all devices</p>
                </div>
              </CardContent>
            </Card>

            {/* Stats */}
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <CardTitle className="text-sm">Consultation Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total Consultations</span>
                  <Badge variant="outline">{consultations.length}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Completed</span>
                  <Badge variant="success">
                    {consultations.filter(c => c.status === 'completed').length}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Upcoming</span>
                  <Badge className="bg-blue-600 text-white">
                    {getUpcomingConsultations().length}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}