import React, { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertTriangle,
  Heart,
  MapPin,
  Phone,
  Video,
  Activity,
  Clock,
  Users,
  CheckCircle,
  X,
  ExternalLink,
  Volume2,
  VolumeX,
  Maximize2,
  Bell,
  MessageSquare,
  Droplets,
  Thermometer,
  Wind,
  Pill,
  FileText,
  ChevronDown,
  ChevronUp,
  Send
} from "lucide-react";
import { format } from 'date-fns';

export default function EmergencyControlCenter() {
  const [activeEmergencies, setActiveEmergencies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [expandedEmergency, setExpandedEmergency] = useState(null);
  const [expandedVitals, setExpandedVitals] = useState({});
  const [messageText, setMessageText] = useState({});
  const pollInterval = useRef(null);
  const notificationSound = useRef(null);

  useEffect(() => {
    // Initialize notification sound
    notificationSound.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZVA0PVaXk7aVeGAg+luL1xnMpBSuByfDdk0QKHE+t5PSoWRYJRKDi9sJxKgY3kNXzy4IvBR1ouO7mnVkTDlWk5e+lYBoIPJni9sV0KAUufMvw3I1BCQZUL+PxqFgWCEOh4Pd8KAY2j9Tz00k=');
    
    loadActiveEmergencies();
    
    // Poll for updates every 5 seconds
    pollInterval.current = setInterval(loadActiveEmergencies, 5000);
    
    return () => {
      if (pollInterval.current) {
        clearInterval(pollInterval.current);
      }
    };
  }, []);

  const loadActiveEmergencies = async () => {
    try {
      const emergencies = await base44.entities.PatientEmergency.filter({
        is_active: true
      }, '-activated_at');

      // Check if new emergencies appeared
      if (emergencies.length > activeEmergencies.length) {
        playNotificationSound();
      }

      // Load additional data for each emergency
      const enrichedEmergencies = await Promise.all(emergencies.map(async (emergency) => {
        try {
          // Get latest vitals
          const vitals = await base44.asServiceRole.entities.VitalSign.filter(
            { created_by: emergency.patient_email },
            '-recorded_at',
            5
          );
          
          // Get medications
          const medications = await base44.asServiceRole.entities.Medication.filter(
            { created_by: emergency.patient_email, is_critical: true }
          );

          // Get recent black box events
          const events = await base44.asServiceRole.entities.BlackBoxEvent.filter(
            { created_by: emergency.patient_email },
            '-timestamp',
            3
          );

          return {
            ...emergency,
            vitals_history: vitals,
            critical_medications: medications,
            recent_events: events
          };
        } catch (err) {
          console.error("Error loading emergency details:", err);
          return emergency;
        }
      }));

      setActiveEmergencies(enrichedEmergencies);
    } catch (error) {
      console.error("Error loading emergencies:", error);
    }
    setIsLoading(false);
  };

  const playNotificationSound = () => {
    if (audioEnabled && notificationSound.current) {
      notificationSound.current.play().catch(e => console.log("Audio play failed:", e));
    }
    
    // Browser notification
    if (Notification.permission === "granted") {
      new Notification("🚨 EMERGENCY ALERT", {
        body: "A patient has triggered an emergency!",
        icon: "/emergency-icon.png",
        requireInteraction: true
      });
    }
  };

  const requestNotificationPermission = async () => {
    if (Notification.permission === "default") {
      await Notification.requestPermission();
    }
  };

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  const viewPatientVideo = (emergency) => {
    if (emergency.video_feed_url) {
      window.open(emergency.video_feed_url, '_blank', 'fullscreen=yes');
    } else {
      window.open(`/EmergencyVideo?patient=${emergency.patient_email}`, '_blank', 'fullscreen=yes');
    }
  };

  const callPatient = (emergency) => {
    const profile = emergency.medical_snapshot;
    if (confirm(`Call ${emergency.patient_name}?\n\nThis will attempt to call their registered phone number.`)) {
      // Get phone from medical snapshot or try to fetch
      alert("📞 Initiating call... (In production, this would dial the patient's phone)");
      // In production: window.location.href = `tel:${patientPhoneNumber}`;
    }
  };

  const call000 = (emergency) => {
    if (confirm(`Call 000 for ${emergency.patient_name}?`)) {
      base44.entities.PatientEmergency.update(emergency.id, {
        ambulance_called: true,
        ambulance_called_at: new Date().toISOString(),
        ambulance_called_by: "Control Center"
      });
      window.location.href = "tel:000";
    }
  };

  const sendMessage = async (emergencyId, patientName) => {
    const message = messageText[emergencyId];
    if (!message || !message.trim()) {
      alert("Please enter a message");
      return;
    }

    try {
      // Log message to response log
      const emergency = activeEmergencies.find(e => e.id === emergencyId);
      const updatedLog = [
        ...(emergency.response_log || []),
        {
          timestamp: new Date().toISOString(),
          responder_name: "Control Center",
          action: "message_sent",
          notes: message
        }
      ];

      await base44.entities.PatientEmergency.update(emergencyId, {
        response_log: updatedLog
      });

      alert(`✅ Message logged for ${patientName}`);
      setMessageText({ ...messageText, [emergencyId]: '' });
      loadActiveEmergencies();
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message");
    }
  };

  const deactivateEmergency = async (emergency) => {
    if (confirm(`Deactivate emergency for ${emergency.patient_name}?`)) {
      await base44.entities.PatientEmergency.update(emergency.id, {
        is_active: false,
        deactivated_at: new Date().toISOString()
      });
      loadActiveEmergencies();
    }
  };

  const openMap = (emergency) => {
    if (emergency.location_data?.latitude && emergency.location_data?.longitude) {
      const url = `https://www.google.com/maps?q=${emergency.location_data.latitude},${emergency.location_data.longitude}`;
      window.open(url, '_blank');
    }
  };

  const toggleVitalsExpansion = (emergencyId) => {
    setExpandedVitals({
      ...expandedVitals,
      [emergencyId]: !expandedVitals[emergencyId]
    });
  };

  const getPriorityColor = (priority) => {
    const colors = {
      critical: 'border-red-600 bg-red-50',
      high: 'border-orange-500 bg-orange-50',
      medium: 'border-yellow-500 bg-yellow-50',
      low: 'border-blue-500 bg-blue-50'
    };
    return colors[priority] || colors.high;
  };

  const getTimeSince = (timestamp) => {
    const seconds = Math.floor((new Date() - new Date(timestamp)) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m ago`;
  };

  const getVitalStatus = (vital, type) => {
    if (type === 'bp' && vital.blood_pressure_systolic) {
      const systolic = vital.blood_pressure_systolic;
      if (systolic > 180 || systolic < 90) return 'critical';
      if (systolic > 140 || systolic < 100) return 'warning';
      return 'normal';
    }
    if (type === 'spo2' && vital.oxygen_saturation) {
      if (vital.oxygen_saturation < 90) return 'critical';
      if (vital.oxygen_saturation < 95) return 'warning';
      return 'normal';
    }
    if (type === 'hr' && vital.heart_rate) {
      if (vital.heart_rate > 140 || vital.heart_rate < 50) return 'critical';
      if (vital.heart_rate > 100 || vital.heart_rate < 60) return 'warning';
      return 'normal';
    }
    return 'normal';
  };

  const getStatusColor = (status) => {
    const colors = {
      critical: 'text-red-600 bg-red-100',
      warning: 'text-orange-600 bg-orange-100',
      normal: 'text-green-600 bg-green-100'
    };
    return colors[status] || colors.normal;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
        <div className="text-center">
          <Activity className="w-12 h-12 mx-auto mb-4 text-red-600 animate-pulse" />
          <p className="text-white">Loading Emergency Control Center...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-red-600 flex items-center gap-3">
              <AlertTriangle className="w-8 h-8" />
              Emergency Control Center
            </h1>
            <p className="text-gray-400 mt-1">Real-time monitoring of all patient emergencies</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setAudioEnabled(!audioEnabled)}
              className={audioEnabled ? "border-green-500" : "border-gray-500"}
            >
              {audioEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 mr-2 text-green-600" />
                  Alerts On
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 mr-2 text-gray-600" />
                  Alerts Off
                </>
              )}
            </Button>
            <Badge className="bg-red-600 text-white text-lg px-4 py-2">
              {activeEmergencies.length} Active
            </Badge>
          </div>
        </div>

        {/* No Active Emergencies */}
        {activeEmergencies.length === 0 && (
          <Card className="soro-card shadow-lg">
            <CardContent className="p-12 text-center">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
              <h3 className="text-2xl font-bold text-white mb-2">All Clear</h3>
              <p className="text-gray-400">No active emergencies. System monitoring normally.</p>
              <p className="text-sm text-gray-500 mt-4">
                Last checked: {format(new Date(), 'h:mm:ss a')}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Active Emergencies Grid */}
        <div className="grid grid-cols-1 gap-6">
          {activeEmergencies.map((emergency) => {
            const latestVital = emergency.vitals_history?.[0];
            const isVitalsExpanded = expandedVitals[emergency.id];
            
            return (
              <Card 
                key={emergency.id}
                className={`shadow-2xl border-4 ${getPriorityColor(emergency.priority_level)} animate-pulse`}
              >
                <CardHeader className="border-b-2 pb-4">
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="w-6 h-6 text-red-600 animate-bounce" />
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">{emergency.patient_name}</h3>
                        <p className="text-sm text-gray-600 font-normal">
                          {emergency.emergency_type.replace('_', ' ').toUpperCase()}
                        </p>
                      </div>
                    </div>
                    <Badge className={`${emergency.priority_level === 'critical' ? 'bg-red-600' : 'bg-orange-600'} text-white`}>
                      {emergency.priority_level}
                    </Badge>
                  </CardTitle>
                </CardHeader>

                <CardContent className="pt-6 space-y-4">
                  {/* Time Elapsed */}
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg border-2 border-red-200">
                    <div className="flex items-center gap-2">
                      <Clock className="w-5 h-5 text-red-600" />
                      <span className="font-semibold text-gray-900">Time Elapsed:</span>
                    </div>
                    <span className="text-lg font-bold text-red-600">
                      {getTimeSince(emergency.activated_at)}
                    </span>
                  </div>

                  {/* COMPREHENSIVE VITAL SIGNS */}
                  {latestVital && (
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border-2 border-blue-300">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-gray-900 flex items-center gap-2">
                          <Activity className="w-5 h-5 text-blue-600" />
                          Live Vital Signs
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleVitalsExpansion(emergency.id)}
                        >
                          {isVitalsExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </Button>
                      </div>

                      {/* Primary Vitals Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                        {/* Heart Rate */}
                        <div className={`p-3 rounded-lg ${getStatusColor(getVitalStatus(latestVital, 'hr'))}`}>
                          <div className="flex items-center gap-2 mb-1">
                            <Heart className="w-4 h-4" fill="currentColor" />
                            <span className="text-xs font-medium">Heart Rate</span>
                          </div>
                          <p className="text-2xl font-bold">{latestVital.heart_rate}</p>
                          <p className="text-xs">BPM</p>
                        </div>

                        {/* Blood Pressure */}
                        {latestVital.blood_pressure_systolic && (
                          <div className={`p-3 rounded-lg ${getStatusColor(getVitalStatus(latestVital, 'bp'))}`}>
                            <div className="flex items-center gap-2 mb-1">
                              <Droplets className="w-4 h-4" />
                              <span className="text-xs font-medium">Blood Pressure</span>
                            </div>
                            <p className="text-2xl font-bold">
                              {latestVital.blood_pressure_systolic}/{latestVital.blood_pressure_diastolic}
                            </p>
                            <p className="text-xs">mmHg</p>
                          </div>
                        )}

                        {/* Oxygen Saturation */}
                        {latestVital.oxygen_saturation && (
                          <div className={`p-3 rounded-lg ${getStatusColor(getVitalStatus(latestVital, 'spo2'))}`}>
                            <div className="flex items-center gap-2 mb-1">
                              <Wind className="w-4 h-4" />
                              <span className="text-xs font-medium">SpO2</span>
                            </div>
                            <p className="text-2xl font-bold">{latestVital.oxygen_saturation}</p>
                            <p className="text-xs">%</p>
                          </div>
                        )}

                        {/* Status */}
                        <div className={`p-3 rounded-lg ${latestVital.is_vt_episode ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                          <div className="flex items-center gap-2 mb-1">
                            <Activity className="w-4 h-4" />
                            <span className="text-xs font-medium">Status</span>
                          </div>
                          <p className="text-lg font-bold">
                            {latestVital.is_vt_episode ? 'VT Episode' : 'Stable'}
                          </p>
                          <p className="text-xs">{format(new Date(latestVital.recorded_at), 'HH:mm:ss')}</p>
                        </div>
                      </div>

                      {/* Expanded Vitals History */}
                      {isVitalsExpanded && emergency.vitals_history && emergency.vitals_history.length > 1 && (
                        <div className="mt-3 p-3 bg-white rounded-lg border-2 border-gray-200">
                          <h5 className="font-bold text-gray-900 mb-2 text-sm">Vitals History (Last 5 readings)</h5>
                          <div className="space-y-2">
                            {emergency.vitals_history.slice(0, 5).map((vital, idx) => (
                              <div key={idx} className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">{format(new Date(vital.recorded_at), 'HH:mm:ss')}</span>
                                <div className="flex items-center gap-4">
                                  <span><Heart className="w-3 h-3 inline mr-1" />{vital.heart_rate} BPM</span>
                                  {vital.blood_pressure_systolic && (
                                    <span><Droplets className="w-3 h-3 inline mr-1" />{vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic}</span>
                                  )}
                                  {vital.oxygen_saturation && (
                                    <span><Wind className="w-3 h-3 inline mr-1" />{vital.oxygen_saturation}%</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <Button
                        onClick={() => viewPatientVideo(emergency)}
                        className="w-full mt-2 bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        <Video className="w-4 h-4 mr-2" />
                        Watch Live Heartbeat Video
                      </Button>
                    </div>
                  )}

                  {/* Location */}
                  {emergency.location_data && (
                    <div className="p-3 bg-white rounded-lg border-2 border-blue-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-5 h-5 text-blue-600" />
                          <div>
                            <p className="font-semibold text-gray-900">
                              {emergency.location_data.matched_location_name || 'Location Tracked'}
                            </p>
                            {emergency.location_data.location_accuracy && (
                              <p className="text-xs text-gray-600">
                                {emergency.location_data.location_accuracy.replace('_', ' ')}
                              </p>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openMap(emergency)}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Medical Snapshot */}
                  {emergency.medical_snapshot && (
                    <div className="p-3 bg-yellow-50 rounded-lg border-2 border-yellow-300">
                      <p className="font-bold text-gray-900 mb-2">⚠️ Critical Medical Info:</p>
                      <div className="space-y-1 text-sm">
                        {emergency.medical_snapshot.blood_type && (
                          <p className="text-gray-800">
                            <strong>Blood Type:</strong> {emergency.medical_snapshot.blood_type}
                          </p>
                        )}
                        {emergency.medical_snapshot.allergies?.length > 0 && (
                          <p className="text-gray-800">
                            <strong>Allergies:</strong> {emergency.medical_snapshot.allergies.join(', ')}
                          </p>
                        )}
                        {emergency.medical_snapshot.cardiac_device && (
                          <p className="text-gray-800">
                            <strong>Device:</strong> {emergency.medical_snapshot.cardiac_device}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Critical Medications */}
                  {emergency.critical_medications && emergency.critical_medications.length > 0 && (
                    <div className="p-3 bg-purple-50 rounded-lg border-2 border-purple-300">
                      <p className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                        <Pill className="w-4 h-4" />
                        Critical Medications:
                      </p>
                      <div className="space-y-1 text-sm">
                        {emergency.critical_medications.slice(0, 3).map((med, idx) => (
                          <p key={idx} className="text-gray-800">
                            • {med.medication_name} - {med.dosage}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recent Events */}
                  {emergency.recent_events && emergency.recent_events.length > 0 && (
                    <div className="p-3 bg-gray-50 rounded-lg border-2 border-gray-300">
                      <p className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Recent Events:
                      </p>
                      <div className="space-y-1 text-xs">
                        {emergency.recent_events.map((event, idx) => (
                          <p key={idx} className="text-gray-700">
                            • {format(new Date(event.timestamp), 'MMM d HH:mm')} - {event.event_type.replace('_', ' ')}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Message */}
                  <div className="p-3 bg-white rounded-lg border-2 border-gray-200">
                    <p className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Send Message to Log:
                    </p>
                    <div className="flex gap-2">
                      <Textarea
                        placeholder="Log message or note..."
                        value={messageText[emergency.id] || ''}
                        onChange={(e) => setMessageText({ ...messageText, [emergency.id]: e.target.value })}
                        className="flex-1"
                        rows={2}
                      />
                      <Button
                        onClick={() => sendMessage(emergency.id, emergency.patient_name)}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-4 border-t-2">
                    <Button
                      onClick={() => callPatient(emergency)}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Phone className="w-4 h-4 mr-2" />
                      Call Patient
                    </Button>

                    <Button
                      onClick={() => call000(emergency)}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      <Phone className="w-4 h-4 mr-2" />
                      Call 000
                    </Button>

                    <Button
                      onClick={() => viewPatientVideo(emergency)}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <Video className="w-4 h-4 mr-2" />
                      Video Feed
                    </Button>
                  </div>

                  <Button
                    onClick={() => deactivateEmergency(emergency)}
                    variant="outline"
                    className="w-full"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark as Resolved
                  </Button>

                  {/* Viewers */}
                  {emergency.hub_viewers?.length > 0 && (
                    <div className="pt-3 border-t">
                      <p className="text-xs text-gray-600 flex items-center gap-2">
                        <Users className="w-3 h-3" />
                        {emergency.hub_viewers.length} family member(s) viewing
                      </p>
                    </div>
                  )}

                  {/* Response Log */}
                  {emergency.response_log && emergency.response_log.length > 0 && (
                    <div className="pt-3 border-t">
                      <p className="text-xs font-bold text-gray-700 mb-2">Response Log:</p>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {emergency.response_log.slice(-5).reverse().map((log, idx) => (
                          <div key={idx} className="text-xs bg-gray-50 p-2 rounded">
                            <p className="font-semibold text-gray-900">
                              {format(new Date(log.timestamp), 'HH:mm:ss')} - {log.responder_name}
                            </p>
                            <p className="text-gray-700">{log.action}: {log.notes}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Instructions */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="text-white">How This Works</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300 space-y-2">
            <p>• When ANY patient triggers emergency on their phone, it appears here instantly</p>
            <p>• You'll hear an alert sound and see a browser notification</p>
            <p>• <strong>NEW:</strong> Full vital signs monitoring - heart rate, blood pressure, SpO2</p>
            <p>• <strong>NEW:</strong> Quick call buttons - call patient directly or dial 000</p>
            <p>• <strong>NEW:</strong> Message logging - send notes that appear in response timeline</p>
            <p>• Click "Video Feed" to see their live heartbeat video with lub-dub audio</p>
            <p>• Location shows GPS or WiFi-matched indoor position</p>
            <p>• Multiple emergencies can be handled simultaneously</p>
            <p>• All family members with hub access can see and respond</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}