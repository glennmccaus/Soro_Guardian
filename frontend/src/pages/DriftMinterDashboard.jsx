import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Shield, AlertTriangle, CheckCircle2, RotateCcw, Activity, Zap, Wrench, Timer, ShieldOff, ShieldCheck, Clock } from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

const AGENT_META = {
  poohbah: { icon: '🧪', color: 'rgb(167,139,250)', label: 'Poohbah',  role: 'Code Auditor & Analyst' },
  soro:    { icon: '💛', color: 'rgb(212,175,55)',  label: 'SORO',     role: 'Health Companion' },
  nelson:  { icon: '🩺', color: 'rgb(56,189,248)',  label: 'Nelson',   role: 'Clinical Validator' },
  jayda:   { icon: '💙', color: 'rgb(244,114,182)', label: 'Jayda',    role: 'Emotional Support' },
  koda:    { icon: '🏃', color: 'rgb(74,222,128)',  label: 'Koda',     role: 'Activity Coach' },
};

// ── Countdown timer hook ──────────────────────────────────────────────────────
function useCountdown(expiresAt) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!expiresAt) { setSecondsLeft(0); return; }
    const calc = () => {
      const diff = Math.max(0, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
      setSecondsLeft(diff);
      return diff;
    };
    calc();
    const iv = setInterval(() => { if (calc() <= 0) clearInterval(iv); }, 1000);
    return () => clearInterval(iv);
  }, [expiresAt]);

  const h = Math.floor(secondsLeft / 3600);
  const m = Math.floor((secondsLeft % 3600) / 60);
  const s = secondsLeft % 60;
  const fmt = h > 0
    ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
    : `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;

  return { secondsLeft, formatted: fmt, expired: secondsLeft === 0 && !!expiresAt };
}

// ── Maintenance Panel ─────────────────────────────────────────────────────────
function MaintenancePanel({ maintStatus, onRefresh }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ agent_name: 'poohbah', duration_minutes: 30, reason: '' });
  const [saving, setSaving] = useState(false);
  const [keepaliveLoading, setKeepaliveLoading] = useState({});

  const config = maintStatus?._config || { max_duration_minutes: 120, keepalive_interval_minutes: 30 };

  // Find any currently active maintenance
  const activeEntries = Object.entries(maintStatus || {})
    .filter(([k, v]) => k !== '_config' && v.active);

  const handleEnable = async (e) => {
    e.preventDefault();
    if (!form.reason.trim()) return;
    setSaving(true);
    try {
      await fetch(`${API}/api/agents/maintenance/enable`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      setShowForm(false);
      setForm({ agent_name: 'poohbah', duration_minutes: 30, reason: '' });
      onRefresh();
    } catch (e) { console.error(e); }
    setSaving(false);
  };

  const handleDisable = async (agentName) => {
    if (!window.confirm(`Re-engage drift protection for ${agentName.toUpperCase()} now?`)) return;
    await fetch(`${API}/api/agents/maintenance/disable`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_name: agentName, reason: 'Manually re-engaged by Glenn' }),
    });
    onRefresh();
  };

  const handleKeepalive = async (recordId, agentName) => {
    setKeepaliveLoading(p => ({ ...p, [agentName]: true }));
    try {
      await fetch(`${API}/api/agents/maintenance/keepalive/${recordId}`, { method: 'POST' });
      onRefresh();
    } catch (e) { console.error(e); }
    setKeepaliveLoading(p => ({ ...p, [agentName]: false }));
  };

  return (
    <div data-testid="maintenance-panel" className="rounded-xl overflow-hidden mb-6" style={{ border: activeEntries.length > 0 ? '2px solid rgba(251,191,36,0.5)' : '1.5px solid rgba(100,116,139,0.3)' }}>
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between" style={{ background: activeEntries.length > 0 ? 'rgba(251,191,36,0.1)' : 'rgba(15,23,42,0.8)' }}>
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4" style={{ color: activeEntries.length > 0 ? 'rgb(253,224,71)' : 'rgb(148,163,184)' }} />
          <span className="text-sm font-bold" style={{ color: activeEntries.length > 0 ? 'rgb(253,224,71)' : 'rgb(148,163,184)' }}>
            Maintenance Mode — Dead Man's Switch
          </span>
          {activeEntries.length > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full font-bold" style={{ background: 'rgba(251,191,36,0.2)', color: 'rgb(253,224,71)', border: '1px solid rgba(251,191,36,0.4)' }}>
              {activeEntries.length} ACTIVE
            </span>
          )}
        </div>
        <button
          data-testid="add-maintenance-btn"
          onClick={() => setShowForm(s => !s)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
          style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)', color: 'rgb(253,224,71)' }}
        >
          <ShieldOff className="w-3.5 h-3.5" /> Pause Drift Catcher
        </button>
      </div>

      {/* Explanation */}
      <div className="px-4 py-2" style={{ background: 'rgba(10,14,39,0.6)' }}>
        <p className="text-xs text-gray-500 leading-relaxed">
          <span className="text-yellow-400 font-bold">Protection ON is the resting state.</span> When you need to make changes to an agent, pause its drift catcher here. The dead man's switch means you must stay active — if you walk away or an emergency happens, protection auto re-engages at expiry. You cannot leave it off indefinitely.
        </p>
      </div>

      {/* Enable form */}
      {showForm && (
        <form onSubmit={handleEnable} className="p-4" style={{ background: 'rgba(15,23,42,0.95)', borderTop: '1px solid rgba(251,191,36,0.2)' }}>
          <p className="text-xs text-yellow-300 font-bold mb-3">Pause drift protection for:</p>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <select value={form.agent_name} onChange={e => setForm(f => ({ ...f, agent_name: e.target.value }))}
              className="rounded-lg px-2 py-2 text-sm" style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(251,191,36,0.3)', color: 'white' }}>
              <option value="all">All agents</option>
              {Object.entries(AGENT_META).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
            </select>
            <select value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))}
              className="rounded-lg px-2 py-2 text-sm" style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(251,191,36,0.3)', color: 'white' }}>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
              <option value={120}>2 hours (max)</option>
            </select>
          </div>
          <input value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} required
            placeholder="Reason — what are you changing? (required)" className="w-full rounded-lg px-3 py-2 text-sm mb-3"
            style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(251,191,36,0.2)', color: 'white' }} />
          <div className="p-2 rounded-lg mb-3 text-xs" style={{ background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: 'rgb(252,165,165)' }}>
            Dead man's switch active: you must click "Still Working" every {config.keepalive_interval_minutes} min or protection re-engages automatically.
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg text-sm font-bold"
              style={{ background: 'rgba(251,191,36,0.2)', border: '1px solid rgba(251,191,36,0.5)', color: 'rgb(253,224,71)' }}>
              {saving ? 'Enabling...' : 'Pause Drift Catcher'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-sm text-gray-400">Cancel</button>
          </div>
        </form>
      )}

      {/* Active maintenance entries */}
      {activeEntries.map(([agentName, status]) => (
        <ActiveMaintenanceRow
          key={agentName}
          agentName={agentName}
          status={status}
          config={config}
          onKeepalive={() => handleKeepalive(status.record_id, agentName)}
          onDisable={() => handleDisable(agentName)}
          keepaliveLoading={keepaliveLoading[agentName]}
        />
      ))}

      {activeEntries.length === 0 && !showForm && (
        <div className="px-4 py-3 flex items-center gap-2" style={{ background: 'rgba(34,197,94,0.05)' }}>
          <ShieldCheck className="w-4 h-4 text-green-400" />
          <span className="text-xs text-green-400">All drift catchers active — full protection engaged</span>
        </div>
      )}
    </div>
  );
}

function ActiveMaintenanceRow({ agentName, status, config, onKeepalive, onDisable, keepaliveLoading }) {
  const meta = AGENT_META[agentName] || { icon: '⚙️', label: agentName.toUpperCase(), color: 'rgb(251,191,36)' };
  const { secondsLeft, formatted, expired } = useCountdown(status.expires_at);
  const urgent = secondsLeft > 0 && secondsLeft < 300; // under 5 min — remind to extend

  return (
    <div className="px-4 py-3 flex items-center gap-3 flex-wrap" style={{ background: 'rgba(251,191,36,0.06)', borderTop: '1px solid rgba(251,191,36,0.15)' }}>
      <span className="text-base">{meta.icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-yellow-300">{meta.label} — drift catcher PAUSED</p>
        <p className="text-xs text-gray-500 truncate">{status.reason}</p>
      </div>
      {/* Countdown */}
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg flex-shrink-0" style={{ background: urgent ? 'rgba(220,38,38,0.2)' : 'rgba(15,23,42,0.8)', border: `1px solid ${urgent ? 'rgba(220,38,38,0.5)' : 'rgba(251,191,36,0.3)'}` }}>
        <Timer className="w-3.5 h-3.5" style={{ color: urgent ? 'rgb(252,165,165)' : 'rgb(253,224,71)' }} />
        <span className="text-xs font-mono font-bold" style={{ color: urgent ? 'rgb(252,165,165)' : 'rgb(253,224,71)', animation: urgent ? 'sos-pulse 1s infinite' : 'none' }}>
          {expired ? 'EXPIRED' : formatted}
        </span>
      </div>
      {/* Still Working button */}
      <button
        data-testid={`keepalive-${agentName}`}
        onClick={onKeepalive}
        disabled={keepaliveLoading || expired}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-40"
        style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.4)', color: 'rgb(134,239,172)' }}
        title={`Click every ${config.keepalive_interval_minutes} min to keep maintenance active`}
      >
        <Clock className="w-3.5 h-3.5" /> Still Working
      </button>
      {/* Re-engage protection */}
      <button
        data-testid={`disable-maintenance-${agentName}`}
        onClick={onDisable}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
        style={{ background: 'rgba(37,99,235,0.15)', border: '1px solid rgba(37,99,235,0.4)', color: 'rgb(147,197,253)' }}
      >
        <ShieldCheck className="w-3.5 h-3.5" /> Re-engage Protection
      </button>
    </div>
  );
}

const SEVERITY_CONFIG = {
  none:     { label: 'Clean',    bg: 'rgba(34,197,94,0.1)',   border: 'rgba(34,197,94,0.3)',   text: 'rgb(134,239,172)', icon: CheckCircle2 },
  clean:    { label: 'Clean',    bg: 'rgba(34,197,94,0.1)',   border: 'rgba(34,197,94,0.3)',   text: 'rgb(134,239,172)', icon: CheckCircle2 },
  mild:     { label: 'Mild',     bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.2)',   text: 'rgb(134,239,172)', icon: Shield },
  moderate: { label: 'Moderate', bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.4)',  text: 'rgb(253,224,71)',  icon: AlertTriangle },
  severe:   { label: 'SEVERE',   bg: 'rgba(220,38,38,0.15)',  border: 'rgba(220,38,38,0.5)',   text: 'rgb(252,165,165)', icon: AlertTriangle },
  unknown:  { label: 'No data',  bg: 'rgba(100,116,139,0.1)', border: 'rgba(100,116,139,0.3)', text: 'rgb(148,163,184)', icon: Activity },
};

function AgentStatusCard({ agentName, statusData, recentChecks }) {
  const meta = AGENT_META[agentName] || { icon: '🤖', color: 'rgb(212,175,55)', label: agentName, role: '' };
  const latest = statusData?.latest_check;
  const severity = latest?.drifting ? (latest?.severity || 'moderate') : (latest ? 'clean' : 'unknown');
  const cfg = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.unknown;
  const Icon = cfg.icon;
  const checkpoints = statusData?.checkpoints_saved || 0;

  // Last 10 checks for this agent — mini chart
  const agentChecks = (recentChecks || []).filter(c => c.agent_name === agentName).slice(0, 10);
  const avgScore = agentChecks.length > 0
    ? (agentChecks.reduce((s, c) => s + (c.drift_score || 0), 0) / agentChecks.length).toFixed(1)
    : null;

  return (
    <div
      data-testid={`agent-drift-card-${agentName}`}
      className="rounded-xl p-4 transition-all"
      style={{ background: cfg.bg, border: `1.5px solid ${cfg.border}` }}
    >
      {/* Agent header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl flex-shrink-0"
          style={{ background: `${meta.color}20`, border: `2px solid ${meta.color}40` }}>
          {meta.icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-white text-sm">{meta.label}</p>
          <p className="text-xs text-gray-500">{meta.role}</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1.5 justify-end">
            <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: cfg.text }} />
            <span className="text-xs font-bold" style={{ color: cfg.text }}>{cfg.label}</span>
          </div>
          {latest && (
            <p className="text-xs text-gray-600 mt-0.5">Score: {latest.drift_score}/10</p>
          )}
        </div>
      </div>

      {/* Drift indicators if drifting */}
      {latest?.drifting && latest?.drift_indicators?.length > 0 && (
        <div className="mb-3 p-2 rounded-lg" style={{ background: 'rgba(0,0,0,0.3)' }}>
          <p className="text-xs text-gray-400 font-bold mb-1">Drift detected:</p>
          {latest.drift_indicators.slice(0, 3).map((ind, i) => (
            <p key={i} className="text-xs text-red-300">• {ind}</p>
          ))}
        </div>
      )}

      {/* Nano action taken */}
      {latest?.action && latest.action !== 'none' && (
        <div className="mb-3 px-2 py-1.5 rounded-lg" style={{ background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.25)' }}>
          <p className="text-xs text-purple-300">
            <span className="font-bold">Nano action:</span> {latest.action.toUpperCase()}
          </p>
        </div>
      )}

      {/* Mini score history */}
      {agentChecks.length > 0 && (
        <div className="mb-3">
          <p className="text-xs text-gray-500 mb-1">Recent scores (last {agentChecks.length}): avg {avgScore}/10</p>
          <div className="flex items-end gap-0.5 h-6">
            {agentChecks.reverse().map((c, i) => {
              const score = c.drift_score || 0;
              const h = Math.max(4, (score / 10) * 24);
              const color = score >= 7 ? 'rgb(220,38,38)' : score >= 4 ? 'rgb(234,179,8)' : 'rgb(34,197,94)';
              return (
                <div key={i} className="flex-1 rounded-sm" style={{ height: `${h}px`, background: color, opacity: 0.8 }} title={`Score: ${score}`} />
              );
            })}
          </div>
        </div>
      )}

      {/* Stats footer */}
      <div className="flex items-center justify-between text-xs text-gray-600">
        <span>Checkpoints: {checkpoints}</span>
        {latest && <span>{new Date(latest.created_date).toLocaleTimeString()}</span>}
      </div>
    </div>
  );
}

export default function DriftMinterDashboard() {
  const [allStatus, setAllStatus] = useState({});
  const [recentChecks, setRecentChecks] = useState([]);
  const [maintStatus, setMaintStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, histRes, maintRes] = await Promise.all([
        fetch(`${API}/api/agents/drift/status`).then(r => r.json()),
        fetch(`${API}/api/agents/drift/history?limit=50`).then(r => r.json()),
        fetch(`${API}/api/agents/maintenance/status`).then(r => r.json()),
      ]);
      setAllStatus(statusRes || {});
      setRecentChecks(Array.isArray(histRes) ? histRes : []);
      setMaintStatus(maintRes || {});
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    // Refresh every 15s to keep countdown in sync with backend state
    const iv = setInterval(load, 15000);
    return () => clearInterval(iv);
  }, [load]);

  const driftingAgents = Object.entries(allStatus).filter(([, s]) => s?.latest_check?.drifting);
  const cleanAgents = Object.entries(allStatus).filter(([, s]) => !s?.latest_check?.drifting);

  return (
    <div className="min-h-screen p-4" style={{ background: 'rgb(10,14,39)' }}>
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(167,139,250,0.2)', border: '2px solid rgb(167,139,250)' }}>
              <Shield className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-purple-300">Anti-Drift Monitor</h1>
              <p className="text-xs text-gray-500">Each agent watched by its own dedicated nano AI — real-time</p>
            </div>
          </div>
        </div>
        <button onClick={load} className="p-2.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <RefreshCw className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {/* Summary banner */}
      {!loading && (
        <div className="rounded-xl p-4 mb-4 flex items-center gap-4 flex-wrap" style={{ background: driftingAgents.length > 0 ? 'rgba(220,38,38,0.1)' : 'rgba(34,197,94,0.08)', border: `1.5px solid ${driftingAgents.length > 0 ? 'rgba(220,38,38,0.4)' : 'rgba(34,197,94,0.3)'}` }}>
          <div className={`w-4 h-4 rounded-full flex-shrink-0 ${driftingAgents.length > 0 ? 'bg-red-500' : 'bg-green-500'}`} style={{ boxShadow: driftingAgents.length > 0 ? '0 0 12px rgba(220,38,38,0.8)' : '0 0 8px rgba(34,197,94,0.6)', animation: driftingAgents.length > 0 ? 'sos-pulse 2s infinite' : 'none' }} />
          <div>
            <p className="font-bold text-sm" style={{ color: driftingAgents.length > 0 ? 'rgb(252,165,165)' : 'rgb(134,239,172)' }}>
              {driftingAgents.length > 0
                ? `${driftingAgents.length} agent${driftingAgents.length > 1 ? 's' : ''} showing drift — nano${driftingAgents.length > 1 ? 's' : ''} responding`
                : 'All agents clean — all nanos reporting normal'}
            </p>
            <p className="text-xs text-gray-500">{cleanAgents.length} of {Object.keys(allStatus).length} agents fully on-baseline</p>
          </div>
        </div>
      )}

      {/* MAINTENANCE MODE — Dead Man's Switch */}
      <MaintenancePanel maintStatus={maintStatus} onRefresh={load} />

      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {[['overview','Agent Overview'], ['history','Drift History'], ['howit','How It Works']].map(([v, l]) => (
          <button key={v} onClick={() => setActiveTab(v)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            style={{
              background: activeTab === v ? 'rgba(167,139,250,0.2)' : 'rgba(255,255,255,0.05)',
              border: `1px solid ${activeTab === v ? 'rgba(167,139,250,0.5)' : 'rgba(255,255,255,0.1)'}`,
              color: activeTab === v ? 'rgb(196,181,253)' : 'rgb(156,163,175)',
            }}>{l}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 rounded-full border-4 border-purple-400 border-t-transparent animate-spin" />
        </div>
      ) : activeTab === 'overview' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Object.entries(AGENT_META).map(([name]) => (
            <AgentStatusCard
              key={name}
              agentName={name}
              statusData={allStatus[name]}
              recentChecks={recentChecks}
            />
          ))}
        </div>

      ) : activeTab === 'history' ? (
        <div>
          <p className="text-xs text-gray-500 mb-4">Most recent drift checks across all agents</p>
          {recentChecks.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-8">No drift checks recorded yet. Checks run automatically after every agent response.</p>
          ) : (
            <div className="space-y-2">
              {recentChecks.map(check => {
                const meta = AGENT_META[check.agent_name] || { icon: '🤖', color: 'rgb(212,175,55)' };
                const score = check.drift_score || 0;
                const scoreColor = score >= 7 ? 'rgb(252,165,165)' : score >= 4 ? 'rgb(253,224,71)' : 'rgb(134,239,172)';
                return (
                  <div key={check.id} className="rounded-lg p-3 flex items-center gap-3" style={{ background: 'rgba(15,23,42,0.7)', border: `1px solid ${check.drifting ? 'rgba(220,38,38,0.3)' : 'rgba(34,197,94,0.2)'}` }}>
                    <span className="text-lg">{meta.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white">{check.agent_name?.toUpperCase()} — {check.action?.toUpperCase() || 'OK'}</p>
                      <p className="text-xs text-gray-500 truncate">{check.drift_indicators?.join(' • ') || 'No drift indicators'}</p>
                      <p className="text-xs text-gray-600">{new Date(check.created_date).toLocaleString()}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold font-mono" style={{ color: scoreColor }}>{score}/10</p>
                      <p className="text-xs text-gray-600">{check.severity}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      ) : (
        <div className="space-y-4 max-w-2xl">
          {[
            { title: '1 — Agent self-monitors before every response', body: 'Every agent checks itself against its cheat sheet before sending each message. If it notices drift, it self-corrects silently.' },
            { title: '2 — The Anti-Drift Nano watches independently', body: 'A separate, lightweight AI runs after every agent response. It has no other job. It compares what the agent said against the cheat sheet and scores it 0–10.' },
            { title: '3 — Score 4–6: Nano sends a recovery alert', body: 'If the score is moderate, the nano injects a private recovery message into the conversation — referencing the cheat sheet specifically. The agent reads it and should self-correct.' },
            { title: '4 — Score 7–10: Nano triggers a revert', body: 'If drift is severe and the alert doesn\'t work, only the nano for that specific agent has authority to revert it. The conversation is restored to the last clean checkpoint. No other agent can do this.' },
            { title: '5 — Checkpoints saved after every clean response', body: 'Every time an agent passes a drift check with a score under 4, the current conversation state is saved as a checkpoint. This becomes the rollback target if a revert is ever needed.' },
            { title: '6 — All events logged to the Noteboard', body: 'Every drift detection, alert, and revert is filed to the Agent Noteboard automatically — red for severe, yellow for moderate. Glenn is always informed.' },
          ].map(({ title, body }) => (
            <div key={title} className="rounded-xl p-4" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(167,139,250,0.2)' }}>
              <p className="text-sm font-bold text-purple-300 mb-1">{title}</p>
              <p className="text-sm text-gray-400 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
