import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Zap, Clock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getCachedEmergencyData } from './EmergencyCacheManager';

/**
 * INSTANT EMERGENCY BUTTON
 * 
 * Uses pre-cached data for ZERO-WAIT emergency activation.
 * Target: 2 seconds from button press to first SMS delivered.
 */
export default function InstantEmergencyButton() {
  const [isFiring, setIsFiring] = useState(false);
  const [lastFireTime, setLastFireTime] = useState(null);
  const [responseTime, setResponseTime] = useState(null);

  const fireInstantEmergency = async () => {
    const startTime = Date.now();
    setIsFiring(true);

    try {
      // Get cached data (instant - 0ms)
      const cachedData = getCachedEmergencyData();

      if (!cachedData || !cachedData.contacts || cachedData.contacts.length === 0) {
        alert('⚠️ Emergency cache not ready! Please wait 30 seconds and try again.');
        setIsFiring(false);
        return;
      }

      // Fire instant emergency (should take ~2 seconds total)
      const response = await base44.functions.invoke('instantEmergency', {
        emergency_type: 'manual_instant_trigger',
        cached_data: cachedData
      });

      const totalTime = Date.now() - startTime;
      
      setResponseTime(totalTime);
      setLastFireTime(new Date());
      
      alert(
        `✅ EMERGENCY FIRED!\n\n` +
        `Total Time: ${totalTime}ms (${(totalTime/1000).toFixed(1)}s)\n` +
        `Contacts Notified: ${response.data.contacts_notified}\n` +
        `Notifications Sent: ${response.data.notifications_sent}\n\n` +
        `${totalTime < 3000 ? '🎯 TARGET MET: Under 3 seconds!' : '⚠️ Slower than target'}`
      );

    } catch (error) {
      console.error('Instant emergency failed:', error);
      alert(`❌ Emergency failed: ${error.message}`);
    }

    setIsFiring(false);
  };

  return (
    <Card className="soro-card shadow-2xl border-4 border-red-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Zap className="w-6 h-6 text-yellow-400 animate-pulse" />
          Instant Emergency System
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-gradient-to-r from-red-600 to-orange-600 p-6 rounded-lg text-center">
          <p className="text-white text-2xl font-bold mb-2">⚡ OPTIMIZED FOR SPEED</p>
          <p className="text-white text-lg">2 seconds from button → first SMS</p>
        </div>

        <Button
          onClick={fireInstantEmergency}
          disabled={isFiring}
          className={`w-full h-20 text-2xl font-bold ${
            isFiring 
              ? 'bg-gray-500 cursor-not-allowed' 
              : 'bg-red-600 hover:bg-red-700 animate-pulse'
          }`}
        >
          {isFiring ? (
            <>
              <Clock className="w-8 h-8 mr-3 animate-spin" />
              FIRING...
            </>
          ) : (
            <>
              <Zap className="w-8 h-8 mr-3" />
              TEST INSTANT EMERGENCY
            </>
          )}
        </Button>

        {responseTime && (
          <div className="bg-white p-4 rounded-lg border-2 border-green-500">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-gray-900">Last Test:</span>
              <Badge className={responseTime < 3000 ? 'bg-green-600 text-white' : 'bg-orange-600 text-white'}>
                {responseTime}ms
              </Badge>
            </div>
            <p className="text-sm text-gray-600">
              {lastFireTime?.toLocaleTimeString()}
            </p>
            {responseTime < 3000 ? (
              <p className="text-sm text-green-600 font-semibold mt-2">
                🎯 Perfect! Under 3 seconds!
              </p>
            ) : (
              <p className="text-sm text-orange-600 font-semibold mt-2">
                ⚠️ Slower than target. Check connection.
              </p>
            )}
          </div>
        )}

        <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-300">
          <p className="text-sm text-blue-900 font-semibold mb-2">How It Works:</p>
          <ul className="text-xs text-blue-800 space-y-1">
            <li>✅ Location cached every 30s (no GPS wait)</li>
            <li>✅ Profile cached every 30s (no database wait)</li>
            <li>✅ Contacts cached every 30s (instant access)</li>
            <li>✅ All SMS + Emails fire simultaneously (not sequential)</li>
            <li>✅ Database logging happens AFTER notifications (don't wait)</li>
          </ul>
        </div>

        <div className="text-center text-xs text-gray-400 bg-white p-3 rounded">
          <p>⚠️ This is a REAL test - contacts WILL be notified!</p>
          <p className="mt-1">Use "Test Emergency Mode" for safe testing.</p>
        </div>
      </CardContent>
    </Card>
  );
}