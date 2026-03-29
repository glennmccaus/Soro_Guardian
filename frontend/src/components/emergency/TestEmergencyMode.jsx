import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  TestTube, 
  Send, 
  CheckCircle, 
  XCircle, 
  Loader2,
  AlertTriangle,
  MessageSquare,
  Mail,
  MapPin
} from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * TEST EMERGENCY MODE
 * 
 * Safe testing environment for emergency cascade.
 * - Sends REAL SMS and emails marked as "TEST"
 * - Does NOT activate emergency mode
 * - Does NOT trigger QR code
 * - Logs everything for verification
 * 
 * Perfect for testing with your daughter to ensure she receives alerts.
 */
export default function TestEmergencyMode() {
  const [isTesting, setIsTesting] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [error, setError] = useState(null);

  const runTest = async () => {
    setIsTesting(true);
    setError(null);
    setTestResults(null);

    try {
      const user = await base44.auth.me();

      // Get profile
      const profiles = await base44.entities.MedicalProfile.list();
      const profile = profiles[0];

      if (!profile) {
        setError('Please complete your medical profile first');
        setIsTesting(false);
        return;
      }

      // Get contacts
      const contacts = await base44.entities.EmergencyContact.filter({
        notify_for_black_box: true
      });

      if (contacts.length === 0) {
        setError('No emergency contacts configured');
        setIsTesting(false);
        return;
      }

      // Get location
      let locationData = null;
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { 
            enableHighAccuracy: true,
            timeout: 5000 
          });
        });
        locationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
      } catch (locError) {
        console.log('Location not available:', locError);
      }

      // Trigger test signal
      const response = await base44.functions.invoke('bestEffortSignal', {
        patient_email: user.email,
        emergency_type: 'test_mode',
        location_data: locationData,
        vitals_data: {
          heart_rate: 72,
          is_vt_episode: false
        },
        retry_attempt: 0,
        max_retries: 1 // Only one attempt for test
      });

      if (response.data.success) {
        setTestResults({
          success: true,
          sms_sent: response.data.results.sms_sent.length,
          email_sent: response.data.results.email_sent.length,
          sms_failed: response.data.results.sms_failed.length,
          email_failed: response.data.results.email_failed.length,
          contacts_reached: response.data.results.sms_sent.concat(response.data.results.email_sent),
          location: locationData
        });
      } else {
        setError(response.data.error || 'Test failed');
      }

    } catch (error) {
      console.error('Test error:', error);
      setError(error.message);
    }

    setIsTesting(false);
  };

  return (
    <Card className="soro-card shadow-lg border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <TestTube className="w-5 h-5 text-blue-400" />
          Test Emergency System
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className="border-blue-300 bg-blue-50">
          <AlertTriangle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-900">
            <strong>Safe Test Mode</strong> - Sends real SMS and emails marked "TEST" to verify your contacts receive alerts. Does NOT activate emergency mode or QR code.
          </AlertDescription>
        </Alert>

        <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
          <h4 className="font-semibold text-gray-900 mb-2">What this test does:</h4>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>✅ Sends real SMS to all emergency contacts</li>
            <li>✅ Sends real emails to all emergency contacts</li>
            <li>✅ Includes your location and medical info</li>
            <li>✅ Clearly marked as "TEST MODE"</li>
            <li>❌ Does NOT activate emergency mode</li>
            <li>❌ Does NOT trigger QR code</li>
            <li>❌ Does NOT call emergency services</li>
          </ul>
        </div>

        <Button
          onClick={runTest}
          disabled={isTesting}
          className="w-full soro-btn"
        >
          {isTesting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Running Test...
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Run Test Now
            </>
          )}
        </Button>

        {error && (
          <Alert className="border-red-300 bg-red-50">
            <XCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-900 font-semibold">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {testResults && testResults.success && (
          <div className="space-y-3">
            <Alert className="border-green-300 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-900 font-semibold">
                Test completed successfully!
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2 mb-1">
                  <MessageSquare className="w-4 h-4 text-green-600" />
                  <span className="text-sm font-semibold text-green-900">SMS Sent</span>
                </div>
                <p className="text-2xl font-bold text-green-700">{testResults.sms_sent}</p>
              </div>

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2 mb-1">
                  <Mail className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-semibold text-blue-900">Emails Sent</span>
                </div>
                <p className="text-2xl font-bold text-blue-700">{testResults.email_sent}</p>
              </div>
            </div>

            {(testResults.sms_failed > 0 || testResults.email_failed > 0) && (
              <Alert className="border-orange-300 bg-orange-50">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-900">
                  {testResults.sms_failed} SMS and {testResults.email_failed} emails failed. Check contact details.
                </AlertDescription>
              </Alert>
            )}

            {testResults.location && (
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="w-4 h-4 text-gray-600" />
                  <span className="text-sm font-semibold text-gray-900">Location Sent</span>
                </div>
                <p className="text-xs text-gray-600">
                  {testResults.location.latitude.toFixed(6)}, {testResults.location.longitude.toFixed(6)}
                </p>
              </div>
            )}

            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-900 font-semibold mb-2">
                ✅ Contacts who received test alert:
              </p>
              <ul className="text-sm text-blue-800 space-y-1">
                {testResults.contacts_reached.map((contact, idx) => (
                  <li key={idx}>
                    • {contact.contact_name} ({contact.phone || contact.email})
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-xs text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
              <p className="font-semibold mb-1 text-gray-900">Next Steps:</p>
              <p>Ask your contacts if they received the test message. If they did, your emergency system is working perfectly!</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}