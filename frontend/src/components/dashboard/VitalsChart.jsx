import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, Heart, Droplet } from 'lucide-react';
import { format, subDays } from 'date-fns';

const CARD = { background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.08)', borderRadius: 16 };
const METRIC = { background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '14px' };
const TOOLTIP_STYLE = { backgroundColor: 'rgb(13,18,48)', border: '1px solid rgba(212,175,55,0.3)', borderRadius: 10, color: 'white' };

export default function VitalsChart() {
  const [vitalsData, setVitalsData] = useState([]);
  const [latestVitals, setLatestVitals] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { loadVitalsData(); }, []);

  const loadVitalsData = async () => {
    setIsLoading(true);
    try {
      const vitals = await base44.entities.VitalSign.list('-recorded_at', 500);
      const thirtyDaysAgo = subDays(new Date(), 30);
      const recent = vitals.filter(v => new Date(v.recorded_at) >= thirtyDaysAgo);

      const chartData = recent.map(v => ({
        date: format(new Date(v.recorded_at), 'MMM dd'),
        timestamp: new Date(v.recorded_at).getTime(),
        heartRate: v.heart_rate,
        systolic: v.blood_pressure_systolic,
        diastolic: v.blood_pressure_diastolic,
        oxygen: v.oxygen_saturation,
      })).sort((a, b) => a.timestamp - b.timestamp);

      setVitalsData(chartData);
      setLatestVitals(vitals[0] || null);
    } catch (e) {
      console.error(e);
    }
    setIsLoading(false);
  };

  const getHRStatus = (hr) => {
    if (!hr) return { label: 'No data', color: 'rgba(255,255,255,0.3)' };
    if (hr < 60) return { label: 'Low', color: 'rgb(251,146,60)' };
    if (hr > 100) return { label: 'Elevated', color: 'rgb(248,113,113)' };
    return { label: 'Normal', color: 'rgb(74,222,128)' };
  };

  const getBPStatus = (s, d) => {
    if (!s || !d) return { label: 'No data', color: 'rgba(255,255,255,0.3)' };
    if (s >= 140 || d >= 90) return { label: 'Elevated', color: 'rgb(248,113,113)' };
    if (s < 90 || d < 60) return { label: 'Low', color: 'rgb(251,146,60)' };
    return { label: 'Normal', color: 'rgb(74,222,128)' };
  };

  if (isLoading) {
    return (
      <div style={CARD} className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5" style={{ color: 'rgb(197,158,80)' }} />
          <span className="font-semibold text-white">Wellness Trends</span>
        </div>
        <div className="h-48 flex items-center justify-center">
          <Activity className="w-8 h-8 animate-pulse" style={{ color: 'rgb(197,158,80)' }} />
        </div>
      </div>
    );
  }

  const hrStatus = getHRStatus(latestVitals?.heart_rate);
  const bpStatus = getBPStatus(latestVitals?.blood_pressure_systolic, latestVitals?.blood_pressure_diastolic);

  return (
    <div style={CARD} className="p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Activity className="w-5 h-5" style={{ color: 'rgb(197,158,80)' }} />
        <span className="font-semibold text-white">Wellness Trends</span>
        <span className="text-xs text-gray-500 ml-1">Last 30 days</span>
      </div>

      {/* Latest snapshot */}
      {latestVitals && (
        <div className="grid grid-cols-3 gap-3">
          <div style={METRIC}>
            <div className="flex items-center gap-1.5 mb-1">
              <Heart className="w-4 h-4 text-red-400" />
              <span className="text-xs text-gray-400">Heart Rate</span>
            </div>
            <p className="text-2xl font-bold text-white">{latestVitals.heart_rate}</p>
            <p className="text-xs text-gray-500">BPM</p>
            <p className="text-xs font-semibold mt-1" style={{ color: hrStatus.color }}>{hrStatus.label}</p>
          </div>

          {latestVitals.blood_pressure_systolic ? (
            <div style={METRIC}>
              <div className="flex items-center gap-1.5 mb-1">
                <Droplet className="w-4 h-4 text-purple-400" />
                <span className="text-xs text-gray-400">Pressure</span>
              </div>
              <p className="text-lg font-bold text-white leading-tight">
                {latestVitals.blood_pressure_systolic}<span className="text-sm text-gray-400">/{latestVitals.blood_pressure_diastolic}</span>
              </p>
              <p className="text-xs text-gray-500">mmHg</p>
              <p className="text-xs font-semibold mt-1" style={{ color: bpStatus.color }}>{bpStatus.label}</p>
            </div>
          ) : <div style={METRIC} className="flex items-center justify-center"><span className="text-xs text-gray-600">No BP data</span></div>}

          {latestVitals.oxygen_saturation ? (
            <div style={METRIC}>
              <div className="flex items-center gap-1.5 mb-1">
                <Activity className="w-4 h-4 text-blue-400" />
                <span className="text-xs text-gray-400">Oxygen</span>
              </div>
              <p className="text-2xl font-bold text-white">{latestVitals.oxygen_saturation}</p>
              <p className="text-xs text-gray-500">%</p>
              <p className="text-xs font-semibold mt-1" style={{ color: latestVitals.oxygen_saturation >= 95 ? 'rgb(74,222,128)' : 'rgb(251,146,60)' }}>
                {latestVitals.oxygen_saturation >= 95 ? 'Normal' : 'Low'}
              </p>
            </div>
          ) : <div style={METRIC} className="flex items-center justify-center"><span className="text-xs text-gray-600">No O₂ data</span></div>}
        </div>
      )}

      {vitalsData.length > 1 ? (
        <>
          {/* Heart Rate chart */}
          <div>
            <p className="text-xs text-gray-400 mb-2 font-medium">Heart Rate (BPM)</p>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={vitalsData}>
                <defs>
                  <linearGradient id="hrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgb(197,158,80)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="rgb(197,158,80)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ color: 'rgb(197,158,80)' }} />
                <Area type="monotone" dataKey="heartRate" stroke="rgb(197,158,80)" strokeWidth={2} fill="url(#hrGrad)" name="BPM" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* BP chart (only if data) */}
          {vitalsData.some(d => d.systolic) && (
            <div>
              <p className="text-xs text-gray-400 mb-2 font-medium">Blood Pressure (mmHg)</p>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={vitalsData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ color: 'rgb(197,158,80)' }} />
                  <Legend wrapperStyle={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }} />
                  <Line type="monotone" dataKey="systolic" stroke="rgb(139,92,246)" strokeWidth={2} dot={false} name="Systolic" />
                  <Line type="monotone" dataKey="diastolic" stroke="rgb(99,179,237)" strokeWidth={2} dot={false} name="Diastolic" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-8">
          <Activity className="w-10 h-10 mx-auto mb-3 opacity-20 text-white" />
          <p className="text-gray-500 text-sm">No trend data yet</p>
          <p className="text-gray-600 text-xs mt-1">Connect a wearable to start seeing your wellness trends</p>
        </div>
      )}
    </div>
  );
}