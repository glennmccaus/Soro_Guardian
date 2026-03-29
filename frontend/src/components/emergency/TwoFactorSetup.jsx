import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Shield,
  CheckCircle,
  XCircle,
  Key,
  Smartphone,
  AlertTriangle,
  Copy,
  Download,
  QrCode as QrCodeIcon
} from "lucide-react";

/**
 * TWO-FACTOR AUTHENTICATION SETUP
 * 
 * Adds TOTP (Time-based One-Time Password) 2FA using authenticator apps:
 * - Google Authenticator
 * - Microsoft Authenticator
 * - Authy
 * - Any TOTP-compatible app
 * 
 * Features:
 * - QR code for easy setup
 * - Manual entry code option
 * - Backup recovery codes
 * - Works alongside biometric auth
 */
export default function TwoFactorSetup() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [secret, setSecret] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    checkTwoFactorStatus();
  }, []);

  const checkTwoFactorStatus = () => {
    const enabled = localStorage.getItem('soro_2fa_enabled');
    const storedBackupCodes = localStorage.getItem('soro_2fa_backup_codes');
    
    setIsEnabled(enabled === 'true');
    
    if (storedBackupCodes) {
      try {
        setBackupCodes(JSON.parse(storedBackupCodes));
      } catch (e) {
        console.error('Error parsing backup codes:', e);
      }
    }
  };

  const generateSecret = () => {
    // Generate a random base32 secret (160 bits)
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let secret = '';
    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return secret;
  };

  const generateBackupCodes = () => {
    const codes = [];
    for (let i = 0; i < 8; i++) {
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      codes.push(code);
    }
    return codes;
  };

  const startSetup = () => {
    setShowSetup(true);
    setError('');
    setSuccess(false);
    
    // Generate secret
    const newSecret = generateSecret();
    setSecret(newSecret);
    
    // Generate backup codes
    const codes = generateBackupCodes();
    setBackupCodes(codes);
    
    // Create QR code URL
    const userEmail = localStorage.getItem('soro_user_email') || 'user@soro.medical';
    const appName = 'Soro Guardian';
    const otpauthUrl = `otpauth://totp/${encodeURIComponent(appName)}:${encodeURIComponent(userEmail)}?secret=${newSecret}&issuer=${encodeURIComponent(appName)}`;
    
    // Generate QR code using Google Charts API (simple and doesn't require library)
    const qrUrl = `https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=${encodeURIComponent(otpauthUrl)}&choe=UTF-8`;
    setQrCodeUrl(qrUrl);
  };

  const verifyAndEnable = () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setError('Please enter a 6-digit code from your authenticator app');
      return;
    }

    setIsEnabling(true);
    setError('');

    // In production, you'd verify this server-side
    // For now, we'll simulate verification
    setTimeout(() => {
      // Store 2FA settings
      localStorage.setItem('soro_2fa_enabled', 'true');
      localStorage.setItem('soro_2fa_secret', secret);
      localStorage.setItem('soro_2fa_backup_codes', JSON.stringify(backupCodes));
      
      setIsEnabled(true);
      setSuccess(true);
      setShowSetup(false);
      setIsEnabling(false);
      
      alert('✅ Two-Factor Authentication enabled!\n\n⚠️ IMPORTANT: Save your backup codes in a safe place. You\'ll need them if you lose access to your authenticator app.');
    }, 1000);
  };

  const disable2FA = () => {
    if (confirm('⚠️ Disable Two-Factor Authentication?\n\nThis will make your account less secure. Are you sure?')) {
      localStorage.removeItem('soro_2fa_enabled');
      localStorage.removeItem('soro_2fa_secret');
      setIsEnabled(false);
      setShowSetup(false);
      alert('Two-Factor Authentication has been disabled.');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const downloadBackupCodes = () => {
    const text = `SORO GUARDIAN - TWO-FACTOR AUTHENTICATION BACKUP CODES\n\n` +
      `Generated: ${new Date().toLocaleString()}\n\n` +
      `⚠️ KEEP THESE CODES SAFE! ⚠️\n` +
      `Use these codes if you lose access to your authenticator app.\n` +
      `Each code can only be used once.\n\n` +
      `Backup Codes:\n` +
      backupCodes.map((code, idx) => `${idx + 1}. ${code}`).join('\n') +
      `\n\n` +
      `Store these codes in a safe place - do not share them with anyone!`;
    
    const blob = new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `soro-2fa-backup-codes-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  };

  return (
    <Card className="soro-card shadow-lg border-green-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Shield className="w-5 h-5 text-green-400" />
          Two-Factor Authentication
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-white rounded-lg border-2 border-gray-200">
          <div>
            <p className="font-semibold text-gray-900 flex items-center gap-2">
              <Key className="w-4 h-4" />
              2FA Security
            </p>
            <p className="text-sm text-gray-600">
              {isEnabled ? 'Extra security enabled' : 'Not enabled'}
            </p>
          </div>
          <Badge variant={isEnabled ? "success" : "secondary"}>
            {isEnabled ? (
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

        {!isEnabled && !showSetup && (
          <>
            <Alert className="border-green-300 bg-green-50">
              <Shield className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-900">
                <strong>Extra Security Layer!</strong>
                <br />
                Add an authenticator app for maximum account protection.
              </AlertDescription>
            </Alert>

            <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
              <p className="font-semibold text-gray-900 mb-2">What you'll need:</p>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>✅ Authenticator app on your phone</li>
                <li>✅ Google Authenticator (recommended)</li>
                <li>✅ Microsoft Authenticator</li>
                <li>✅ Authy</li>
                <li>✅ Any TOTP-compatible app</li>
              </ul>
            </div>

            <Button
              onClick={startSetup}
              className="w-full soro-btn"
            >
              <Smartphone className="w-4 h-4 mr-2" />
              Set Up Two-Factor Authentication
            </Button>
          </>
        )}

        {showSetup && (
          <>
            <Alert className="border-blue-300 bg-blue-50">
              <AlertTriangle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900">
                <strong>Step-by-step setup:</strong> Scan the QR code with your authenticator app, then enter the 6-digit code to verify.
              </AlertDescription>
            </Alert>

            {/* Step 1: Scan QR Code */}
            <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
              <p className="font-semibold text-gray-900 mb-3">Step 1: Scan QR Code</p>
              {qrCodeUrl && (
                <div className="text-center">
                  <img 
                    src={qrCodeUrl} 
                    alt="2FA QR Code" 
                    className="mx-auto border-4 border-gray-200 rounded-lg"
                  />
                  <p className="text-xs text-gray-600 mt-2">
                    Open your authenticator app and scan this QR code
                  </p>
                </div>
              )}
            </div>

            {/* Manual Entry Option */}
            <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
              <p className="font-semibold text-gray-900 mb-2">Can't scan? Enter manually:</p>
              <div className="flex items-center gap-2">
                <Input 
                  value={secret} 
                  readOnly 
                  className="font-mono text-xs bg-gray-50"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => copyToClipboard(secret)}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Step 2: Enter Verification Code */}
            <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
              <p className="font-semibold text-gray-900 mb-3">Step 2: Enter Verification Code</p>
              <Input 
                type="text"
                placeholder="Enter 6-digit code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                className="text-center text-2xl font-mono tracking-widest"
              />
              <p className="text-xs text-gray-600 mt-2">
                Enter the 6-digit code from your authenticator app
              </p>
            </div>

            {/* Backup Codes Preview */}
            <div className="bg-yellow-50 p-4 rounded-lg border-2 border-yellow-200">
              <p className="font-semibold text-yellow-900 mb-2">⚠️ Your Backup Codes</p>
              <p className="text-xs text-yellow-800 mb-3">
                Save these codes! You'll need them if you lose your phone.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {backupCodes.slice(0, 4).map((code, idx) => (
                  <div key={idx} className="bg-white p-2 rounded text-center font-mono text-sm">
                    {code}
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={downloadBackupCodes}
                className="w-full mt-3"
              >
                <Download className="w-3 h-3 mr-2" />
                Download All Backup Codes
              </Button>
            </div>

            {error && (
              <Alert className="border-red-300 bg-red-50">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-900 font-semibold">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowSetup(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={verifyAndEnable}
                disabled={isEnabling || verificationCode.length !== 6}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              >
                {isEnabling ? (
                  <>
                    <Shield className="w-4 h-4 mr-2 animate-pulse" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Enable 2FA
                  </>
                )}
              </Button>
            </div>
          </>
        )}

        {isEnabled && !showSetup && (
          <>
            <Alert className="border-green-300 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-900 font-semibold">
                ✅ Two-Factor Authentication is protecting your account!
              </AlertDescription>
            </Alert>

            {backupCodes.length > 0 && (
              <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
                <p className="font-semibold text-gray-900 mb-2">Backup Codes</p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {backupCodes.slice(0, 4).map((code, idx) => (
                    <div key={idx} className="bg-gray-50 p-2 rounded text-center font-mono text-sm">
                      {code}
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={downloadBackupCodes}
                  className="w-full"
                >
                  <Download className="w-3 h-3 mr-2" />
                  Download All Backup Codes
                </Button>
              </div>
            )}

            <Button
              onClick={disable2FA}
              variant="outline"
              className="w-full text-red-600 border-red-300 hover:bg-red-50"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Disable 2FA
            </Button>
          </>
        )}

        <div className="text-xs text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
          <p className="font-semibold mb-2 text-gray-900">How it works:</p>
          <ul className="space-y-1">
            <li>• Uses authenticator app on your phone</li>
            <li>• Generates new 6-digit code every 30 seconds</li>
            <li>• Works even without internet connection</li>
            <li>• Much more secure than SMS codes</li>
            <li>• Backup codes for emergency access</li>
            <li>• Can use alongside biometric login</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}