import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Bell, Shield, MessageSquare, Mail, Phone, CheckCircle, AlertTriangle, Clock } from "lucide-react";

export default function NotificationSettings() {
  const [preferences, setPreferences] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      const prefs = await base44.entities.NotificationPreferences.filter({ user_email: user.email });
      
      if (prefs.length > 0) {
        setPreferences(prefs[0]);
      } else {
        // Create default preferences
        const defaultPrefs = {
          user_email: user.email,
          user_role: 'patient',
          emergency_sms_enabled: true,
          medication_reminders_sms: false,
          appointment_reminders_sms: false,
          daily_checkin_sms: false,
          refill_alerts_sms: false,
          carer_notes_sms: false,
          heartbeat_monitoring_enabled: false,
          notification_method: 'email_only',
          digest_mode: false,
          quiet_hours_start: '22:00',
          quiet_hours_end: '08:00',
          abuse_prevention: {
            max_sms_per_day: 20,
            sms_count_today: 0,
            last_reset_date: new Date().toISOString().split('T')[0]
          },
          user_acknowledged: false
        };
        
        const created = await base44.entities.NotificationPreferences.create(defaultPrefs);
        setPreferences(created);
      }
    } catch (error) {
      console.error("Error loading preferences:", error);
    }
    setIsLoading(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      await base44.entities.NotificationPreferences.update(preferences.id, preferences);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error("Error saving preferences:", error);
    }

    setIsSaving(false);
  };

  const updatePreference = (field, value) => {
    setPreferences(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const updateNestedPreference = (parent, field, value) => {
    setPreferences(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <Bell className="w-12 h-12 text-blue-600 animate-pulse" />
      </div>
    );
  }

  const smsEnabled = preferences?.notification_method !== 'email_only';
  const smsCount = preferences?.abuse_prevention?.sms_count_today || 0;
  const smsLimit = preferences?.abuse_prevention?.max_sms_per_day || 20;

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-blue-900 mb-2">Notification Settings</h1>
          <p className="text-gray-600">Control how and when you receive alerts</p>
        </div>

        {saveSuccess && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Notification preferences saved successfully!
            </AlertDescription>
          </Alert>
        )}

        {/* Emergency Alert Notice */}
        <Card className="soro-card shadow-lg border-red-200">
          <CardHeader className="bg-red-50">
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-red-600" />
              Emergency Alerts (Always Active)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <Alert className="bg-red-50 border-red-200 mb-4">
              <Shield className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-900">
                <strong>These alerts ALWAYS go through via SMS - Cannot be disabled:</strong>
              </AlertDescription>
            </Alert>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                  <div>
                    <p className="font-medium text-gray-900">VT Episode Detected</p>
                    <p className="text-sm text-gray-600">When VT warning is triggered</p>
                  </div>
                </div>
                <Badge className="bg-red-600 text-white">ALWAYS ON</Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-red-600" />
                  <div>
                    <p className="font-medium text-gray-900">Emergency Mode Activated</p>
                    <p className="text-sm text-gray-600">Full emergency alert to all contacts</p>
                  </div>
                </div>
                <Badge className="bg-red-600 text-white">ALWAYS ON</Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-red-600" />
                  <div>
                    <p className="font-medium text-gray-900">Black Box Audio Emergency</p>
                    <p className="text-sm text-gray-600">Distress sound detected</p>
                  </div>
                </div>
                <Badge className="bg-red-600 text-white">ALWAYS ON</Badge>
              </div>
            </div>

            <p className="text-xs text-gray-600 mt-4">
              💙 Emergency alerts are covered by Soro Medical Core - no cost to you. Your safety is guaranteed.
            </p>
          </CardContent>
        </Card>

        {/* Notification Method Selection */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              Notification Delivery Method
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label className="text-base font-semibold mb-3 block">
                How do you want to receive non-emergency notifications?
              </Label>
              <Select
                value={preferences?.notification_method}
                onValueChange={(value) => updatePreference('notification_method', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email_only">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      <div>
                        <p className="font-medium">Email Only (Free)</p>
                        <p className="text-xs text-gray-600">Recommended for most users</p>
                      </div>
                    </div>
                  </SelectItem>
                  <SelectItem value="sms_important">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      <div>
                        <p className="font-medium">SMS for Important Alerts</p>
                        <p className="text-xs text-gray-600">Missed meds, refills, appointments</p>
                      </div>
                    </div>
                  </SelectItem>
                  <SelectItem value="sms_all">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      <div>
                        <p className="font-medium">SMS for Everything</p>
                        <p className="text-xs text-gray-600">All notifications via SMS</p>
                      </div>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {smsEnabled && (
              <>
                {!preferences?.user_acknowledged && (
                  <Alert className="bg-orange-50 border-orange-200">
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-orange-900">
                      <strong>SMS Carrier Charges May Apply:</strong> Standard text messaging rates from your carrier may apply. Emergency alerts are always free.
                      <div className="mt-2">
                        <Button
                          onClick={() => updatePreference('user_acknowledged', true)}
                          size="sm"
                          className="bg-orange-600 hover:bg-orange-700 text-white"
                        >
                          I Understand
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {/* SMS Usage Tracker */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-gray-900">Today's SMS Usage</p>
                    <Badge variant="outline">
                      {smsCount} / {smsLimit}
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${smsCount > smsLimit * 0.8 ? 'bg-orange-600' : 'bg-blue-600'}`}
                      style={{ width: `${Math.min((smsCount / smsLimit) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">
                    Resets daily at midnight. Prevents excessive messaging.
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Optional Notifications */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-600" />
              Optional Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <Label htmlFor="medication_reminders" className="font-medium text-gray-900 cursor-pointer">
                  Medication Reminder Alerts
                </Label>
                <p className="text-sm text-gray-600">Get reminded when it's time to take medication</p>
              </div>
              <Switch
                id="medication_reminders"
                checked={preferences?.medication_reminders_sms}
                onCheckedChange={(checked) => updatePreference('medication_reminders_sms', checked)}
                disabled={!smsEnabled}
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <Label htmlFor="appointment_reminders" className="font-medium text-gray-900 cursor-pointer">
                  Appointment Reminders
                </Label>
                <p className="text-sm text-gray-600">Get reminded about upcoming appointments</p>
              </div>
              <Switch
                id="appointment_reminders"
                checked={preferences?.appointment_reminders_sms}
                onCheckedChange={(checked) => updatePreference('appointment_reminders_sms', checked)}
                disabled={!smsEnabled}
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <Label htmlFor="daily_checkin" className="font-medium text-gray-900 cursor-pointer">
                  Daily Check-In Confirmations
                </Label>
                <p className="text-sm text-gray-600">Notify family when you complete daily check-in</p>
              </div>
              <Switch
                id="daily_checkin"
                checked={preferences?.daily_checkin_sms}
                onCheckedChange={(checked) => updatePreference('daily_checkin_sms', checked)}
                disabled={!smsEnabled}
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <Label htmlFor="refill_alerts" className="font-medium text-gray-900 cursor-pointer">
                  Medication Refill Alerts
                </Label>
                <p className="text-sm text-gray-600">When medication needs refilling soon</p>
              </div>
              <Switch
                id="refill_alerts"
                checked={preferences?.refill_alerts_sms}
                onCheckedChange={(checked) => updatePreference('refill_alerts_sms', checked)}
                disabled={!smsEnabled}
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <Label htmlFor="carer_notes" className="font-medium text-gray-900 cursor-pointer">
                  Carer Observation Notes
                </Label>
                <p className="text-sm text-gray-600">When carers add observations about you</p>
              </div>
              <Switch
                id="carer_notes"
                checked={preferences?.carer_notes_sms}
                onCheckedChange={(checked) => updatePreference('carer_notes_sms', checked)}
                disabled={!smsEnabled}
              />
            </div>

            {!smsEnabled && (
              <Alert className="bg-blue-50 border-blue-200">
                <Mail className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-900 text-sm">
                  Currently set to Email Only. These preferences will apply if you enable SMS notifications above.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Additional Options */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Advanced Options
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <Label htmlFor="digest_mode" className="font-medium text-gray-900 cursor-pointer">
                  Daily Digest Mode
                </Label>
                <p className="text-sm text-gray-600">Group non-urgent notifications into one daily summary</p>
              </div>
              <Switch
                id="digest_mode"
                checked={preferences?.digest_mode}
                onCheckedChange={(checked) => updatePreference('digest_mode', checked)}
              />
            </div>

            <div className="p-4 bg-gray-50 rounded-lg">
              <Label className="font-medium text-gray-900 mb-3 block">Quiet Hours</Label>
              <p className="text-sm text-gray-600 mb-3">No non-emergency notifications during these hours</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quiet_start" className="text-sm">Start Time</Label>
                  <Select
                    value={preferences?.quiet_hours_start}
                    onValueChange={(value) => updatePreference('quiet_hours_start', value)}
                  >
                    <SelectTrigger id="quiet_start">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 24 }, (_, i) => (
                        <SelectItem key={i} value={`${String(i).padStart(2, '0')}:00`}>
                          {`${String(i).padStart(2, '0')}:00`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="quiet_end" className="text-sm">End Time</Label>
                  <Select
                    value={preferences?.quiet_hours_end}
                    onValueChange={(value) => updatePreference('quiet_hours_end', value)}
                  >
                    <SelectTrigger id="quiet_end">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 24 }, (_, i) => (
                        <SelectItem key={i} value={`${String(i).padStart(2, '0')}:00`}>
                          {`${String(i).padStart(2, '0')}:00`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                ⚠️ Emergency alerts ignore quiet hours
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-center">
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="soro-gradient text-white shadow-lg hover:shadow-xl transition-all duration-300 h-14 px-12 text-lg"
          >
            {isSaving ? 'Saving...' : 'Save Preferences'}
          </Button>
        </div>

        {/* Info Footer */}
        <Card className="soro-card shadow-lg border-blue-200">
          <CardContent className="p-6">
            <h3 className="font-bold text-gray-900 mb-3">💡 How This Works</h3>
            <div className="space-y-2 text-sm text-gray-700">
              <p>✓ <strong>Emergency alerts</strong> (VT, Emergency Mode, Black Box) always go through SMS - covered by Soro</p>
              <p>✓ <strong>Optional notifications</strong> only send SMS if you enable them above</p>
              <p>✓ <strong>Daily limit</strong> prevents excessive messaging (default 20 non-emergency SMS/day)</p>
              <p>✓ <strong>Quiet hours</strong> respected for non-emergencies</p>
              <p>✓ <strong>Your carrier</strong> may charge for receiving SMS - check your plan</p>
              <p>✓ <strong>Email is always free</strong> for all notification types</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}