import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, Activity, ChevronDown, ChevronUp, AlertTriangle, Wind, Droplet } from "lucide-react";
import { format } from "date-fns";

export default function CollapsibleVitals({ vitals, emergencyMode = false }) {
  const [isExpanded, setIsExpanded] = useState(emergencyMode);
  const [showHistory, setShowHistory] = useState(false);
  
  const latestVital = vitals[0];

  React.useEffect(() => {
    if (emergencyMode) {
      setIsExpanded(true);
    }
  }, [emergencyMode]);

  const getHeartRateStatus = (hr) => {
    if (!hr) return { color: 'gray', label: 'Unknown' };
    if (hr < 40) return { color: 'red', label: 'Critically Low' };
    if (hr < 60) return { color: 'orange', label: 'Low' };
    if (hr <= 100) return { color: 'green', label: 'Normal' };
    if (hr <= 140) return { color: 'orange', label: 'Elevated' };
    return { color: 'red', label: 'Critical' };
  };

  const hrStatus = getHeartRateStatus(latestVital?.heart_rate);

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(139,92,246,0.35)' }}
    >
      <div className="px-5 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-400" style={{filter:'drop-shadow(0 0 6px rgba(239,68,68,0.7))'}} />
            <span className="font-semibold text-white text-base">Live Readings</span>
            {emergencyMode && (
              <Badge className="bg-red-600 text-white animate-pulse text-xs">
                <AlertTriangle className="w-3 h-3 mr-1" />
                Emergency Lock
              </Badge>
            )}
          </div>
          {!emergencyMode && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all"
              style={{background:'rgba(255,255,255,0.08)'}}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-300" /> : <ChevronDown className="w-4 h-4 text-gray-300" />}
            </button>
          )}
        </div>
      </div>
      
      {isExpanded && (
        <div className="px-5 pb-5">
          {latestVital ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl p-4" style={{background:'rgba(255,255,255,0.06)'}}>
                  <div className="flex items-center gap-2 mb-2">
                    <Heart className={`w-5 h-5 text-${hrStatus.color}-500`} />
                    <span className="text-sm text-gray-400">Heart Rate</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-white">{latestVital.heart_rate}</span>
                    <span className="text-gray-400">BPM</span>
                  </div>
                  <Badge className={`mt-2 bg-${hrStatus.color}-500 text-white`}>
                    {hrStatus.label}
                  </Badge>
                </div>

                {latestVital.oxygen_saturation && (
                  <div className="rounded-xl p-4" style={{background:'rgba(255,255,255,0.06)'}}>
                    <div className="flex items-center gap-2 mb-2">
                      <Activity className="w-5 h-5 text-blue-500" />
                      <span className="text-sm text-gray-400">Oxygen Level</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-white">{latestVital.oxygen_saturation}</span>
                      <span className="text-gray-400">%</span>
                    </div>
                    <Badge className={`mt-2 ${latestVital.oxygen_saturation >= 95 ? 'bg-green-500' : 'bg-orange-500'} text-white`}>
                      {latestVital.oxygen_saturation >= 95 ? 'Normal' : 'Low'}
                    </Badge>
                  </div>
                )}

                {latestVital.blood_pressure_systolic && (
                  <div className="rounded-xl p-4" style={{background:'rgba(255,255,255,0.06)'}}>
                    <div className="flex items-center gap-2 mb-2">
                      <Activity className="w-5 h-5 text-purple-500" />
                      <span className="text-sm text-gray-400">Heart Pressure</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-bold text-white">{latestVital.blood_pressure_systolic}</span>
                      <span className="text-white">/</span>
                      <span className="text-2xl font-bold text-white">{latestVital.blood_pressure_diastolic}</span>
                      <span className="text-gray-400 ml-1">mmHg</span>
                    </div>
                  </div>
                )}
              </div>

              {latestVital.is_vt_episode && (
                <div className="rounded-lg p-3" style={{background:'rgba(251,146,60,0.1)', border:'1.5px solid rgba(251,146,60,0.4)'}}>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-orange-400" />
                    <span className="text-orange-300 font-semibold text-sm">Irregular reading — contact your care provider</span>
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-400 text-center">
                Last updated: {format(new Date(latestVital.recorded_at), 'HH:mm:ss')}
              </p>

              {!emergencyMode && (
                <p className="text-xs text-gray-500 text-center italic">
                  Tap to collapse and save Rook charges
                </p>
              )}

              {/* History toggle */}
              {vitals.length > 1 && (
                <div>
                  <button
                    onClick={() => setShowHistory(!showHistory)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-all"
                    style={{ background: 'rgba(255,255,255,0.05)' }}
                  >
                    <span className="text-gray-300 font-medium">Past Readings ({vitals.length - 1})</span>
                    {showHistory ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                  </button>

                  {showHistory && (
                    <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                      {vitals.slice(1).map(v => (
                        <div key={v.id} className="flex items-center justify-between px-3 py-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
                          <div className="flex items-center gap-3 flex-wrap">
                            <div className="flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5 text-red-400" />
                              <span className="text-white text-sm font-semibold">{v.heart_rate}</span>
                              <span className="text-gray-500 text-xs">BPM</span>
                            </div>
                            {v.blood_pressure_systolic && (
                              <div className="flex items-center gap-1">
                                <Droplet className="w-3.5 h-3.5 text-purple-400" />
                                <span className="text-white text-sm">{v.blood_pressure_systolic}/{v.blood_pressure_diastolic}</span>
                              </div>
                            )}
                            {v.oxygen_saturation && (
                              <div className="flex items-center gap-1">
                                <Wind className="w-3.5 h-3.5 text-blue-400" />
                                <span className="text-white text-sm">{v.oxygen_saturation}%</span>
                              </div>
                            )}
                          </div>
                          <span className="text-xs text-gray-500 flex-shrink-0">{format(new Date(v.recorded_at), 'dd MMM HH:mm')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <Activity className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No health readings available</p>
              <p className="text-xs mt-1 opacity-60">Connect a wearable to start tracking</p>
            </div>
          )}
        </div>
      )}

      {!isExpanded && !emergencyMode && (
        <div className="px-5 pb-4">
          <p className="text-sm text-center" style={{color:'rgba(255,255,255,0.45)'}}>
            {latestVital ? (
              <><Heart className="w-4 h-4 inline mr-1 text-red-400" />{latestVital.heart_rate} BPM — tap to expand</>
            ) : (
              'Tap to view readings'
            )}
          </p>
        </div>
      )}
    </div>
  );
}