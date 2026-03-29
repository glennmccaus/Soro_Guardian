import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { 
  Shield, 
  Activity, 
  Battery, 
  Wifi, 
  Mic, 
  Smartphone,
  AlertTriangle,
  Settings
} from "lucide-react";
import ErrorBoundary from "../components/ErrorBoundary";
import BatteryWatchdog from "../components/emergency/BatteryWatchdog";
import ConnectionWatchdog from "../components/emergency/ConnectionWatchdog";
import VoiceCommandListener from "../components/emergency/VoiceCommandListener";
import TestEmergencyMode from "../components/emergency/TestEmergencyMode";

const WearableFallDetection = React.lazy(() => import("../components/wearable/WearableFallDetection"));

export default function ProtectionSettings() {
  const [batteryWatchdogActive, setBatteryWatchdogActive] = useState(true);
  const [connectionWatchdogActive, setConnectionWatchdogActive] = useState(true);
  const [voiceCommandsActive, setVoiceCommandsActive] = useState(true);
  const [fallDetectionActive, setFallDetectionActive] = useState(true);

  const handleBatteryEmergency = (data) => {
    console.log('Battery emergency:', data);
  };

  const handleConnectionLost = (data) => {
    console.log('Connection lost:', data);
  };

  const handleVoiceEmergency = (type, command) => {
    console.log('Voice emergency:', type, command);
  };

  const handleFallDetected = (data) => {
    console.log('Fall detected:', data);
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(10, 14, 39)'}}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Protection Settings</h1>
            <p className="text-gray-400 text-sm">Configure your safety monitoring systems</p>
          </div>
        </div>

        <Alert className="bg-blue-900/30 border-blue-500/50">
          <Settings className="h-4 w-4 text-blue-400" />
          <AlertDescription className="text-blue-200">
            These advanced monitoring systems run in the background to protect you. Toggle them on/off as needed.
          </AlertDescription>
        </Alert>

        {/* Battery Watchdog */}
        <Card className="soro-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Battery className="w-5 h-5 text-yellow-500" />
                <div>
                  <CardTitle className="text-white">Battery Watchdog</CardTitle>
                  <p className="text-xs text-gray-400 mt-1">Auto-alerts when battery critically low</p>
                </div>
              </div>
              <Switch
                checked={batteryWatchdogActive}
                onCheckedChange={setBatteryWatchdogActive}
              />
            </div>
          </CardHeader>
          {batteryWatchdogActive && (
            <CardContent>
              <ErrorBoundary>
                <BatteryWatchdog onBatteryEmergency={handleBatteryEmergency} />
              </ErrorBoundary>
            </CardContent>
          )}
        </Card>

        {/* Connection Watchdog */}
        <Card className="soro-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Wifi className="w-5 h-5 text-green-500" />
                <div>
                  <CardTitle className="text-white">Connection Watchdog</CardTitle>
                  <p className="text-xs text-gray-400 mt-1">Alerts if you lose network connection</p>
                </div>
              </div>
              <Switch
                checked={connectionWatchdogActive}
                onCheckedChange={setConnectionWatchdogActive}
              />
            </div>
          </CardHeader>
          {connectionWatchdogActive && (
            <CardContent>
              <ErrorBoundary>
                <ConnectionWatchdog onConnectionLost={handleConnectionLost} />
              </ErrorBoundary>
            </CardContent>
          )}
        </Card>

        {/* Voice Commands */}
        <Card className="soro-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Mic className="w-5 h-5 text-purple-500" />
                <div>
                  <CardTitle className="text-white">Voice Command Listener</CardTitle>
                  <p className="text-xs text-gray-400 mt-1">Say "Help Soro" to trigger emergency</p>
                </div>
              </div>
              <Switch
                checked={voiceCommandsActive}
                onCheckedChange={setVoiceCommandsActive}
              />
            </div>
          </CardHeader>
          {voiceCommandsActive && (
            <CardContent>
              <ErrorBoundary>
                <VoiceCommandListener 
                  onEmergencyTriggered={handleVoiceEmergency} 
                  isActive={voiceCommandsActive} 
                />
              </ErrorBoundary>
            </CardContent>
          )}
        </Card>

        {/* Fall Detection */}
        <Card className="soro-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Smartphone className="w-5 h-5 text-orange-500" />
                <div>
                  <CardTitle className="text-white">Wearable Fall Detection</CardTitle>
                  <p className="text-xs text-gray-400 mt-1">Detects falls using device sensors</p>
                </div>
              </div>
              <Switch
                checked={fallDetectionActive}
                onCheckedChange={setFallDetectionActive}
              />
            </div>
          </CardHeader>
          {fallDetectionActive && (
            <CardContent>
              <React.Suspense fallback={<div className="animate-pulse h-20 bg-gray-700 rounded"></div>}>
                <ErrorBoundary>
                  <WearableFallDetection onFallDetected={handleFallDetected} />
                </ErrorBoundary>
              </React.Suspense>
            </CardContent>
          )}
        </Card>

        {/* Test Emergency System */}
        <Card className="soro-card border-2 border-orange-500">
          <CardHeader>
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              <div>
                <CardTitle className="text-white">Test Emergency System</CardTitle>
                <p className="text-xs text-gray-400 mt-1">Safe testing without real alerts</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ErrorBoundary>
              <TestEmergencyMode />
            </ErrorBoundary>
          </CardContent>
        </Card>

        <Alert className="bg-red-900/30 border-red-500/50">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <AlertDescription className="text-red-200">
            <strong>Important:</strong> These systems are designed for backup protection. They do not replace the main emergency SOS button.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}