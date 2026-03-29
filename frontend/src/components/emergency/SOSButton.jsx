import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { AlertTriangle, X } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function SOSButton() {
  const [isActivating, setIsActivating] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [countdownInterval, setCountdownInterval] = useState(null);

  const startEmergency = () => {
    // 5 second countdown before activation
    setIsActivating(true);
    setCountdown(5);
    
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          activateEmergency();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    setCountdownInterval(interval);
  };

  const cancelEmergency = () => {
    if (countdownInterval) {
      clearInterval(countdownInterval);
    }
    setIsActivating(false);
    setCountdown(0);
    setCountdownInterval(null);
  };

  const activateEmergency = async () => {
    try {
      // Get location
      let location = null;
      if (navigator.geolocation) {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        location = `${position.coords.latitude},${position.coords.longitude}`;
      }

      // Load profile and contacts
      const [profileData, contactsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.EmergencyContact.list()
      ]);

      const profile = profileData[0];
      const contacts = contactsData;

      // Create black box event
      await base44.entities.BlackBoxEvent.create({
        event_type: 'manual_trigger',
        severity_level: 'critical',
        location: location,
        timestamp: new Date().toISOString(),
        notes: 'SOS button pressed - manual emergency activation',
        contacts_notified: contacts.map(c => c.id)
      });

      // Send emergency notifications
      for (const contact of contacts.filter(c => c.is_primary || c.notify_for_black_box)) {
        await base44.integrations.Core.SendEmail({
          to: contact.email || contact.phone_number + '@sms.gateway',
          subject: '🆘 SOS EMERGENCY ALERT - Soro Medical Core',
          body: `
🆘 EMERGENCY - SOS BUTTON PRESSED

${profile?.full_name || 'Medical user'} has activated the SOS emergency button.

⚠️ THIS IS A CRITICAL EMERGENCY - IMMEDIATE ACTION REQUIRED ⚠️

PATIENT INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name: ${profile?.full_name || 'Unknown'}
Blood Type: ${profile?.blood_type || 'Unknown'}
Phone: ${profile?.phone_number || 'Not listed'}

${profile?.cardiac_history ? `
⚡ CARDIAC PATIENT
- Heart Attacks: ${profile.cardiac_history.heart_attacks || 0}
- Stents: ${profile.cardiac_history.stents || 0}
- VT Episodes: ${profile.cardiac_history.vt_episodes || 'Unknown'}
${profile.cardiac_history.pacemaker_defib?.has_device ? `
- HAS CARDIAC DEVICE: ${profile.cardiac_history.pacemaker_defib.device_type}
` : ''}
` : ''}

Allergies: ${profile?.allergies?.join(', ') || 'None listed'}
Medical Conditions: ${profile?.medical_conditions?.join(', ') || 'None listed'}

${location ? `📍 LOCATION: https://www.google.com/maps?q=${location}` : '📍 Location unavailable'}

TIME: ${new Date().toLocaleString()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🆘 SOS BUTTON WAS PRESSED - CHECK ON PATIENT IMMEDIATELY
CONSIDER CALLING 000 IF YOU CANNOT REACH THEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          `
        });
      }

      // Speak confirmation
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(
          "Emergency alert activated. Your emergency contacts have been notified."
        );
        utterance.rate = 1.2;
        utterance.pitch = 1.2;
        utterance.volume = 1;
        window.speechSynthesis.speak(utterance);
      }

      alert('🆘 SOS Emergency Alert Sent!\n\nYour emergency contacts have been notified with your location.\n\nIf this is a medical emergency, call 000 immediately.');

    } catch (error) {
      console.error("Error activating emergency:", error);
      alert('Error sending emergency alert. Please call 000 directly.');
    }

    setIsActivating(false);
  };

  return (
    <>
      {/* Floating SOS Button */}
      {!isActivating && (
        <Button
          onClick={startEmergency}
          className="fixed bottom-8 right-8 z-50 h-20 w-20 rounded-full shadow-2xl border-4 border-white soro-btn-emergency text-white animate-pulse hover:animate-none"
          style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}
        >
          <div className="text-center">
            <AlertTriangle className="w-8 h-8 mx-auto" />
            <p className="text-xs font-bold mt-1">SOS</p>
          </div>
        </Button>
      )}

      {/* Countdown Overlay */}
      {isActivating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90">
          <div className="text-center">
            <div className="relative">
              <div className="text-9xl font-bold text-red-500 animate-pulse">
                {countdown}
              </div>
              <p className="text-2xl text-white mt-4 font-bold">
                🆘 EMERGENCY ACTIVATING
              </p>
              <p className="text-lg text-gray-300 mt-2">
                Notifying your emergency contacts...
              </p>
            </div>

            <Button
              onClick={cancelEmergency}
              className="mt-8 h-16 px-8 text-xl bg-white text-gray-900 hover:bg-gray-200"
            >
              <X className="w-6 h-6 mr-3" />
              Cancel Emergency
            </Button>

            <p className="text-sm text-gray-400 mt-4">
              Press Cancel to stop emergency alert
            </p>
          </div>
        </div>
      )}
    </>
  );
}