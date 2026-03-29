import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Battery, 
  BatteryWarning, 
  AlertTriangle, 
  MapPin,
  Phone,
  Shield,
  Power
} from "lucide-react";

export default function LowBatteryMode() {
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [isCharging, setIsCharging] = useState(false);
  const [batterySupported, setBatterySupported] = useState(true);
  const [autoAlertEnabled, setAutoAlertEnabled] = useState(true);
  const [profile, setProfile] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [alertSent, setAlertSent] = useState(false);

  useEffect(() => {
    loadData();
    initBatteryMonitor();
  }, []);

  const loadData = async () => {
    try {
      const [profileData, contactsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.EmergencyContact.list()
      ]);
      setProfile(profileData[0]);
      setContacts(contactsData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const initBatteryMonitor = async () => {
    if ('getBattery' in navigator) {
      try {
        const battery = await navigator.getBattery();
        
        const updateBattery = () => {
          setBatteryLevel(Math.round(battery.level * 100));
          setIsCharging(battery.charging);
          
          // Auto-alert when battery drops below 10% and not charging
          if (battery.level <= 0.10 && !battery.charging && autoAlertEnabled && !alertSent) {
            handleLowBatteryAlert();
          }
        };

        updateBattery();
        
        battery.addEventListener('levelchange', updateBattery);
        battery.addEventListener('chargingchange', updateBattery);

        return () => {
          battery.removeEventListener('levelchange', updateBattery);
          battery.removeEventListener('chargingchange', updateBattery);
        };
      } catch (error) {
        console.error("Battery API error:", error);
        setBatterySupported(false);
      }
    } else {
      setBatterySupported(false);
    }
  };

  const handleLowBatteryAlert = async () => {
    setAlertSent(true);

    try {
      const location = await getCurrentLocation();

      // Log battery emergency event
      await base44.entities.BlackBoxEvent.create({
        event_type: 'manual_trigger',
        severity_level: 'high',
        location: location ? `${location.latitude},${location.longitude}` : null,
        timestamp: new Date().toISOString(),
        notes: `Low battery alert - ${batteryLevel}% remaining`,
        contacts_notified: contacts.map(c => c.id)
      });

      // Notify emergency contacts
      for (const contact of contacts.filter(c => c.is_primary || c.notify_for_black_box)) {
        await base44.integrations.Core.SendEmail({
          to: contact.email || contact.phone_number + '@sms.gateway',
          subject: '🔋 LOW BATTERY ALERT - Soro Medical Core',
          body: `
🔋 LOW BATTERY ALERT

${profile?.full_name || 'Medical user'}'s phone battery is critically low (${batteryLevel}%).

⚠️ IMPORTANT: Their phone may shut down soon and they may be unreachable.

${location ? `
Last Known Location:
https://maps.google.com/?q=${location.latitude},${location.longitude}
` : 'Location unavailable'}

Patient Information:
- Blood Type: ${profile?.blood_type || 'Unknown'}
- Medical Conditions: ${profile?.medical_conditions?.join(', ') || 'None listed'}
- Allergies: ${profile?.allergies?.join(', ') || 'None listed'}

Emergency Contact: ${contact.name} (${contact.relationship})
Phone: ${contact.phone_number}

Time: ${new Date().toLocaleString()}

RECOMMENDED ACTIONS:
1. Contact ${profile?.full_name || 'the patient'} immediately
2. If unable to reach them, check their last known location
3. Consider sending someone to check on them if needed

This is an automated alert from Soro Medical Core.
          `
        });
      }

      alert(`✅ Low battery alert sent to ${contacts.length} emergency contacts! Your location has been shared.`);

      // Reset alert after 1 hour
      setTimeout(() => setAlertSent(false), 3600000);

    } catch (error) {
      console.error("Error sending low battery alert:", error);
      alert('❌ Error sending alert. Please call emergency contacts manually.');
    }
  };

  const getCurrentLocation = () => {
    return new Promise((resolve) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          }),
          () => resolve(null)
        );
      } else {
        resolve(null);
      }
    });
  };

  const getBatteryIcon = () => {
    if (batteryLevel <= 10) return <BatteryWarning className="w-8 h-8 text-red-600 animate-pulse" />;
    if (batteryLevel <= 20) return <BatteryWarning className="w-8 h-8 text-orange-600" />;
    return <Battery className="w-8 h-8 text-green-600" />;
  };

  const getBatteryColor = () => {
    if (batteryLevel <= 10) return 'border-red-500 bg-red-50';
    if (batteryLevel <= 20) return 'border-orange-500 bg-orange-50';
    return 'border-green-500 bg-green-50';
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            🔋 Low Battery Protection
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            Auto-alert your emergency contacts when battery is critically low
          </p>
        </div>

        {!batterySupported && (
          <Alert className="border-orange-500 bg-orange-50">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            <AlertDescription className="text-orange-900">
              Battery monitoring not supported on this device/browser. This feature requires a modern browser.
            </AlertDescription>
          </Alert>
        )}

        {/* Current Battery Status */}
        <Card className={`soro-card shadow-lg border-4 ${getBatteryColor()}`}>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getBatteryIcon()}
                <span>Current Battery Status</span>
              </div>
              {isCharging && (
                <Badge className="bg-green-600 text-white">
                  <Power className="w-3 h-3 mr-1" />
                  Charging
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {/* Battery Level Display */}
            <div className="text-center">
              <div className="text-6xl font-bold text-gray-900 mb-2">
                {batteryLevel}%
              </div>
              <div className="w-full bg-gray-200 rounded-full h-8 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 ${
                    batteryLevel <= 10 ? 'bg-red-600 animate-pulse' :
                    batteryLevel <= 20 ? 'bg-orange-500' :
                    'bg-green-500'
                  }`}
                  style={{ width: `${batteryLevel}%` }}
                />
              </div>
            </div>

            {batteryLevel <= 20 && !isCharging && (
              <Alert className="border-red-500 bg-red-50">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <AlertDescription className="text-red-900">
                  <strong>⚠️ Warning:</strong> Battery is critically low! {
                    autoAlertEnabled 
                      ? 'Emergency contacts will be auto-notified if it drops below 10%.'
                      : 'Auto-alerts are disabled. Enable them for safety!'
                  }
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Auto-Alert Settings */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              Auto-Alert Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-white rounded-lg border-2 border-gray-200">
              <div>
                <p className="font-semibold text-gray-900">Automatic Low Battery Alerts</p>
                <p className="text-sm text-gray-600">
                  Auto-notify emergency contacts when battery drops below 10%
                </p>
              </div>
              <Button
                onClick={() => setAutoAlertEnabled(!autoAlertEnabled)}
                className={autoAlertEnabled ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-400 hover:bg-gray-500'}
              >
                {autoAlertEnabled ? 'ENABLED' : 'DISABLED'}
              </Button>
            </div>

            {/* Manual Alert Button */}
            <Button
              onClick={handleLowBatteryAlert}
              disabled={alertSent}
              className="w-full h-16 text-xl bg-orange-600 hover:bg-orange-700 text-white"
            >
              <BatteryWarning className="w-6 h-6 mr-3" />
              {alertSent ? 'Alert Sent!' : 'Send Low Battery Alert Now'}
            </Button>

            {alertSent && (
              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-900">
                  ✅ Alert sent successfully! Contacts have been notified of your low battery and location.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Emergency Contacts */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-red-600" />
              Alerts Will Be Sent To
            </CardTitle>
          </CardHeader>
          <CardContent>
            {contacts.length > 0 ? (
              <div className="space-y-2">
                {contacts.map(contact => (
                  <div key={contact.id} className="p-3 bg-white rounded-lg border-2 border-gray-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-gray-900">{contact.name}</p>
                        <p className="text-sm text-gray-700">{contact.relationship}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-blue-600">{contact.phone_number}</p>
                        {contact.is_primary && (
                          <Badge className="bg-blue-100 text-blue-800 text-xs mt-1">Primary</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Alert>
                <AlertTriangle className="w-4 h-4" />
                <AlertDescription>
                  No emergency contacts set up. Add contacts in Medical Profile.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card className="soro-card shadow-lg bg-blue-50 border-2 border-blue-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-blue-900 text-lg mb-3">
              <Shield className="w-5 h-5 inline mr-2" />
              How Low Battery Protection Works
            </h3>
            <ul className="space-y-2 text-blue-800">
              <li className="flex items-start gap-2">
                <Battery className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span><strong>Continuous Monitoring:</strong> Your phone's battery level is monitored in real-time</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span><strong>Location Sharing:</strong> When battery is low, your current location is automatically captured</span>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span><strong>Auto-Notification:</strong> Emergency contacts receive your location and medical info before phone dies</span>
              </li>
              <li className="flex items-start gap-2">
                <Shield className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span><strong>Safety Net:</strong> Ensures you can be found even if your phone shuts down</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}