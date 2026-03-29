import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Watch, Activity, Heart, CheckCircle, X, Loader2 } from "lucide-react";

export default function TerraConnect() {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [connectingDevice, setConnectingDevice] = useState(null);

  const supportedDevices = [
    { id: 'APPLE_HEALTH', name: 'Apple Health', icon: '🍎' },
    { id: 'SAMSUNG', name: 'Samsung Health', icon: '📱' },
    { id: 'GOOGLE_FIT', name: 'Google Fit', icon: '🏃' },
    { id: 'FITBIT', name: 'Fitbit', icon: '⌚' },
    { id: 'GARMIN', name: 'Garmin', icon: '📍' },
    { id: 'OURA', name: 'Oura Ring', icon: '💍' },
    { id: 'WHOOP', name: 'Whoop', icon: '🏋️' },
    { id: 'POLAR', name: 'Polar', icon: '❄️' }
  ];

  useEffect(() => {
    loadConnections();
  }, []);

  const loadConnections = async () => {
    try {
      const { data } = await base44.functions.invoke('terraConnect', {
        action: 'list_connections'
      });

      if (data.success) {
        setConnections(data.connections);
      }
    } catch (error) {
      console.error('Failed to load connections:', error);
    }
  };

  const connectDevice = async (provider) => {
    setConnectingDevice(provider);
    setLoading(true);

    try {
      const { data } = await base44.functions.invoke('terraConnect', {
        action: 'generate_widget',
        provider: provider
      });

      if (data.success) {
        // Open Terra widget in popup
        const width = 500;
        const height = 700;
        const left = (window.screen.width - width) / 2;
        const top = (window.screen.height - height) / 2;

        window.open(
          data.widget_url,
          'Connect Wearable',
          `width=${width},height=${height},left=${left},top=${top}`
        );

        // Poll for connection update
        const pollInterval = setInterval(async () => {
          await loadConnections();
        }, 3000);

        setTimeout(() => {
          clearInterval(pollInterval);
          loadConnections();
        }, 60000); // Stop polling after 1 minute
      }
    } catch (error) {
      alert('Failed to connect device. Please ensure Terra API keys are configured.');
    }

    setLoading(false);
    setConnectingDevice(null);
  };

  const disconnectDevice = async (connection) => {
    if (!confirm(`Disconnect ${connection.provider}? This will stop syncing health data.`)) return;

    try {
      await base44.functions.invoke('terraConnect', {
        action: 'disconnect',
        terra_user_id: connection.user_id
      });

      await loadConnections();
    } catch (error) {
      alert('Failed to disconnect device');
    }
  };

  const isConnected = (providerId) => {
    return connections.some(c => c.provider === providerId);
  };

  return (
    <Card className="border-blue-300">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Watch className="w-5 h-5 text-blue-600" />
          Connect Wearable Devices
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className="bg-blue-50 border-blue-200">
          <Activity className="w-4 h-4 text-blue-600" />
          <AlertDescription className="text-blue-900 text-sm">
            Connect your wearable to automatically track heart rate, blood pressure, oxygen levels, and more.
            All data syncs in real-time to your SORO health profile.
          </AlertDescription>
        </Alert>

        {connections.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Connected Devices</h4>
            {connections.map((connection) => (
              <div
                key={connection.user_id}
                className="flex items-center justify-between p-3 bg-green-50 border border-green-300 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="font-medium text-green-900">{connection.provider}</p>
                    <p className="text-xs text-green-700">
                      Connected • Last sync: {new Date(connection.last_webhook_update).toLocaleString()}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => disconnectDevice(connection)}
                  className="text-red-600 hover:text-red-700"
                >
                  <X className="w-4 h-4 mr-1" />
                  Disconnect
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {supportedDevices.map((device) => {
            const connected = isConnected(device.id);

            return (
              <Button
                key={device.id}
                variant={connected ? "outline" : "default"}
                onClick={() => !connected && connectDevice(device.id)}
                disabled={loading || connected}
                className={`h-auto py-4 flex flex-col gap-2 ${
                  connected ? 'bg-green-50 border-green-300' : ''
                }`}
              >
                {connectingDevice === device.id ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : connected ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : (
                  <span className="text-2xl">{device.icon}</span>
                )}
                <span className={`text-sm font-medium ${
                  connected ? 'text-green-900' : ''
                }`}>
                  {device.name}
                </span>
                {connected && (
                  <Badge className="bg-green-600 text-white text-xs">Connected</Badge>
                )}
              </Button>
            );
          })}
        </div>

        <Alert className="bg-gray-50 border-gray-200">
          <Heart className="w-4 h-4 text-gray-600" />
          <AlertDescription className="text-gray-700 text-xs">
            <strong>Terra API Setup:</strong> Get free API keys at{' '}
            <a 
              href="https://dashboard.tryterra.co" 
              target="_blank" 
              className="underline text-blue-600"
            >
              dashboard.tryterra.co
            </a>
            {' '}→ Add to Dashboard Settings → Environment Variables
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}