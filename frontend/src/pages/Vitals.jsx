import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, Activity, Droplet, Wind, Plus, RefreshCw, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subDays } from 'date-fns';
import VitalEntryForm from '@/components/vitals/VitalEntryForm';

const TOOLTIP_STYLE = { backgroundColor: 'rgb(13,18,48)', border: '1px solid rgba(212,175,55,0.3)', borderRadius: 10, color: 'white' };

const getHRStatus = (hr) => {
  if (!hr) return { label: 'No data', color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/20' };
  if (hr < 40 || hr > 150) return { label: 'Critical', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' };
  if (hr < 60 || hr > 100) return { label: 'Abnormal', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' };
  return { label: 'Normal', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' };
};

const getBPStatus = (s) => {
  if (!s) return { label: 'No data', color: 'text-gray-400' };
  if (s >= 140) return { label: 'High', color: 'text-red-400' };
  if (s < 90) return { label: 'Low', color: 'text-orange-400' };
  return { label: 'Normal', color: 'text-green-400' };
};

const getO2Status = (o) => {
  if (!o) return { label: 'No data', color: 'text-gray-400' };
  if (o < 90) return { label: 'Critical', color: 'text-red-400' };
  if (o < 95) return { label: 'Low', color: 'text-orange-400' };
  return { label: 'Normal', color: 'text-green-400' };
};

export default function Vitals() {
  const [vitals, setVitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [activeChart, setActiveChart] = useState('heartRate');

  useEffect(() => { loadVitals(); }, []);

  const loadVitals = async () => {
    setLoading(true);
    const data = await base44.entities.VitalSign.list('-recorded_at', 200);
    setVitals(data);
    setLoading(false);
  };

  const latest = vitals[0];
  const hrStatus = getHRStatus(latest?.heart_rate);
  const bpStatus = getBPStatus(latest?.blood_pressure_systolic);
  const o2Status = getO2Status(latest?.oxygen_saturation);

  const chartData = vitals
    .filter(v => new Date(v.recorded_at) >= subDays(new Date(), 30))
    .map(v => ({
      date: format(new Date(v.recorded_at), 'MMM dd HH:mm'),
      heartRate: v.heart_rate,
      systolic: v.blood_pressure_systolic,
      diastolic: v.blood_pressure_diastolic,
      oxygen: v.oxygen_saturation,
    }))
    .reverse();

  const charts = [
    { key: 'heartRate', label: 'Heart Rate', unit: 'BPM', color: 'rgb(248,113,113)', icon: Heart },
    { key: 'systolic', label: 'Blood Pressure', unit: 'mmHg', color: 'rgb(167,139,250)', icon: Droplet },
    { key: 'oxygen', label: 'Oxygen', unit: '%', color: 'rgb(96,165,250)', icon: Wind },
  ];

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold soro-gold-text">My Vitals</h1>
            <p className="text-gray-400 text-sm mt-1">All your recorded health readings</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={loadVitals} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setShowForm(true)}
              style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)', fontWeight: 700 }}
            >
              <Plus className="w-4 h-4 mr-1" /> Add Reading
            </Button>
          </div>
        </div>

        {/* Latest Reading Cards */}
        {latest && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card className="soro-card">
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-1">
                  <Heart className="w-4 h-4 text-red-400" />
                  <span className="text-xs text-gray-400">Heart Rate</span>
                </div>
                <p className="text-3xl font-bold text-white">{latest.heart_rate || '—'}</p>
                <p className="text-xs text-gray-500">BPM</p>
                <Badge className={`mt-2 text-xs ${hrStatus.bg} ${hrStatus.color} ${hrStatus.border}`}>{hrStatus.label}</Badge>
              </CardContent>
            </Card>

            <Card className="soro-card">
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-1">
                  <Droplet className="w-4 h-4 text-purple-400" />
                  <span className="text-xs text-gray-400">Blood Pressure</span>
                </div>
                {latest.blood_pressure_systolic ? (
                  <>
                    <p className="text-2xl font-bold text-white">{latest.blood_pressure_systolic}<span className="text-sm text-gray-400">/{latest.blood_pressure_diastolic}</span></p>
                    <p className="text-xs text-gray-500">mmHg</p>
                    <Badge className={`mt-2 text-xs ${bpStatus.color}`}>{bpStatus.label}</Badge>
                  </>
                ) : <p className="text-gray-500 text-sm mt-2">Not recorded</p>}
              </CardContent>
            </Card>

            <Card className="soro-card">
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-1">
                  <Wind className="w-4 h-4 text-blue-400" />
                  <span className="text-xs text-gray-400">Oxygen</span>
                </div>
                {latest.oxygen_saturation ? (
                  <>
                    <p className="text-3xl font-bold text-white">{latest.oxygen_saturation}</p>
                    <p className="text-xs text-gray-500">SpO2 %</p>
                    <Badge className={`mt-2 text-xs ${o2Status.color}`}>{o2Status.label}</Badge>
                  </>
                ) : <p className="text-gray-500 text-sm mt-2">Not recorded</p>}
              </CardContent>
            </Card>

            <Card className="soro-card">
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-1">
                  <Activity className="w-4 h-4 text-green-400" />
                  <span className="text-xs text-gray-400">Total Readings</span>
                </div>
                <p className="text-3xl font-bold text-white">{vitals.length}</p>
                <p className="text-xs text-gray-500">all time</p>
                <p className="text-xs text-gray-500 mt-2">{format(new Date(latest.recorded_at), 'dd MMM HH:mm')}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Chart */}
        {chartData.length > 1 && (
          <Card className="soro-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-base">Trends — Last 30 Days</CardTitle>
                <div className="flex gap-2">
                  {charts.map(c => (
                    <button
                      key={c.key}
                      onClick={() => setActiveChart(c.key)}
                      className="text-xs px-3 py-1 rounded-full transition-all"
                      style={{
                        background: activeChart === c.key ? c.color : 'rgba(255,255,255,0.07)',
                        color: activeChart === c.key ? 'rgb(10,14,39)' : 'rgba(255,255,255,0.6)',
                        fontWeight: activeChart === c.key ? 700 : 400,
                      }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {(() => {
                const chart = charts.find(c => c.key === activeChart);
                return (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chart.color} stopOpacity={0.4} />
                          <stop offset="95%" stopColor={chart.color} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} />
                      <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area type="monotone" dataKey={chart.key} stroke={chart.color} strokeWidth={2} fill="url(#chartGrad)" name={`${chart.label} (${chart.unit})`} />
                    </AreaChart>
                  </ResponsiveContainer>
                );
              })()}
            </CardContent>
          </Card>
        )}

        {/* History List */}
        <Card className="soro-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Reading History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><RefreshCw className="w-6 h-6 animate-spin text-[rgb(197,158,80)]" /></div>
            ) : vitals.length === 0 ? (
              <div className="text-center py-10">
                <Activity className="w-12 h-12 mx-auto mb-3 text-gray-600" />
                <p className="text-gray-400">No vitals recorded yet</p>
                <Button onClick={() => setShowForm(true)} className="mt-4" style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)', fontWeight: 700 }}>
                  Add First Reading
                </Button>
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {vitals.map(v => (
                  <div key={v.id} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <Heart className="w-4 h-4 text-red-400" />
                        <span className="font-bold text-white">{v.heart_rate}</span>
                        <span className="text-xs text-gray-500">BPM</span>
                      </div>
                      {v.blood_pressure_systolic && (
                        <div className="flex items-center gap-1.5">
                          <Droplet className="w-4 h-4 text-purple-400" />
                          <span className="text-white text-sm">{v.blood_pressure_systolic}/{v.blood_pressure_diastolic}</span>
                          <span className="text-xs text-gray-500">mmHg</span>
                        </div>
                      )}
                      {v.oxygen_saturation && (
                        <div className="flex items-center gap-1.5">
                          <Wind className="w-4 h-4 text-blue-400" />
                          <span className="text-white text-sm">{v.oxygen_saturation}%</span>
                        </div>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-gray-400">{format(new Date(v.recorded_at), 'dd MMM yyyy')}</p>
                      <p className="text-xs text-gray-500">{format(new Date(v.recorded_at), 'HH:mm')}</p>
                      <Badge className="text-[10px] mt-1 bg-gray-500/10 text-gray-400">{v.source || 'manual'}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      </div>

      {showForm && (
        <VitalEntryForm
          onSave={() => { setShowForm(false); loadVitals(); }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}