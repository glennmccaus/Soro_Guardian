import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuthorityGuard, CriticalAction } from "@/components/AuthorityGuard";
import { 
  Shield, 
  AlertTriangle, 
  Phone, 
  MapPin, 
  Heart,
  Video,
  Users,
  Clock,
  CheckCircle,
  QrCode,
  Activity
} from "lucide-react";
import { format, addHours } from "date-fns";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { toast } from "sonner";

export default function EmergencyMode() {
  const { enforceGuard } = useAuthorityGuard();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [emergencyExpiresAt, setEmergencyExpiresAt] = useState(null);
  const [location, setLocation] = useState(null);
  const [isActivating, setIsActivating] = useState(false);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [showTestVideoDialog, setShowTestVideoDialog] = useState(false);

  useEffect(() => {
    loadEmergencyData();
    checkEmergencyStatus();
  }, []);

  const loadEmergencyData = async () => {
    try {
      const [profileData, contactsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.EmergencyContact.filter({ is_primary: true })
      ]);
      setProfile(profileData[0] || null);
      setContacts(contactsData);
    } catch (error) {
      console.error("Error loading emergency data:", error);
    }
  };

  const checkEmergencyStatus = async () => {
    try {
      const currentUser = await base44.auth.me();
      const publicProfiles = await base44.entities.UserPublicProfile.filter({ 
        user_email: currentUser.email 
      });

      if (publicProfiles.length > 0) {
        const publicProfile = publicProfiles[0];
        if (publicProfile.emergency_activated && publicProfile.emergency_expires_at) {
          const expiryDate = new Date(publicProfile.emergency_expires_at);
          const now = new Date();
          
          if (expiryDate > now) {
            setIsEmergencyActive(true);
            setEmergencyExpiresAt(expiryDate);
          }
        }
      }
    } catch (error) {
      console.error("Error checking emergency status:", error);
    }
  };

  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          resolve(coords);
        },
        (error) => reject(error),
        { enableHighAccuracy: true }
      );
    });
  };

  const activateEmergency = async () => {
    if (!profile) {
      toast.error("Please complete your medical profile first!");
      navigate(createPageUrl("MedicalProfile"));
      return;
    }

    await enforceGuard(CriticalAction.EMERGENCY_TRIGGER, async () => {
      setIsActivating(true);

      try {
      const currentUser = await base44.auth.me();
      
      // Get current location
      let locationData = null;
      try {
        const coords = await getCurrentLocation();
        locationData = `${coords.latitude},${coords.longitude}`;
        setLocation(locationData);
      } catch (locError) {
        console.log("Could not get location:", locError);
      }

      // Activate emergency on public profile (24-hour window)
      const publicProfiles = await base44.entities.UserPublicProfile.filter({ 
        user_email: currentUser.email 
      });

      const expiryTime = addHours(new Date(), 24);

      if (publicProfiles.length > 0) {
        await base44.entities.UserPublicProfile.update(publicProfiles[0].id, {
          emergency_activated: true,
          emergency_activated_at: new Date().toISOString(),
          emergency_expires_at: expiryTime.toISOString()
        });
      }

      // Create black box event
      await base44.entities.BlackBoxEvent.create({
        event_type: 'manual_trigger',
        severity_level: 'critical',
        location: locationData,
        timestamp: new Date().toISOString(),
        notes: 'Emergency Mode activated by user',
        contacts_notified: contacts.map(c => c.id)
      });

      // Notify emergency contacts
      for (const contact of contacts) {
        await base44.integrations.Core.SendEmail({
          to: contact.email || contact.phone_number + '@sms.gateway',
          subject: '🚨 EMERGENCY ALERT - SORO Medical',
          body: `
🚨 MEDICAL EMERGENCY ACTIVATED

${profile.full_name} has activated EMERGENCY MODE in their Soro Medical app.

CRITICAL INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ CARDIAC PATIENT - HIGH RISK ⚠️

Blood Type: ${profile.blood_type || 'Unknown'}
Cardiac History: ${profile.cardiac_history?.heart_attacks || 0} heart attacks, ${profile.cardiac_history?.stents || 0} stents
VT Episodes: ${profile.cardiac_history?.vt_episodes || 'Unknown'}

${profile.cardiac_history?.pacemaker_defib?.has_device ? `
⚡ HAS PACEMAKER/DEFIBRILLATOR
Device: ${profile.cardiac_history.pacemaker_defib.device_type}
Manufacturer: ${profile.cardiac_history.pacemaker_defib.manufacturer}
Model: ${profile.cardiac_history.pacemaker_defib.model}
` : ''}

Allergies: ${profile.allergies?.join(', ') || 'None listed'}
Medical Conditions: ${profile.medical_conditions?.join(', ') || 'None listed'}

${locationData ? `Location: https://www.google.com/maps?q=${locationData}` : 'Location: Not available'}

Emergency Contact: ${contact.name} (${contact.relationship})
Phone: ${contact.phone_number}

Time: ${new Date().toLocaleString()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ IMMEDIATE ACTION REQUIRED
Emergency QR code is now ACTIVE for 24 hours for paramedics.
          `
        });
      }

        setIsEmergencyActive(true);
        setEmergencyExpiresAt(expiryTime);

        toast.success('Emergency activated! All contacts notified. QR code active for 24 hours.');

      } catch (error) {
        console.error("Error activating emergency:", error);
        toast.error("Failed to activate emergency. Please try again or call 000 directly.");
      }

      setIsActivating(false);
    });
  };

  const deactivateEmergency = async () => {
    try {
      const currentUser = await base44.auth.me();
      const publicProfiles = await base44.entities.UserPublicProfile.filter({ 
        user_email: currentUser.email 
      });
      if (publicProfiles.length > 0) {
        await base44.entities.UserPublicProfile.update(publicProfiles[0].id, {
          emergency_activated: false,
          emergency_activated_at: null,
          emergency_expires_at: null
        });
      }
      setIsEmergencyActive(false);
      setEmergencyExpiresAt(null);
      toast.success('Emergency mode deactivated. QR code is now anonymous again.');
    } catch (error) {
      console.error("Error deactivating emergency:", error);
      toast.error("Failed to deactivate. Please try again.");
    }
  };

  const launchEmergencyVideo = () => {
    // Open in new window/tab for full-screen emergency video
    window.open(createPageUrl("EmergencyVideo"), '_blank', 'fullscreen=yes');
  };

  const testEmergencyVideo = () => {
    setShowTestVideoDialog(true);
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            <Shield className="w-12 h-12 text-red-600" />
            <h1 className="text-4xl font-bold text-red-600">Emergency Mode</h1>
          </div>
          {isEmergencyActive ? (
            <Badge className="bg-red-600 text-white text-lg px-6 py-2 animate-pulse">
              🚨 EMERGENCY ACTIVE
            </Badge>
          ) : (
            <p className="text-gray-400 text-lg">Activate when you need immediate medical assistance</p>
          )}
        </div>

        {/* Emergency Status */}
        {isEmergencyActive && (
          <Card className="soro-card shadow-2xl border-4 border-red-500">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-6 h-6 text-red-600" />
                    <div>
                      <p className="font-bold text-red-900 text-lg">Emergency Contacts Notified</p>
                      <p className="text-red-700 text-sm">{contacts.length} people have been alerted</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <QrCode className="w-6 h-6 text-green-600" />
                    <div>
                      <p className="font-bold text-green-900 text-lg">QR Code Active</p>
                      <p className="text-green-700 text-sm">Medical info accessible for 24 hours</p>
                    </div>
                  </div>
                </div>

                {emergencyExpiresAt && (
                  <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Clock className="w-6 h-6 text-blue-600" />
                      <div>
                        <p className="font-bold text-blue-900 text-lg">Expires At</p>
                        <p className="text-blue-700 text-sm">
                          {format(emergencyExpiresAt, 'PPP p')}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <Button
                  onClick={() => setShowDeactivateDialog(true)}
                  variant="outline"
                  className="w-full mt-4"
                >
                  Deactivate Emergency Mode
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* EMERGENCY QR CODE + NEAREST HOSPITALS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="soro-card shadow-xl border-2 border-green-500 cursor-pointer hover:border-green-400 transition-all" onClick={() => navigate(createPageUrl("EmergencyQRView"))}>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(34,197,94,0.2)', border: '2px solid rgb(34,197,94)' }}>
                <QrCode className="w-7 h-7 text-green-400" />
              </div>
              <div>
                <p className="font-bold text-white text-lg">Emergency QR Code</p>
                <p className="text-gray-400 text-sm">Show medical info to paramedics instantly</p>
                {isEmergencyActive && <Badge className="mt-1 bg-green-600 text-white text-xs">Active</Badge>}
              </div>
            </CardContent>
          </Card>

          <Card className="soro-card shadow-xl border-2 border-blue-500 cursor-pointer hover:border-blue-400 transition-all" onClick={() => navigate(createPageUrl("HospitalFinder"))}>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(59,130,246,0.2)', border: '2px solid rgb(59,130,246)' }}>
                <MapPin className="w-7 h-7 text-blue-400" />
              </div>
              <div>
                <p className="font-bold text-white text-lg">Nearest Hospitals</p>
                <p className="text-gray-400 text-sm">Find emergency departments near you</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* EMERGENCY VIDEO LAUNCHER */}
        <Card className="soro-card shadow-2xl border-4 border-purple-500">
          <CardHeader className="bg-gradient-to-r from-purple-600 to-pink-600">
            <CardTitle className="flex items-center gap-3 text-white text-2xl">
              <Video className="w-8 h-8" />
              Emergency Video - Live Heartbeat Monitor
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <Alert className="bg-purple-50 border-purple-200">
              <Activity className="h-5 w-5 text-purple-600" />
              <AlertDescription className="text-purple-900">
                <strong>For Paramedics:</strong> This video shows your LIVE heartbeat synced to your wearable device.
                The heartbeat audio alerts paramedics to your phone location. VT episodes trigger automatic warnings at 140+ BPM.
              </AlertDescription>
            </Alert>

            <div className="bg-white rounded-lg p-6 border-2 border-purple-200">
              <h3 className="font-bold text-gray-900 text-lg mb-3">What This Does:</h3>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start gap-2">
                  <Heart className="w-5 h-5 text-red-500 mt-0.5" />
                  <span><strong>Real-time heartbeat</strong> synced to your Apple Watch/Samsung Health</span>
                </li>
                <li className="flex items-start gap-2">
                  <Activity className="w-5 h-5 text-blue-500 mt-0.5" />
                  <span><strong>Audible lub-dub sound</strong> alerts paramedics to your phone location</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-500 mt-0.5" />
                  <span><strong>Auto voice warnings at 140 BPM:</strong> "Ready for defibrillation"</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
                  <span><strong>Critical warning at 148 BPM:</strong> "Stand back, defibrillator imminent"</span>
                </li>
                <li className="flex items-start gap-2">
                  <QrCode className="w-5 h-5 text-green-500 mt-0.5" />
                  <span><strong>Pause for QR code</strong> showing timestamped medical info + your photo</span>
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Button
                onClick={testEmergencyVideo}
                variant="outline"
                className="w-full h-16 text-lg font-bold border-2 border-blue-500 text-blue-700 hover:bg-blue-50"
              >
                <Video className="w-6 h-6 mr-2" />
                🧪 Test Video (Safe Mode)
              </Button>

              <Button
                onClick={isEmergencyActive ? launchEmergencyVideo : activateEmergency} // Changed to activateEmergency if not active
                className="w-full h-16 text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-2xl"
              >
                <Video className="w-6 h-6 mr-2" />
                {isEmergencyActive ? '📹 Launch Video (Live)' : '🚨 Launch + Activate Emergency'}
              </Button>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
              <p className="text-sm text-blue-900">
                <strong>🧪 Test Mode:</strong> Opens video without notifying anyone. Perfect for practicing, showing family, or testing your setup.
              </p>
              <p className="text-sm text-blue-900 mt-2">
                <strong>🚨 Live Mode:</strong> {isEmergencyActive 
                  ? "Emergency is active - QR code contains your medical data." 
                  : "Will activate emergency, notify contacts, and activate QR code for 24 hours."}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Main Emergency Activation */}
        {!isEmergencyActive && (
          <Card className="soro-card shadow-2xl border-4 border-red-500">
            <CardHeader className="bg-red-600 text-white">
              <CardTitle className="text-2xl">Activate Emergency Protocol</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <Alert className="bg-red-50 border-red-200">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <AlertDescription className="text-red-900">
                  <strong>This will:</strong>
                  <ul className="mt-2 space-y-1 ml-4">
                    <li>• Immediately notify all your emergency contacts via email</li>
                    <li>• Share your current location</li>
                    <li>• Activate your QR code with full medical details for 24 hours</li>
                    <li>• Log this as a critical emergency event</li>
                  </ul>
                </AlertDescription>
              </Alert>

              <div className="bg-white rounded-lg p-6 border-2 border-gray-200">
                <h3 className="font-bold text-gray-900 text-lg mb-3">Emergency Contacts ({contacts.length})</h3>
                {contacts.length > 0 ? (
                  <div className="space-y-2">
                    {contacts.map(contact => (
                      <div key={contact.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-semibold text-gray-900">{contact.name}</p>
                          <p className="text-sm text-gray-600">{contact.relationship}</p>
                        </div>
                        <Badge className="bg-green-100 text-green-800">Will be notified</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">No emergency contacts set up.</p>
                )}
              </div>

              <Button
                onClick={activateEmergency}
                disabled={isActivating || !profile || contacts.length === 0}
                className="w-full h-20 text-2xl font-bold soro-btn-emergency text-white shadow-2xl"
              >
                {isActivating ? (
                  <>
                    <Activity className="w-8 h-8 mr-3 animate-spin" />
                    Activating Emergency...
                  </>
                ) : (
                  <>
                    <Shield className="w-8 h-8 mr-3" />
                    Activate Emergency Mode
                  </>
                )}
              </Button>

              {(!profile || contacts.length === 0) && (
                <Alert className="bg-orange-50 border-orange-200">
                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                  <AlertDescription className="text-orange-900">
                    {!profile && "Complete your medical profile first. "}
                    {contacts.length === 0 && "Add at least one emergency contact. "}
                    <a href={createPageUrl("MedicalProfile")} className="underline font-semibold">
                      Set up now →
                    </a>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {/* Call 000 */}
        <Card className="soro-card shadow-2xl border-4 border-red-700">
          <CardContent className="p-8 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">
              Need Immediate Help?
            </h2>
            <Button
              onClick={() => window.location.href = "tel:000"}
              className="w-full h-24 text-3xl font-bold soro-btn-emergency text-white shadow-2xl"
            >
              <Phone className="w-10 h-10 mr-3" />
              Call 000 Emergency
            </Button>
            <p className="text-gray-400 mt-4">
              For life-threatening emergencies, always call 000 first
            </p>
          </CardContent>
        </Card>

        {/* Security Info */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Shield className="w-5 h-5 text-green-500" />
              Privacy & Security
            </CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300 space-y-2">
            <p>🔒 <strong>Your QR code is anonymous</strong> until you activate emergency mode</p>
            <p>⏰ <strong>24-hour window:</strong> Medical details visible for 24 hours after activation</p>
            <p>🔐 <strong>Auto-secure:</strong> QR code returns to anonymous mode after 24 hours</p>
            <p>👁️ <strong>You control access:</strong> Deactivate anytime to make QR anonymous immediately</p>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={showDeactivateDialog}
        onOpenChange={setShowDeactivateDialog}
        title="Deactivate Emergency Mode?"
        description="This will make your QR code anonymous again. Emergency contacts will no longer have active access to your medical info."
        confirmLabel="Deactivate"
        destructive
        onConfirm={deactivateEmergency}
      />

      <ConfirmDialog
        open={showTestVideoDialog}
        onOpenChange={setShowTestVideoDialog}
        title="📺 Test Mode"
        description="This will open the emergency video for testing only. No contacts will be notified and your QR code will NOT be activated. Perfect for practicing or showing to family."
        confirmLabel="Open Test Video"
        onConfirm={() => window.open(createPageUrl("EmergencyVideo"), '_blank', 'fullscreen=yes')}
      />
    </div>
  );
}