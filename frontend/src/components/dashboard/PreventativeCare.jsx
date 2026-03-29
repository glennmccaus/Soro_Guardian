import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer
} from 'recharts';
import { TrendingDown, TrendingUp, Minus, ShieldCheck, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { subDays, format } from 'date-fns';

const CARD = { background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.08)', borderRadius: 16 };
const TOOLTIP_STYLE = { backgroundColor: 'rgb(13,18,48)', border: '1px solid rgba(212,175,55,0.3)', borderRadius: 10, color: 'white' };

// Thresholds — values approaching these get flagged
const THRESHOLDS = {
  heartRate:  { warnHigh: 95,  critHigh: 100, warnLow: 65,  critLow: 60,  unit: 'BPM',  label: 'Heart Rate' },
  systolic:   { warnHigh: 130, critHigh: 140, warnLow: 95,  critLow: 90,  unit: 'mmHg', label: 'Systolic BP' },
  diastolic:  { warnHigh: 85,  critHigh: 90,  warnLow: 65,  critLow: 60,  unit: 'mmHg', label: 'Diastolic BP' },
  oxygen:     { warnHigh: null, critHigh: null, warnLow: 94,  critLow: 90,  unit: '%',    label: 'SpO₂' },
};

// Linear regression slope over array of values
function calcSlope(values) {
  const n = values.length;
  if (n < 3) return 0;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  values.forEach((y, x) => {
    num += (x - xMean) * (y - yMean);
    den += (x - xMean) ** 2;
  });
  return den === 0 ? 0 : num / den;
}

// Project value N steps ahead
function project(values, steps = 5) {
  const slope = calcSlope(values);
  const last = values[values.length - 1];
  return last + slope * steps;
}

function analyseMetric(chartData, key, thresholds) {
  const vals = chartData.map(d => d[key]).filter(v => v != null && !isNaN(v));
  if (vals.length < 3) return null;

  const latest = vals[vals.length - 1];
  const slope = calcSlope(vals);
  const projected = project(vals, 7); // 7 readings ahead
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;

  let warning = null;

  // Approaching HIGH threshold
  if (thresholds.critHigh != null) {
    const gapToCrit = thresholds.critHigh - latest;
    const gapToWarn = thresholds.warnHigh - latest;
    if (slope > 0 && projected >= thresholds.critHigh && latest < thresholds.critHigh) {
      warning = { direction: 'high', severity: 'alert', message: `Trending toward critical high (${thresholds.critHigh} ${thresholds.unit})`, projected };
    } else if (slope > 0 && projected >= thresholds.warnHigh && latest < thresholds.warnHigh) {
      warning = { direction: 'high', severity: 'watch', message: `Creeping toward elevated range (${thresholds.warnHigh} ${thresholds.unit})`, projected };
    }
  }

  // Approaching LOW threshold
  if (!warning && thresholds.critLow != null) {
    if (slope < 0 && projected <= thresholds.critLow && latest > thresholds.critLow) {
      warning = { direction: 'low', severity: 'alert', message: `Trending toward critical low (${thresholds.critLow} ${thresholds.unit})`, projected };
    } else if (slope < 0 && projected <= thresholds.warnLow && latest > thresholds.warnLow) {
      warning = { direction: 'low', severity: 'watch', message: `Drifting toward low range (${thresholds.warnLow} ${thresholds.unit})`, projected };
    }
  }

  return { latest, slope, projected, mean, warning, vals };
}

function TrendIcon({ slope }) {
  const abs = Math.abs(slope);
  if (abs < 0.3) return <Minus className="w-4 h-4 text-gray-400" />;
  if (slope > 0) return <TrendingUp className="w-4 h-4 text-orange-400" />;
  return <TrendingDown className="w-4 h-4 text-blue-400" />;
}

function MetricTrendCard({ label, unit, analysis, thresholds, chartData, dataKey, color }) {
  const [expanded, setExpanded] = useState(false);
  if (!analysis) return null;

  const { latest, slope, projected, warning, vals } = analysis;

  const miniData = chartData
    .filter(d => d[dataKey] != null)
    .slice(-14)
    .map((d, i) => ({ i, value: d[dataKey], date: d.date }));

  const severityStyle = warning?.severity === 'alert'
    ? { border: '1.5px solid rgba(248,113,113,0.5)', background: 'rgba(248,113,113,0.06)' }
    : warning?.severity === 'watch'
    ? { border: '1.5px solid rgba(251,191,36,0.5)', background: 'rgba(251,191,36,0.05)' }
    : { border: '1.5px solid rgba(74,222,128,0.3)', background: 'rgba(74,222,128,0.04)' };

  return (
    <div className="rounded-xl p-3" style={severityStyle}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <TrendIcon slope={slope} />
          <span className="text-sm font-semibold text-white">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-white">{latest.toFixed(0)}<span className="text-xs text-gray-400 ml-1">{unit}</span></span>
          {warning && (
            <button onClick={() => setExpanded(!expanded)} className="p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.08)' }}>
              {expanded ? <ChevronUp className="w-3 h-3 text-gray-400" /> : <ChevronDown className="w-3 h-3 text-gray-400" />}
            </button>
          )}
        </div>
      </div>

      {warning && (
        <div className="flex items-start gap-2 mt-1 mb-2">
          <AlertTriangle className={`w-3 h-3 mt-0.5 flex-shrink-0 ${warning.severity === 'alert' ? 'text-red-400' : 'text-yellow-400'}`} />
          <p className={`text-xs ${warning.severity === 'alert' ? 'text-red-300' : 'text-yellow-300'}`}>{warning.message}</p>
        </div>
      )}

      {expanded && miniData.length > 2 && (
        <div className="mt-2">
          <ResponsiveContainer width="100%" height={90}>
            <LineChart data={miniData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 9 }} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 9 }} domain={['auto', 'auto']} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              {thresholds.warnHigh  && <ReferenceLine y={thresholds.warnHigh}  stroke="rgba(251,191,36,0.5)" strokeDasharray="4 2" label={{ value: 'Warn ↑', fill: 'rgba(251,191,36,0.7)', fontSize: 8 }} />}
              {thresholds.critHigh  && <ReferenceLine y={thresholds.critHigh}  stroke="rgba(248,113,113,0.6)" strokeDasharray="4 2" label={{ value: 'Crit ↑', fill: 'rgba(248,113,113,0.8)', fontSize: 8 }} />}
              {thresholds.warnLow   && <ReferenceLine y={thresholds.warnLow}   stroke="rgba(251,191,36,0.5)" strokeDasharray="4 2" label={{ value: 'Warn ↓', fill: 'rgba(251,191,36,0.7)', fontSize: 8 }} />}
              {thresholds.critLow   && <ReferenceLine y={thresholds.critLow}   stroke="rgba(248,113,113,0.6)" strokeDasharray="4 2" label={{ value: 'Crit ↓', fill: 'rgba(248,113,113,0.8)', fontSize: 8 }} />}
              <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} name={label} />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-xs text-gray-500 mt-1 text-right">
            7-reading projection: <span className="text-white font-medium">{projected.toFixed(0)} {unit}</span>
          </p>
        </div>
      )}
    </div>
  );
}

export default function PreventativeCare() {
  const [chartData, setChartData] = useState([]);
  const [analyses, setAnalyses] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setIsLoading(true);
    try {
      const vitals = await base44.entities.VitalSign.list('-recorded_at', 200);
      const cutoff = subDays(new Date(), 30);
      const recent = vitals
        .filter(v => new Date(v.recorded_at) >= cutoff)
        .map(v => ({
          date: format(new Date(v.recorded_at), 'MMM dd'),
          timestamp: new Date(v.recorded_at).getTime(),
          heartRate: v.heart_rate,
          systolic: v.blood_pressure_systolic,
          diastolic: v.blood_pressure_diastolic,
          oxygen: v.oxygen_saturation,
        }))
        .sort((a, b) => a.timestamp - b.timestamp);

      setChartData(recent);

      setAnalyses({
        heartRate: analyseMetric(recent, 'heartRate', THRESHOLDS.heartRate),
        systolic:  analyseMetric(recent, 'systolic',  THRESHOLDS.systolic),
        diastolic: analyseMetric(recent, 'diastolic', THRESHOLDS.diastolic),
        oxygen:    analyseMetric(recent, 'oxygen',    THRESHOLDS.oxygen),
      });
    } catch (e) {
      console.error(e);
    }
    setIsLoading(false);
  };

  const warnings = Object.values(analyses).filter(a => a?.warning);
  const alerts   = warnings.filter(a => a.warning.severity === 'alert');
  const watches  = warnings.filter(a => a.warning.severity === 'watch');

  const headerColor = alerts.length > 0
    ? 'rgba(248,113,113,0.6)'
    : watches.length > 0
    ? 'rgba(251,191,36,0.5)'
    : 'rgba(74,222,128,0.4)';

  return (
    <div style={CARD} className="overflow-hidden">
      {/* Header */}
      <div
        className="px-5 py-4 flex items-center justify-between cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
        style={{ borderBottom: isExpanded ? '1px solid rgba(255,255,255,0.06)' : 'none' }}
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" style={{ color: headerColor }} />
          <span className="font-semibold text-white text-base">Preventative Care</span>
          <span className="text-xs text-gray-500">Early trend detection</span>
        </div>
        <div className="flex items-center gap-2">
          {alerts.length > 0 && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(248,113,113,0.15)', color: 'rgb(248,113,113)', border: '1px solid rgba(248,113,113,0.3)' }}>
              {alerts.length} alert{alerts.length > 1 ? 's' : ''}
            </span>
          )}
          {watches.length > 0 && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(251,191,36,0.1)', color: 'rgb(251,191,36)', border: '1px solid rgba(251,191,36,0.3)' }}>
              {watches.length} watch{watches.length > 1 ? 'es' : ''}
            </span>
          )}
          {warnings.length === 0 && !isLoading && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: 'rgba(74,222,128,0.1)', color: 'rgb(74,222,128)', border: '1px solid rgba(74,222,128,0.25)' }}>
              All trends stable
            </span>
          )}
          {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </div>
      </div>

      {isExpanded && (
        <div className="px-5 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <ShieldCheck className="w-8 h-8 animate-pulse text-gray-500" />
            </div>
          ) : chartData.length < 3 ? (
            <div className="text-center py-8 text-gray-500 text-sm">
              Not enough data yet — connect a wearable to enable trend analysis
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">
                Analysing last {chartData.length} readings · Trends projected 7 readings ahead · Tap a flagged metric to see its chart
              </p>
              <MetricTrendCard label="Heart Rate"   unit="BPM"  analysis={analyses.heartRate} thresholds={THRESHOLDS.heartRate} chartData={chartData} dataKey="heartRate" color="rgb(197,158,80)" />
              <MetricTrendCard label="Systolic BP"  unit="mmHg" analysis={analyses.systolic}  thresholds={THRESHOLDS.systolic}  chartData={chartData} dataKey="systolic"  color="rgb(139,92,246)" />
              <MetricTrendCard label="Diastolic BP" unit="mmHg" analysis={analyses.diastolic} thresholds={THRESHOLDS.diastolic} chartData={chartData} dataKey="diastolic" color="rgb(99,179,237)" />
              <MetricTrendCard label="SpO₂"         unit="%"    analysis={analyses.oxygen}    thresholds={THRESHOLDS.oxygen}    chartData={chartData} dataKey="oxygen"    color="rgb(52,211,153)" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}