import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, Lock, AlertTriangle, Eye, EyeOff } from "lucide-react";
import { createPageUrl } from "@/utils";

export default function SecurityLogin() {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    const sessionToken = localStorage.getItem('soro_security_session');
    if (sessionToken) {
      try {
        const { data } = await base44.functions.invoke('securityAuth', {
          action: 'verify',
          session_token: sessionToken
        });
        
        if (data.valid) {
          // Already logged in
          navigate(createPageUrl('SafetyDashboard'));
        }
      } catch (err) {
        localStorage.removeItem('soro_security_session');
      }
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await base44.functions.invoke('securityAuth', {
        action: 'login',
        password: password
      });

      if (data.success) {
        localStorage.setItem('soro_security_session', data.session_token);
        navigate(createPageUrl('SafetyDashboard'));
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid password. Failed login attempts are logged.');
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center shadow-2xl">
              <Shield className="w-10 h-10 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white">Security System Access</h1>
          <p className="text-gray-400 mt-2">Master password required</p>
        </div>

        {/* Security Warning */}
        <Alert className="bg-orange-50 border-orange-200">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-900 text-sm">
            <strong>High Security Zone:</strong> This area contains intrusion logs, tamper detection, 
            and chain of custody reports. All access attempts are logged and monitored.
          </AlertDescription>
        </Alert>

        {/* Login Form */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-red-500" />
              Master Password Authentication
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Security Master Password
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter master password"
                    className="pr-12"
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                disabled={loading || !password}
                className="w-full soro-btn-emergency"
              >
                {loading ? 'Authenticating...' : 'Access Security System'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Security Features */}
        <Card className="soro-card">
          <CardContent className="p-4 space-y-2 text-sm text-gray-400">
            <p className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-green-500" />
              Sessions expire after 8 hours
            </p>
            <p className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-green-500" />
              All access attempts are logged
            </p>
            <p className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-green-500" />
              Failed attempts trigger alerts
            </p>
            <p className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-green-500" />
              Encrypted session tokens
            </p>
          </CardContent>
        </Card>

        {/* Help */}
        <p className="text-center text-sm text-gray-500">
          Contact system administrator if you've forgotten the master password
        </p>
      </div>
    </div>
  );
}