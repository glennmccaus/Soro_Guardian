import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import {
  Shield, ShieldAlert, ShieldCheck, AlertTriangle,
  CheckCircle2, Activity, Zap, Clock, RefreshCw,
  X, TrendingUp, Brain, Eye, BarChart3
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDistanceToNow, format } from 'date-fns';

const GRAVITY_CONFIG = {
  1: {
    label: 'Persistent',
    textColor: 'text-yellow-400',
    borderColor: 'border-yellow-500/50',
    bgColor: 'bg-yellow-500/10',
    badgeBg: 'bg-yellow-600',
    icon: Shield,
  },
  2: {
    label: 'Critical',
    textColor: 'text-orange-400',
    borderColor: 'border-orange-500/50',
    bgColor: 'bg-orange-500/10',
    badgeBg: 'bg-orange-600',
    icon: ShieldAlert,
  },
  3: {
    label: 'Emergency Lock',
    textColor: 'text-red-400',
    borderColor: 'border-red-600/60',
    bgColor: 'bg-red-600/15',
    badgeBg: 'bg-red-700',
    icon: AlertTriangle,
  },
};

const RESOLUTION_METHODS = [
  { value: 'user_acknowledgement', label: 'User confirmed safe' },
  { value: 'clinical_confirmation', label: 'Clinical confirmation received' },
  { value: 'emergency_response', label: 'Emergency response completed' },
];

const ENGINE_LAYERS = [
  { name: 'Event Gravity', active: true, desc: 'Critical events cannot expire or be silently dropped' },
  { name: 'Three-Clock Rule', active: true, desc: 'event_time → detection_time → escalation_time tracked' },
  { name: 'Clinical Memory', active: true, desc: 'Personal baseline + recent events + 90-day patterns' },
  { name: 'Trajectory Risk', active: true, desc: 'HR velocity across 1h / 24h / 7d windows' },
  { name: 'Inertia Detection', active: true, desc: 'Near-miss accumulation overrides sub-threshold logic' },
  { name: 'Shadow Triage', active: false, desc: 'Independent secondary risk evaluator' },
  { name: 'Two-Channel Guardian', active: false, desc: 'Watchdog channel monitoring system health' },
  { name: 'Dead-Man Heartbeat', active: false, desc: 'Frozen pipeline detection' },
];

function LatencyDisplay({ event }) {
  if (!event.timestamp) return null;
  const eventTime = new Date(event.timestamp);
  const detectionTime = event.detection_time ? new Date(event.detection_time) : null;
  const escalationTime = event.escalation_time ? new Date(event.escalation_time) : null;

  const detectionLatency = detectionTime ? ((detectionTime - eventTime) / 1000).toFixed(0) : null;
  const escalationLatency = (detectionTime && escalationTime)
    ? ((escalationTime - detectionTime) / 1000).toFixed(0)
    : null;
  const totalLatency = escalationTime ? ((escalationTime - eventTime) / 1000).toFixed(0) : null;

  return (
    <div className="mt-2 flex flex-wrap gap-3 text-xs">
      <span className="text-gray-500">
        <span className="text-gray-400">Event: </span>
        {format(eventTime, 'HH:mm:ss')}
      </span>
      {detectionLatency !== null && (
        <span className={parseInt(detectionLatency) > 20 ? 'text-orange-400' : 'text-gray-400'}>
          Detection: +{detectionLatency}s
        </span>
      )}
      {escalationLatency !== null && (
        <span className={parseInt(escalationLatency) > 30 ? 'text-orange-400' : 'text-gray-400'}>
          Escalation: +{escalationLatency}s
        </span>
      )}
      {totalLatency !== null && (
        <span className={parseInt(totalLatency) > 60 ? 'text-red-400 font-semibold' : 'text-gray-400'}>
          Total: {totalLatency}s {parseInt(totalLatency) > 60 ? '⚠ exceeds 60s' : ''}
        </span>
      )}
    </div>
  );
}

function MemoryPanel({ memory, onRefresh, refreshing }) {
  if (!memory) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400" />
            Clinical Memory
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-gray-400">
            <p className="mb-3">No clinical memory snapshot computed yet.</p>
            <Button onClick={onRefresh} disabled={refreshing} size="sm">
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Compute Now
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const multiplierColor = memory.memory_multiplier >= 3
    ? 'text-red-400'
    : memory.memory_multiplier >= 2
      ? 'text-orange-400'
      : memory.memory_multiplier >= 1.3
        ? 'text-yellow-400'
        : 'text-green-400';

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400" />
            Clinical Memory
          </CardTitle>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500">
              {memory.computed_at ? formatDistanceToNow(new Date(memory.computed_at), { addSuffix: true }) : ''}
            </span>
            <Button onClick={onRefresh} disabled={refreshing} size="sm" variant="outline">
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Memory Multiplier — the headline number */}
        <div className="p-3 rounded-lg bg-gray-800/60 border border-gray-700 text-center">
          <div className={`text-4xl font-bold ${multiplierColor}`}>
            ×{memory.memory_multiplier?.toFixed(2)}
          </div>
          <div className="text-xs text-gray-400 mt-1">Memory Multiplier</div>
          <div className="text-xs text-gray-500 mt-0.5">
            clinical_risk × <span className={multiplierColor}>{memory.memory_multiplier?.toFixed(2)}</span> × trajectory × latency_factor
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Baseline */}
          <div className="p-3 rounded-lg bg-gray-800/40 border border-gray-700">
            <div className="text-xs font-semibold text-blue-400 mb-2 uppercase tracking-wide">Baseline (30d)</div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">HR mean</span>
                <span className="text-white">{memory.baseline_hr_mean > 0 ? `${memory.baseline_hr_mean} bpm` : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">HR std dev</span>
                <span className="text-white">{memory.baseline_hr_std > 0 ? `±${memory.baseline_hr_std}` : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">SpO2 mean</span>
                <span className="text-white">{memory.baseline_spo2_mean > 0 ? `${memory.baseline_spo2_mean}%` : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Data points</span>
                <span className="text-white">{memory.baseline_data_points || 0}</span>
              </div>
            </div>
          </div>

          {/* Recent Events */}
          <div className="p-3 rounded-lg bg-gray-800/40 border border-gray-700">
            <div className="text-xs font-semibold text-orange-400 mb-2 uppercase tracking-wide">
              Recent Events (72h) ×{memory.recent_event_multiplier?.toFixed(2)}
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">ICD shocks</span>
                <span className={memory.recent_shock_count > 0 ? 'text-red-400 font-bold' : 'text-white'}>
                  {memory.recent_shock_count || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Arrhythmias</span>
                <span className={memory.recent_arrhythmia_count > 0 ? 'text-orange-400' : 'text-white'}>
                  {memory.recent_arrhythmia_count || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Missed meds</span>
                <span className={memory.recent_missed_medications > 0 ? 'text-yellow-400' : 'text-white'}>
                  {memory.recent_missed_medications || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Critical events</span>
                <span className="text-white">{memory.recent_critical_events || 0}</span>
              </div>
            </div>
          </div>

          {/* Trajectory */}
          <div className="p-3 rounded-lg bg-gray-800/40 border border-gray-700">
            <div className="text-xs font-semibold text-green-400 mb-2 uppercase tracking-wide">
              Trajectory ×{memory.trajectory_score?.toFixed(2)}
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">HR velocity 1h</span>
                <span className={Math.abs(memory.trajectory_hr_velocity_1h || 0) > 5 ? 'text-orange-400' : 'text-white'}>
                  {memory.trajectory_hr_velocity_1h > 0 ? '+' : ''}{memory.trajectory_hr_velocity_1h?.toFixed(1) || '0'} bpm/h
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">HR velocity 24h</span>
                <span className="text-white">
                  {memory.trajectory_hr_velocity_24h > 0 ? '+' : ''}{memory.trajectory_hr_velocity_24h?.toFixed(1) || '0'} bpm/h
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">HR velocity 7d</span>
                <span className="text-white">
                  {memory.trajectory_hr_velocity_7d > 0 ? '+' : ''}{memory.trajectory_hr_velocity_7d?.toFixed(1) || '0'} bpm/h
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Inertia score</span>
                <span className={memory.inertia_score > 1.5 ? 'text-yellow-400' : 'text-white'}>
                  ×{memory.inertia_score?.toFixed(2) || '1.00'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Pattern */}
        <div className="p-3 rounded-lg bg-gray-800/40 border border-gray-700">
          <div className="text-xs font-semibold text-indigo-400 mb-2 uppercase tracking-wide">
            Patterns (90d) ×{memory.pattern_factor?.toFixed(2)}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <div className="text-gray-400 text-xs">HR trend slope</div>
              <div className={memory.pattern_hr_trend_slope > 0 ? 'text-yellow-400' : 'text-white'}>
                {memory.pattern_hr_trend_slope > 0 ? '+' : ''}{memory.pattern_hr_trend_slope?.toFixed(2) || '0'} bpm/reading
              </div>
            </div>
            <div>
              <div className="text-gray-400 text-xs">Med adherence</div>
              <div className={memory.pattern_medication_adherence < 0.8 ? 'text-orange-400' : 'text-green-400'}>
                {memory.pattern_medication_adherence > 0
                  ? `${(memory.pattern_medication_adherence * 100).toFixed(0)}%`
                  : 'No data'}
              </div>
            </div>
            <div>
              <div className="text-gray-400 text-xs">Near-misses 24h</div>
              <div className={memory.inertia_near_miss_24h >= 5 ? 'text-red-400 font-bold' : 'text-white'}>
                {memory.inertia_near_miss_24h || 0}
                {memory.inertia_near_miss_24h >= 5 && ' ⚠ inertia threshold'}
              </div>
            </div>
            <div>
              <div className="text-gray-400 text-xs">Near-misses 7d</div>
              <div className={memory.inertia_near_miss_7d >= 15 ? 'text-red-400 font-bold' : 'text-white'}>
                {memory.inertia_near_miss_7d || 0}
                {memory.inertia_near_miss_7d >= 15 && ' ⚠'}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function GuardianEngine() {
  const [gravitationalEvents, setGravitationalEvents] = useState([]);
  const [recentEscalations, setRecentEscalations] = useState([]);
  const [memory, setMemory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [memoryRefreshing, setMemoryRefreshing] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);
  const [resolutionMethod, setResolutionMethod] = useState('user_acknowledgement');
  const [user, setUser] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [allEvents, memSnapshots, currentUser] = await Promise.all([
      base44.entities.SOROEvent.list('-epoch_ms', 300),
      base44.entities.ClinicalMemorySnapshot.list('-computed_at', 1),
      base44.auth.me()
    ]);

    setGravitationalEvents(
      allEvents.filter(e => (e.gravity_level || 0) > 0 && !e.resolved)
    );
    setRecentEscalations(
      allEvents.filter(e => e.event_type === 'gravity_escalation').slice(0, 15)
    );
    setMemory(memSnapshots[0] || null);
    setUser(currentUser);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const runSweep = async () => {
    setSweeping(true);
    await base44.functions.invoke('eventGravityEngine', { check_unresolved: true });
    await loadData();
    setSweeping(false);
  };

  const refreshMemory = async () => {
    setMemoryRefreshing(true);
    await base44.functions.invoke('clinicalMemoryEngine', {});
    await loadData();
    setMemoryRefreshing(false);
  };

  const resolveEvent = async (event) => {
    const now = new Date().toISOString();
    await base44.entities.SOROEvent.update(event.id, {
      resolved: true,
      resolution_method: resolutionMethod,
      resolution_time: now,
      resolution_actor: user?.email || 'user',
      escalation_time: event.escalation_time || now
    });

    await base44.entities.SOROEvent.create({
      event_id: `evt_${Date.now()}_closed`,
      timestamp: now,
      epoch_ms: Date.now(),
      event_type: 'gravitational_event_closed',
      category: 'ai_safety',
      severity: 1,
      priority: 'low',
      user_email: event.user_email || user?.email,
      data: {
        original_event_id: event.event_id || event.id,
        original_event_type: event.event_type,
        gravity_level: event.gravity_level,
        resolution_method: resolutionMethod,
        resolution_actor: user?.email || 'user'
      },
      processed: true,
      flagged: false,
      gravity_level: 0,
      resolved: true
    });

    setResolvingId(null);
    await loadData();
  };

  const stats = {
    level3: gravitationalEvents.filter(e => e.gravity_level === 3).length,
    level2: gravitationalEvents.filter(e => e.gravity_level === 2).length,
    level1: gravitationalEvents.filter(e => e.gravity_level === 1).length,
    total:  gravitationalEvents.length,
  };

  return (
    <div className="p-4 space-y-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: 'rgb(212,175,55)' }}>
            Guardian Engine
          </h1>
          <p className="text-gray-400 mt-1">
            Event Gravity · Clinical Memory · Three-Clock Rule · Trajectory Risk
          </p>
        </div>
        <Button onClick={runSweep} disabled={sweeping} className="gap-2 self-start md:self-auto">
          <RefreshCw className={`w-4 h-4 ${sweeping ? 'animate-spin' : ''}`} />
          {sweeping ? 'Sweeping...' : 'Run Watchdog Sweep'}
        </Button>
      </div>

      {/* Gravity stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Emergency Lock', count: stats.level3, color: 'text-red-400', border: 'border-red-600/40' },
          { label: 'Critical',        count: stats.level2, color: 'text-orange-400', border: 'border-orange-500/40' },
          { label: 'Persistent',      count: stats.level1, color: 'text-yellow-400', border: 'border-yellow-500/40' },
          { label: 'Total Active',    count: stats.total,  color: 'text-white',      border: 'border-blue-500/40' },
        ].map(stat => (
          <Card key={stat.label} className={`border-2 ${stat.border}`}>
            <CardContent className="p-4 text-center">
              <div className={`text-4xl font-bold ${stat.color}`}>{stat.count}</div>
              <div className="text-xs text-gray-400 mt-1">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Active gravitational events */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-400" />
            Active Gravitational Events
            {stats.total > 0 && (
              <span className="text-red-400 text-sm font-normal ml-1">
                — {stats.total} open {stats.total === 1 ? 'case' : 'cases'} require explicit resolution
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-10 text-gray-400">Loading...</div>
          ) : gravitationalEvents.length === 0 ? (
            <div className="text-center py-10 flex flex-col items-center gap-3">
              <ShieldCheck className="w-14 h-14 text-green-400" />
              <p className="text-green-400 font-semibold text-lg">No active gravitational events</p>
              <p className="text-gray-500 text-sm">All serious events have been explicitly resolved</p>
            </div>
          ) : (
            <div className="space-y-3">
              {gravitationalEvents.map(event => {
                const gc = GRAVITY_CONFIG[event.gravity_level];
                if (!gc) return null;
                const GIcon = gc.icon;
                const isResolving = resolvingId === event.id;

                return (
                  <div
                    key={event.id}
                    className={`rounded-xl p-4 border-2 ${gc.borderColor} ${gc.bgColor}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <GIcon className={`w-6 h-6 mt-0.5 flex-shrink-0 ${gc.textColor}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`font-bold ${gc.textColor}`}>{gc.label}</span>
                            <Badge className={`${gc.badgeBg} text-white text-xs`}>
                              Level {event.gravity_level}
                            </Badge>
                            <span className="text-gray-300 font-mono text-sm">{event.event_type}</span>
                          </div>

                          <div className="text-gray-400 text-sm mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {event.timestamp && formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                            {event.user_email && <span className="ml-2 text-gray-500">· {event.user_email}</span>}
                          </div>

                          <LatencyDisplay event={event} />

                          {event.gravity_triggers?.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {event.gravity_triggers.map((t, i) => (
                                <span
                                  key={i}
                                  className="text-xs bg-gray-700/70 text-gray-300 px-2 py-0.5 rounded-full"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}

                          {isResolving && (
                            <div className="mt-3 p-3 bg-gray-800 rounded-lg border border-gray-600">
                              <p className="text-sm text-gray-300 mb-2 font-medium">
                                Select resolution path — this action is logged and cannot be undone:
                              </p>
                              <div className="space-y-2">
                                {RESOLUTION_METHODS.map(m => (
                                  <label key={m.value} className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="radio"
                                      value={m.value}
                                      checked={resolutionMethod === m.value}
                                      onChange={(e) => setResolutionMethod(e.target.value)}
                                    />
                                    <span className="text-sm text-gray-300">{m.label}</span>
                                  </label>
                                ))}
                              </div>
                              <div className="flex gap-2 mt-3">
                                <Button
                                  size="sm"
                                  onClick={() => resolveEvent(event)}
                                  className="flex-1 gap-1"
                                >
                                  <CheckCircle2 className="w-4 h-4" /> Confirm Resolution
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setResolvingId(null)}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {!isResolving && (
                        <Button
                          size="sm"
                          onClick={() => setResolvingId(event.id)}
                          className="flex-shrink-0"
                        >
                          Resolve
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Clinical Memory */}
      <MemoryPanel memory={memory} onRefresh={refreshMemory} refreshing={memoryRefreshing} />

      {/* Recent escalations */}
      {recentEscalations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-400" />
              Recent Gravity Escalations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {recentEscalations.map(e => (
                <div
                  key={e.id}
                  className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0"
                >
                  <div>
                    <span className="text-sm text-orange-400 font-medium">
                      Level {e.data?.gravity_level} event escalated
                    </span>
                    <span className="text-gray-500 text-sm ml-2">
                      — unresolved for {Math.round((e.data?.unresolved_duration_ms || 0) / 1000)}s
                    </span>
                  </div>
                  <span className="text-xs text-gray-600 flex-shrink-0 ml-4">
                    {e.timestamp && formatDistanceToNow(new Date(e.timestamp), { addSuffix: true })}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Architecture status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-400" />
            Safety Architecture Stack
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {ENGINE_LAYERS.map(layer => (
              <div
                key={layer.name}
                className="flex items-start gap-3 p-3 rounded-lg bg-gray-800/40"
              >
                <div
                  className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                    layer.active ? 'bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.8)]' : 'bg-gray-600'
                  }`}
                />
                <div>
                  <div className={`text-sm font-medium ${layer.active ? 'text-white' : 'text-gray-500'}`}>
                    {layer.name}
                  </div>
                  <div className="text-xs text-gray-500">{layer.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-gray-800/60 border border-gray-700">
            <p className="text-xs text-gray-400 font-mono">
              effective_risk = (base_risk × baseline_deviation × memory_multiplier × trajectory_score × latency_factor) / (clinical_confidence × system_confidence)
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}