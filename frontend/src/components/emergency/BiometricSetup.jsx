import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  Fingerprint,
  Scan,
  CheckCircle,
  XCircle,
  Shield,
  Smartphone,
  AlertTriangle
} from "lucide-react";

/**
 * BIOMETRIC AUTHENTICATION SETUP
 * 
 * Uses WebAuthn API for:
 * - Fingerprint (Android, iOS Touch ID, Windows Hello)
 * - Face ID (iOS, Windows Hello)
 * - Works as password backup
 * - Perfect for elderly users who forget passwords
 */
export default function BiometricSetup() {
  const [isSupported, setIsSupported] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [deviceType, setDeviceType] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    checkBiometricSupport();
    checkEnrollmentStatus();
  }, []);

  const checkBiometricSupport = () => {
    // Check if WebAuthn is supported
    if (window.PublicKeyCredential) {
      setIsSupported(true);
      
      // Detect device type
      const userAgent = navigator.userAgent.toLowerCase();
      if (userAgent.includes('iphone') || userAgent.includes('ipad')) {
        setDeviceType('Face ID / Touch ID');
      } else if (userAgent.includes('android')) {
        setDeviceType('Fingerprint');
      } else if (userAgent.includes('windows')) {
        setDeviceType('Windows Hello');
      } else if (userAgent.includes('mac')) {
        setDeviceType('Touch ID');
      } else {
        setDeviceType('Biometric');
      }
    } else {
      setIsSupported(false);
    }
  };

  const checkEnrollmentStatus = () => {
    // Check if user has enrolled biometric
    const enrolled = localStorage.getItem('soro_biometric_enrolled');
    setIsEnrolled(enrolled === 'true');
  };

  const enrollBiometric = async () => {
    setIsEnrolling(true);
    setError('');

    try {
      // Generate challenge (in production, this should come from server)
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      // Get user email for credential
      const userEmail = localStorage.getItem('soro_user_email') || 'user@soro.medical';

      // Create credential options
      const publicKeyCredentialCreationOptions = {
        challenge: challenge,
        rp: {
          name: "Soro Guardian",
          id: window.location.hostname
        },
        user: {
          id: new TextEncoder().encode(userEmail),
          name: userEmail,
          displayName: "Soro User"
        },
        pubKeyCredParams: [
          { alg: -7, type: "public-key" },  // ES256
          { alg: -257, type: "public-key" } // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform", // Platform authenticator (built-in)
          userVerification: "required"
        },
        timeout: 60000,
        attestation: "none"
      };

      // Create credential
      const credential = await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions
      });

      if (credential) {
        // Store credential ID
        localStorage.setItem('soro_biometric_enrolled', 'true');
        localStorage.setItem('soro_biometric_credential_id', btoa(String.fromCharCode(...new Uint8Array(credential.rawId))));
        
        setIsEnrolled(true);
        alert('✅ Biometric authentication enrolled successfully!\n\nYou can now login with your fingerprint or Face ID.');
      }

    } catch (error) {
      console.error('Biometric enrollment error:', error);
      
      if (error.name === 'NotAllowedError') {
        setError('Permission denied. Please try again and approve the biometric prompt.');
      } else if (error.name === 'InvalidStateError') {
        setError('You may have already enrolled. Try removing and re-enrolling.');
      } else {
        setError(`Enrollment failed: ${error.message}`);
      }
    }

    setIsEnrolling(false);
  };

  const removeBiometric = () => {
    if (confirm('Remove biometric authentication?\n\nYou will need to use your password to login.')) {
      localStorage.removeItem('soro_biometric_enrolled');
      localStorage.removeItem('soro_biometric_credential_id');
      setIsEnrolled(false);
      alert('✅ Biometric authentication removed.');
    }
  };

  const testBiometric = async () => {
    try {
      // Generate challenge
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      // Get credential options
      const publicKeyCredentialRequestOptions = {
        challenge: challenge,
        timeout: 60000,
        userVerification: "required"
      };

      // Request authentication
      const assertion = await navigator.credentials.get({
        publicKey: publicKeyCredentialRequestOptions
      });

      if (assertion) {
        alert('✅ Biometric authentication successful!\n\nYour fingerprint/Face ID is working perfectly.');
      }

    } catch (error) {
      console.error('Biometric test error:', error);
      alert('❌ Authentication failed. Please try again.');
    }
  };

  if (!isSupported) {
    return (
      <Card className="soro-card shadow-lg border-gray-400">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Fingerprint className="w-5 h-5 text-gray-400" />
            Biometric Login
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="border-gray-300 bg-gray-50">
            <AlertTriangle className="h-4 w-4 text-gray-600" />
            <AlertDescription className="text-gray-900">
              Biometric authentication not supported on this device/browser. Try Chrome or Safari on a device with fingerprint/Face ID.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Fingerprint className="w-5 h-5 text-blue-400" />
          Biometric Login
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-white rounded-lg border-2 border-gray-200">
          <div>
            <p className="font-semibold text-gray-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4" />
              {deviceType}
            </p>
            <p className="text-sm text-gray-600">
              {isEnrolled ? 'Enrolled and active' : 'Not enrolled'}
            </p>
          </div>
          <Badge variant={isEnrolled ? "success" : "secondary"}>
            {isEnrolled ? (
              <>
                <CheckCircle className="w-3 h-3 mr-1" />
                Active
              </>
            ) : (
              <>
                <XCircle className="w-3 h-3 mr-1" />
                Inactive
              </>
            )}
          </Badge>
        </div>

        {!isEnrolled ? (
          <>
            <Alert className="border-blue-300 bg-blue-50">
              <Shield className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900">
                <strong>Never forget your password again!</strong>
                <br />
                Login with your fingerprint or Face ID instead.
              </AlertDescription>
            </Alert>

            <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
              <p className="font-semibold text-gray-900 mb-2">What you'll get:</p>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>✅ Login without typing password</li>
                <li>✅ Faster emergency access</li>
                <li>✅ Perfect if you forget passwords</li>
                <li>✅ More secure than passwords</li>
                <li>✅ Works offline</li>
              </ul>
            </div>

            <Button
              onClick={enrollBiometric}
              disabled={isEnrolling}
              className="w-full soro-btn"
            >
              {isEnrolling ? (
                <>
                  <Scan className="w-4 h-4 mr-2 animate-pulse" />
                  Setting Up...
                </>
              ) : (
                <>
                  <Fingerprint className="w-4 h-4 mr-2" />
                  Set Up {deviceType}
                </>
              )}
            </Button>
          </>
        ) : (
          <>
            <Alert className="border-green-300 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-900 font-semibold">
                ✅ Biometric login is active! You can now login with your {deviceType}.
              </AlertDescription>
            </Alert>

            <div className="flex gap-2">
              <Button
                onClick={testBiometric}
                variant="outline"
                className="flex-1"
              >
                <Scan className="w-4 h-4 mr-2" />
                Test Login
              </Button>

              <Button
                onClick={removeBiometric}
                variant="outline"
                className="flex-1 text-red-600 border-red-300 hover:bg-red-50"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Remove
              </Button>
            </div>
          </>
        )}

        {error && (
          <Alert className="border-red-300 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-900 font-semibold">
              {error}
            </AlertDescription>
          </Alert>
        )}

        <div className="text-xs text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
          <p className="font-semibold mb-2 text-gray-900">How it works:</p>
          <ul className="space-y-1">
            <li>• Uses your device's built-in fingerprint or Face ID</li>
            <li>• Your biometric data NEVER leaves your device</li>
            <li>• Works even if you forget your password</li>
            <li>• More secure than typing passwords</li>
            <li>• Perfect for elderly users</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}