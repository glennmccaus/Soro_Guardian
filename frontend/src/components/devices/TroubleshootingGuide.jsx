import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  ChevronDown,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

const troubleshootingGuides = {
  samsung_watch: {
    common_issues: [
      {
        problem: 'Watch won\'t connect via Bluetooth',
        solutions: [
          'Ensure Bluetooth is enabled on your phone',
          'Restart both phone and watch',
          'Open Samsung Health app and re-pair the device',
          'Check if watch is in pairing mode (Settings → Connections → Bluetooth)',
          'Remove old pairing and add device again'
        ]
      },
      {
        problem: 'Data not syncing',
        solutions: [
          'Check internet connection on both devices',
          'Verify Samsung Health SDK permissions are granted',
          'Force stop Samsung Health app and restart',
          'Ensure watch has at least 20% battery',
          'Try manual sync from watch settings'
        ]
      },
      {
        problem: 'Battery draining quickly',
        solutions: [
          'Reduce sync frequency to 15min or hourly',
          'Disable always-on display',
          'Lower screen brightness',
          'Turn off unused features (GPS, WiFi when not needed)',
          'Check for firmware updates'
        ]
      }
    ],
    setup_guide: [
      'Download Samsung Health app from Google Play',
      'Open app and create/sign in to Samsung account',
      'Tap "Devices" → "Add device" → Select your Galaxy Watch model',
      'Follow on-screen pairing instructions',
      'Grant all requested permissions (Health, Bluetooth, Location)',
      'Wait for initial sync to complete (may take 5-10 minutes)',
      'Return to SORO Guardian and tap "Connect Samsung Watch"'
    ]
  },
  apple_watch: {
    common_issues: [
      {
        problem: 'HealthKit data not appearing',
        solutions: [
          'Open iPhone Settings → Health → Data Access & Devices',
          'Find SORO Guardian and ensure all permissions are enabled',
          'Force quit and restart SORO app',
          'Check that Watch app is installed and updated',
          'Verify Watch is paired with iPhone'
        ]
      },
      {
        problem: 'ECG readings not syncing',
        solutions: [
          'Ensure ECG app is set up on Apple Watch',
          'Complete initial ECG reading on watch first',
          'Grant SORO Guardian permission to read ECG data',
          'Sync may take 5-10 minutes after reading',
          'Check Health app to verify ECG data exists'
        ]
      }
    ],
    setup_guide: [
      'Ensure Apple Watch is paired with iPhone',
      'Open SORO Guardian app on iPhone',
      'When prompted, tap "Connect Apple Watch"',
      'Grant HealthKit permissions (Heart Rate, ECG, Activity, Sleep)',
      'Select data types you want to share',
      'Initial sync may take 10-15 minutes',
      'Note: Requires native iOS app wrapper'
    ],
    note: '⚠️ Apple HealthKit requires a native iOS app. Web-only access is limited.'
  },
  oura_ring: {
    common_issues: [
      {
        problem: 'Ring not syncing',
        solutions: [
          'Open Oura app and force sync',
          'Ensure ring is within Bluetooth range (10m)',
          'Check ring battery - charge if below 20%',
          'Re-authenticate OAuth connection in SORO app',
          'Verify developer mode is enabled (tap version 7 times)'
        ]
      },
      {
        problem: 'OAuth token expired',
        solutions: [
          'Tap "Reconnect" on device card',
          'You\'ll be redirected to Oura login',
          'Grant all requested permissions',
          'Token is valid for 30 days',
          'Enable auto-sync for seamless re-authentication'
        ]
      }
    ],
    setup_guide: [
      'Open Oura app → Settings → About',
      'Tap version number 7 times to enable Developer Mode',
      'Toggle "Developer Mode" ON',
      'In SORO Guardian, tap "Connect Oura Ring"',
      'Sign in with your Oura account',
      'Grant permissions for Motion, Heart Rate, Sleep data',
      'Wait for initial data sync (1-2 minutes)'
    ]
  },
  garmin_watch: {
    common_issues: [
      {
        problem: 'Garmin Connect sync failing',
        solutions: [
          'Open Garmin Connect app and ensure device is synced there first',
          'Check Garmin Connect API status (status.garmin.com)',
          'Re-authenticate Garmin account in SORO app',
          'Verify privacy settings allow third-party access',
          'Try disconnecting and reconnecting device'
        ]
      },
      {
        problem: 'Activity data missing',
        solutions: [
          'Ensure activity was saved on Garmin device',
          'Check Garmin Connect app - does activity appear there?',
          'Wait 5-10 minutes for Garmin cloud sync',
          'Manually trigger sync from SORO Connected Devices page',
          'Verify activity type is supported (running, cycling, swimming)'
        ]
      }
    ],
    setup_guide: [
      'Create or sign in to Garmin Connect account',
      'In SORO Guardian, tap "Connect Garmin"',
      'Sign in with Garmin credentials',
      'Authorize SORO Guardian to access your data',
      'Select data types to share (Activities, Heart Rate, Sleep)',
      'Initial sync pulls last 30 days of data',
      'Note: Sync happens via Garmin cloud, not direct Bluetooth'
    ]
  },
  smart_scale: {
    common_issues: [
      {
        problem: 'Weight measurements not syncing',
        solutions: [
          'Ensure scale is on and has fresh batteries',
          'Step on scale to wake it up and weigh yourself',
          'Check Bluetooth/WiFi connection',
          'Verify scale is paired with companion app first',
          'Some scales require cloud sync - check manufacturer app'
        ]
      },
      {
        problem: 'Body composition data inaccurate',
        solutions: [
          'Stand barefoot on scale with dry feet',
          'Ensure even weight distribution',
          'Use scale on hard, flat surface (not carpet)',
          'Weigh at same time daily for consistency',
          'Bio-impedance works best when well-hydrated'
        ]
      }
    ],
    setup_guide: [
      'Download scale manufacturer\'s app (Withings, Fitbit Aria, etc.)',
      'Follow app instructions to set up scale',
      'Complete at least one successful weigh-in',
      'In SORO Guardian, tap "Connect Smart Scale"',
      'Select your scale brand/model',
      'Authenticate with manufacturer account',
      'Data will sync after each weigh-in'
    ]
  }
};

export default function TroubleshootingGuide({ deviceType }) {
  const [expandedSections, setExpandedSections] = useState({});
  
  const guide = troubleshootingGuides[deviceType];
  
  if (!guide) {
    return (
      <Alert className="border-yellow-500/30 bg-yellow-500/10">
        <AlertCircle className="w-4 h-4 text-yellow-400" />
        <AlertDescription>
          No troubleshooting guide available for this device type yet.
        </AlertDescription>
      </Alert>
    );
  }

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  return (
    <div className="space-y-4">
      {guide.note && (
        <Alert className="border-blue-500/30 bg-blue-500/10">
          <AlertCircle className="w-4 h-4 text-blue-400" />
          <AlertDescription>{guide.note}</AlertDescription>
        </Alert>
      )}

      {/* Setup Guide */}
      <Card className="soro-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Initial Setup Guide</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleSection('setup')}
            >
              {expandedSections.setup ? <ChevronDown /> : <ChevronRight />}
            </Button>
          </div>
        </CardHeader>
        {expandedSections.setup && (
          <CardContent>
            <ol className="space-y-2 list-decimal list-inside text-sm text-gray-300">
              {guide.setup_guide.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </CardContent>
        )}
      </Card>

      {/* Common Issues */}
      <Card className="soro-card">
        <CardHeader>
          <CardTitle className="text-lg">Common Issues & Solutions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {guide.common_issues.map((issue, idx) => (
            <div key={idx} className="border border-gray-700 rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <h4 className="font-semibold text-yellow-400">{issue.problem}</h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleSection(`issue-${idx}`)}
                >
                  {expandedSections[`issue-${idx}`] ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </Button>
              </div>
              
              {expandedSections[`issue-${idx}`] && (
                <div className="space-y-2">
                  {issue.solutions.map((solution, sIdx) => (
                    <div key={sIdx} className="flex items-start gap-2 text-sm text-gray-300">
                      <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>{solution}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Support Links */}
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1 soro-btn">
          <ExternalLink className="w-4 h-4 mr-2" />
          Manufacturer Support
        </Button>
        <Button variant="outline" className="flex-1 soro-btn">
          Contact SORO Support
        </Button>
      </div>
    </div>
  );
}