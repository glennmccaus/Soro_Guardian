import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Watch, Activity, RefreshCw, CheckCircle, AlertTriangle } from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * GOOGLE FIT CONNECTOR
 * 
 * Free wearable data sync for Samsung Health / Android devices.
 * Uses OAuth to connect user's Google account.
 */

export default function GoogleFitConnect() {
  const [connected, setConnected] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [syncResult, setSyncResult] = useState(null);
  const [accessToken, setAccessToken] = useState(null);

  useEffect(() => {
    // Check if we have a stored access token
    const storedToken = localStorage.getItem('google_fit_token');
    if (storedToken) {
      setAccessToken(storedToken);
      setConnected(true);
    }
  }, []);

  const handleOAuthConnect = () => {
    // Google OAuth flow
    const CLIENT_ID = '740565847115-vb5j8ok41q7aqb9oemf1420o74791i1u.apps.googleusercontent.com';
    const REDIRECT_URI = window.location.origin + '/OAuthCallback';
    const SCOPES = [
      'https://www.googleapis.com/auth/fitness.heart_rate.read',
      'https://www.googleapis.com/auth/fitness.activity.read',
      'https://www.googleapis.com/auth/fitness.sleep.read'
    ].join(' ');

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${CLIENT_ID}&` +
      `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
      `response_type=token&` +
      `scope=${encodeURIComponent(SCOPES)}`;

    // Open OAuth in popup
    const popup = window.open(authUrl, 'Google Fit Authorization', 'width=500,height=600');
    
    // Listen for OAuth callback
    window.addEventListener('message', (event) => {
      if (event.data.type === 'google_fit_token') {
        setAccessToken(event.data.token);
        setConnected(true);
        localStorage.setItem('google_fit_token', event.data.token);
        popup?.close();
      }
    });
  };

  const handleDisconnect = () => {
    setAccessToken(null);
    setConnected(false);
    localStorage.removeItem('google_fit_token');
    setSyncResult(null);
  };

  const syncGoogleFitData = async () => {
    if (!accessToken) {
      alert('Please connect to Google Fit first');
      return;
    }

    setSyncing(true);
    setSyncResult(null);

    try {
      const response = await base44.functions.invoke('googleFitSync', {
        access_token: accessToken,
        sync_window_hours: 24
      });

      setLastSync(new Date());
      setSyncResult({
        success: true,
        job_id: response.data.job_id,
        readings: response.data.heart_rate_readings,
        message: response.data.message
      });

    } catch (error) {
      console.error('Sync failed:', error);
      setSyncResult({
        success: false,
        error: error.message || 'Failed to sync data'
      });

      // If token expired, disconnect
      if (error.message?.includes('401') || error.message?.includes('token')) {
        handleDisconnect();
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Card className="soro-card shadow-lg border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Watch className="w-5 h-5 text-blue-400" />
          Google Fit Sync
          {connected && (
            <Badge className="bg-green-600 text-white ml-2">
              Connected
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Connection Status */}
        <div className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 p-4 rounded-lg border border-blue-400/30">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Activity className={`w-5 h-5 ${connected ? 'text-green-400' : 'text-gray-400'}`} />
              <span className="font-semibold text-white">
                {connected ? 'Google Fit Connected' : 'Not Connected'}
              </span>
            </div>
          </div>
          <p className="text-sm text-gray-300">
            {connected 
              ? 'Your Samsung Health data syncs via Google Fit'
              : 'Connect to sync heart rate, steps, and sleep data'
            }
          </p>
        </div>

        {/* Sync Results */}
        {syncResult && (
          <Alert className={syncResult.success ? 'border-green-500 bg-green-900/20' : 'border-red-500 bg-red-900/20'}>
            {syncResult.success ? (
              <CheckCircle className="h-4 w-4 text-green-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-400" />
            )}
            <AlertDescription className="text-white">
              {syncResult.success ? (
                <>
                  <strong>Sync Complete!</strong><br />
                  Job ID: {syncResult.job_id}<br />
                  {syncResult.readings} heart rate readings synced
                </>
              ) : (
                <>
                  <strong>Sync Failed</strong><br />
                  {syncResult.error}
                </>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Last Sync Info */}
        {lastSync && (
          <div className="text-xs text-gray-400 text-center bg-[rgba(15,23,42,0.5)] p-2 rounded">
            Last synced: {lastSync.toLocaleTimeString()}
          </div>
        )}

        {/* Action Buttons */}
        {!connected ? (
          <Button
            onClick={handleOAuthConnect}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Watch className="w-4 h-4 mr-2" />
            Connect Google Fit
          </Button>
        ) : (
          <div className="space-y-2">
            <Button
              onClick={syncGoogleFitData}
              disabled={syncing}
              className="w-full soro-btn"
            >
              {syncing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Syncing Data...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Sync Now (Last 24 Hours)
                </>
              )}
            </Button>

            <Button
              onClick={handleDisconnect}
              variant="outline"
              className="w-full"
            >
              Disconnect Google Fit
            </Button>
          </div>
        )}

        {/* Info Box */}
        <div className="bg-blue-900/20 p-3 rounded-lg border border-blue-400/20">
          <p className="text-xs font-semibold mb-2 text-blue-300">What Gets Synced:</p>
          <ul className="text-xs text-gray-300 space-y-1">
            <li>✅ Heart rate data (last 24 hours)</li>
            <li>✅ Works with Samsung Health</li>
            <li>✅ Free - no API costs</li>
            <li>✅ Factory Job tracking for reliability</li>
            <li>⚠️ Requires Google account authorization</li>
          </ul>
        </div>

        {/* Setup Instructions */}
        {!connected && (
          <div className="bg-orange-900/20 p-3 rounded-lg border border-orange-400/20">
            <p className="text-xs font-semibold mb-2 text-orange-300">Setup Required:</p>
            <ol className="text-xs text-gray-300 space-y-1 list-decimal list-inside">
              <li>Create Google Cloud Project</li>
              <li>Enable Fitness API</li>
              <li>Configure OAuth consent screen</li>
              <li>Add your Google Client ID to settings</li>
              <li>Click "Connect Google Fit" above</li>
            </ol>
          </div>
        )}
      </CardContent>
    </Card>
  );
}