import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Shield, 
  QrCode, 
  Phone, 
  Volume2, 
  VolumeX, 
  MapPin, 
  AlertTriangle,
  Activity,
  Heart,
  Users
} from "lucide-react";

import EmergencyQRCode from "../components/emergency/EmergencyQRCode";
import EmergencyContacts from "../components/emergency/EmergencyContacts";
import LocationTracker from "../components/emergency/LocationTracker";
import VoiceCommandListener from "../components/emergency/VoiceCommandListener";

export default function Emergency() {
  const [profile, setProfile] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [medications, setMedications] = useState([]);

  const [currentLocation, setCurrentLocation] = useState(null);
  const [emergencyTriggered, setEmergencyTriggered] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadEmergencyData();
    startLocationTracking();
  }, []);

  const loadEmergencyData = async () => {
    setIsLoading(true);
    try {
      const [profileData, contactsData, medsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.EmergencyContact.list(),
        base44.entities.Medication.filter({ is_critical: true })
      ]);

      setProfile(profileData[0] || null);
      setContacts(contactsData);
      setMedications(medsData);
    } catch (error) {
      console.error("Error loading emergency data:", error);
    }
    setIsLoading(false);
  };

  const startLocationTracking = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => console.error("Location error:", error)
      );
    }
  };

  const handleVoiceEmergency = async (type, command) => {
    console.log('Voice emergency triggered:', type, command);
    await triggerEmergency(type);
  };

  const triggerEmergency = async (type = 'manual_trigger') => {
    setEmergencyTriggered(true);
    
    try {
      // Notify emergency contacts
      for (const contact of contacts.filter(c => c.notify_for_black_box)) {
        await base44.integrations.Core.SendEmail({
          to: contact.email || contact.phone_number + '@sms-gateway.com',
          subject: 'EMERGENCY ALERT - Soro Medical Core',
          body: `
EMERGENCY ALERT

${profile?.full_name || 'Medical user'} has triggered an emergency alert.

Medical Information:
- Name: ${profile?.full_name || 'Not provided'}
- Blood Type: ${profile?.blood_type || 'Unknown'}
- Allergies: ${profile?.allergies?.join(', ') || 'None listed'}
- Medical Conditions: ${profile?.medical_conditions?.join(', ') || 'None listed'}
- Critical Medications: ${medications.map(m => `${m.medication_name} (${m.dosage})`).join(', ') || 'None'}

${currentLocation ? `Location: https://maps.google.com/?q=${currentLocation.latitude},${currentLocation.longitude}` : 'Location unavailable'}

Emergency Contact: ${contact.name} (${contact.relationship})
Phone: ${contact.phone_number}

Time: ${new Date().toLocaleString()}

This is an automated emergency alert from Soro Medical Core.
          `
        });
      }

    } catch (error) {
      console.error("Error triggering emergency:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <Activity className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading emergency systems...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-red-800 mb-2">Emergency Center</h1>
          <p className="text-gray-600">Critical medical information and emergency systems</p>
        </div>

        {/* Emergency Alert */}
        {emergencyTriggered && (
          <Alert className="border-red-500 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800 font-medium">
              Emergency alert has been triggered! Emergency contacts have been notified.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Emergency Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* Emergency Actions */}
            <Card className="soro-card shadow-lg border-red-200">
              <CardHeader className="bg-red-50 border-b">
                <CardTitle className="flex items-center gap-2 text-red-800">
                  <Shield className="w-6 h-6" />
                  Emergency Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button
                    onClick={() => triggerEmergency('manual_trigger')}
                    disabled={emergencyTriggered}
                    className="h-16 text-lg font-semibold text-white shadow-lg hover:shadow-xl transition-all duration-300"
                    style={{background: 'rgb(var(--soro-emergency))'}}
                  >
                    <AlertTriangle className="w-6 h-6 mr-2" />
                    Trigger Emergency Alert
                  </Button>
                  <Button
                    onClick={() => window.location.href = 'tel:000'}
                    variant="outline"
                    className="h-16 text-lg font-semibold border-red-300 text-red-700 hover:bg-red-50"
                  >
                    <Phone className="w-6 h-6 mr-2" />
                    Call 000
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* QR Code */}
            <EmergencyQRCode 
              profile={profile}
              medications={medications}
              contacts={contacts}
            />

            {/* Location Tracker */}
            <LocationTracker 
              currentLocation={currentLocation}
              onLocationUpdate={setCurrentLocation}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Voice Command System */}
            <VoiceCommandListener 
              onEmergencyTriggered={handleVoiceEmergency}
              isActive={false}
            />

            {/* Emergency Contacts */}
            <EmergencyContacts contacts={contacts} />

            {/* Medical Summary */}
            {profile && (
              <Card className="soro-card shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-red-600" />
                    Medical Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Blood Type</p>
                    <p className="font-semibold text-red-700">{profile.blood_type || 'Unknown'}</p>
                  </div>
                  {profile.allergies && profile.allergies.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600">Critical Allergies</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {profile.allergies.slice(0, 3).map((allergy, i) => (
                          <Badge key={i} variant="destructive" className="text-xs">
                            {allergy}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {profile.medical_conditions && profile.medical_conditions.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600">Conditions</p>
                      <p className="font-medium text-gray-900">
                        {profile.medical_conditions.slice(0, 2).join(', ')}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}