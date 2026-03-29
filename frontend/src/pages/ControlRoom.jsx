import React, { useState, useEffect, useRef, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Moon, Sun, RefreshCw } from "lucide-react";
import { computeSlope, riskLevel } from "@/components/controlroom/TrajectoryEngine";
import GlobalSituationBoard from "@/components/controlroom/CRGlobalBoard.jsx";
import CaseRadar from "@/components/controlroom/CRCaseRadar.jsx";
import AgentIntelPanel from "@/components/controlroom/CRAgentIntel.jsx";
import ExceptionRadar from "@/components/controlroom/CRExceptionRadar.jsx";
import LiveEventTimeline from "@/components/controlroom/CRTimeline.jsx";
import SystemHealthFooter from "@/components/controlroom/CRSystemFooter.jsx";
import CRConsensus from "@/components/controlroom/CRConsensus.jsx";
import CREmergencyStop from "@/components/controlroom/CREmergencyStop.jsx";
import CRStateHistory from "@/components/controlroom/CRStateHistory.jsx";

// ── Agents (SORO only — internal agents not exposed) ─────────────────────────
const DEFAULT_AGENTS = [
  { name: "SORO",  status: "ACTIVE",     intent: "Coordinating triage pipeline",  next: "Route vitals",          confidence: 0.93, urgency: "LOW" },
  { name: "JAYDA", status: "ANALYSING",  intent: "Evaluating stroke risk signal",  next: "Request speech sample", confidence: 0.82, urgency: "MEDIUM" },
  { name: "ECHO",  status: "MONITORING", intent: "Monitoring emotional state",      next: "Log mood baseline",     confidence: 0.78, urgency: "LOW" },
  { name: "KODA",  status: "GUARDING",   intent: "Triage gate active",             next: "Evaluate next vitals",  confidence: 0.90, urgency: "HIGH" },
];

const AGENT_THOUGHTS = {
  SORO:  [
    { intent: "Coordinating triage pipeline",   next: "Route vitals to triage gate",      urgency: "LOW" },
    { intent: "Monitoring all active cases",     next: "Maintain vitals stream",            urgency: "LOW" },
    { intent: "Emergency threshold watch",       next: "Prepare escalation path",           urgency: "HIGH" },
  ],
  JAYDA: [
    { intent: "Evaluating stroke risk signal",  next: "Request speech sample",             urgency: "MEDIUM" },
    { intent: "Drift threshold monitoring",      next: "Log alert if >20%",                 urgency: "MEDIUM" },
    { intent: "Trajectory correlation active",   next: "Publish risk score",                urgency: "HIGH" },
  ],
  ECHO:  [
    { intent: "Monitoring emotional state",      next: "Log mood baseline",                 urgency: "LOW" },
    { intent: "Stress signal detected",          next: "Flag for SORO review",              urgency: "MEDIUM" },
    { intent: "Voice pattern analysis",          next: "Update emotion model",              urgency: "LOW" },
  ],
  KODA:  [
    { intent: "Triage gate active",             next: "Evaluate next vitals",              urgency: "HIGH" },
    { intent: "Baseline comparison running",    next: "Flag deviation > 2σ",               urgency: "MEDIUM" },
    { intent: "Yellow case re-evaluating",      next: "Escalate if no improvement",        urgency: "HIGH" },
  ],
};

// ── Demo patient seed ─────────────────────────────────────────────────────────
const DEMO_CASES = [
  { id: 1, name: "Helen Parker",   hr: 122, spo2: 91, battery: 39, status: "emergency", location: "Home",     baselineHR: 75, hrHistory: [110,114,117,120,122] },
  { id: 2, name: "Max Brennan",    hr: 108, spo2: 94, battery: 42, status: "watch",     location: "Work",     baselineHR: 72, hrHistory: [96,100,104,106,108] },
  { id: 3, name: "Doris Chen",     hr:  78, spo2: 97, battery: 81, status: "stable",    location: "Home",     baselineHR: 76, hrHistory: [76,77,77,78,78] },
  { id: 4, name: "Arthur Walsh",   hr:  92, spo2: 95, battery: 23, status: "watch",     location: "Clinic",   baselineHR: 80, hrHistory: [88,89,90,91,92] },
  { id: 5, name: "Margaret Liu",   hr:  68, spo2: 99, battery: 90, status: "stable",    location: "Home",     baselineHR: 68, hrHistory: [68,68,67,68,68] },
  { id: 6, name: "Frank Okafor",   hr:  84, spo2: 96, battery: 55, status: "stable",    location: "Hospital", baselineHR: 82, hrHistory: [82,83,83,84,84] },
];

function buildCases(triageEvents) {
  if (!triageEvents || triageEvents.length === 0) return DEMO_CASES;
  return triageEvents.slice(0, 8).map((t, i) => ({
    id: t.id, name: t.user_email?.split("@")[0] || `Patient ${i + 1}`,
    hr: t.vitals_snapshot?.heart_rate || 75,
    spo2: t.vitals_snapshot?.oxygen_saturation,
    battery: null, location: "Unknown", lastUpdate: 0,
    status: t.triage_status === "red" ? "emergency" : t.triage_status === "yellow" ? "watch" : "stable",
    baselineHR: 70, hrHistory: [75],
  }));
}

// ── Exception seeder ──────────────────────────────────────────────────────────
function seedExceptions(cases) {
  const ex = [];
  cases.forEach(c => {
    if (c.battery !== null && c.battery < 25) ex.push({ id: `bat-${c.id}`, msg: `⚠ Battery <25% — ${c.name}`, type: "warn" });
    if (c.spo2 !== null && c.spo2 < 93)       ex.push({ id: `spo-${c.id}`, msg: `⚠ Low SpO₂ — ${c.name} (${c.spo2}%)`, type: "critical" });
    if (c.status === "emergency")               ex.push({ id: `sos-${c.id}`, msg: `🚨 EMERGENCY — ${c.name}`, type: "critical" });
  });
  return ex.slice(0, 5);
}

export default function ControlRoom() {
  const [cases,        setCases]        = useState(DEMO_CASES.map(c => ({ ...c, lastUpdate: 0, trajectory: null })));
  const [agents,       setAgents]       = useState(DEFAULT_AGENTS);
  const [events,       setEvents]       = useState([]);
  const [exceptions,   setExceptions]   = useState([]);
  const [calmMode,     setCalmMode]     = useState(false);
  const [connected,    setConnected]    = useState(true);
  const [vitals,       setVitals]       = useState([]);
  const [takeover,     setTakeover]     = useState(false);
  const [stateHistory, setStateHistory] = useState([]);
  const [showHistory,  setShowHistory]  = useState(false);

  // ── Save a timestamped snapshot ───────────────────────────────────────────
  const saveSnapshot = useCallback((label = "Auto", triggerBy = "system") => {
    setStateHistory(prev => [...prev, {
      ts: new Date().toISOString(),
      label,
      triggerBy,
      cases: JSON.parse(JSON.stringify(cases)),
      agents: JSON.parse(JSON.stringify(agents)),
      vitals: JSON.parse(JSON.stringify(vitals)),
    }].slice(-100)); // keep last 100
  }, [cases, agents, vitals]);

  // ── Restore a snapshot ────────────────────────────────────────────────────
  const restoreSnapshot = useCallback((snap) => {
    setCases(snap.cases);
    setAgents(snap.agents);
    setVitals(snap.vitals);
    const ts = new Date().toLocaleTimeString("en-AU", { hour12: false });
    setEvents(prev => [...prev, { ts, source: "HUMAN", msg: `↩ State restored to ${snap.ts}` }].slice(-300));
  }, []);

  // ── Auto-snapshot every 30s ───────────────────────────────────────────────
  useEffect(() => {
    const snap = setInterval(() => saveSnapshot("Auto"), 30000);
    return () => clearInterval(snap);
  }, [saveSnapshot]);

  // ── Load real data ────────────────────────────────────────────────────────
  const loadBackend = useCallback(async () => {
    try {
      const [te, vs] = await Promise.all([
        base44.entities.TriageEvent.list("-timestamp", 20),
        base44.entities.VitalSign.list("-recorded_at", 50),
      ]);
      if (te && te.length > 0) setCases(buildCases(te).map(c => ({ ...c, lastUpdate: 0, trajectory: null })));
      if (vs) setVitals(vs);
      setConnected(true);
    } catch { setConnected(false); }
  }, []);

  useEffect(() => { loadBackend(); }, []);

  // ── Live SOROEvent spine subscription ────────────────────────────────────
  useEffect(() => {
    const unsub = base44.entities.SOROEvent.subscribe((ev) => {
      if (ev.type !== "create") return;
      const d = ev.data;
      const ts = new Date().toLocaleTimeString("en-AU", { hour12: false });
      setEvents(prev => [...prev, { ts, source: d.agent?.toUpperCase() || "SYSTEM", msg: d.event_type?.replace(/_/g, " ") }].slice(-300));
    });
    return unsub;
  }, []);

  // ── Simulation tick (3s) — paused during human takeover ─────────────────
  useEffect(() => {
    const tick = setInterval(() => {
      if (takeover) return;
      const ts = new Date().toLocaleTimeString("en-AU", { hour12: false });

      setCases(prev => {
        const updated = prev.map(c => {
          const delta  = Math.floor(Math.random() * 5) - 1;
          const newHR  = Math.max(40, Math.min(200, c.hr + delta));
          const hist   = [...(c.hrHistory || [c.hr]), newHR].slice(-10);
          const slope  = computeSlope(hist);
          const pred5  = newHR + slope * 5;
          const status = riskLevel(pred5, c.baselineHR || 70);
          return { ...c, hr: newHR, hrHistory: hist, status, lastUpdate: 0, trajectory: { slope, predictedHR: pred5, risk: status } };
        });
        setExceptions(seedExceptions(updated));
        return updated;
      });

      setAgents(prev => prev.map(a => {
        const pool    = AGENT_THOUGHTS[a.name] || [];
        const thought = pool[Math.floor(Math.random() * pool.length)] || {};
        const newConf = Math.min(1, Math.max(0.5, a.confidence + (Math.random() * 0.06 - 0.03)));
        setEvents(e => [...e, { ts, source: a.name, msg: `[${Math.round(newConf * 100)}%] ${thought.intent || a.intent}` }].slice(-300));
        return { ...a, confidence: newConf, intent: thought.intent || a.intent, next: thought.next || a.next, urgency: thought.urgency || a.urgency };
      }));
    }, 3000);
    return () => clearInterval(tick);
  }, [takeover]);

  // ── Nobody-Forgotten watchdog (30s) ──────────────────────────────────────
  useEffect(() => {
    const wd = setInterval(() => {
      const ts = new Date().toLocaleTimeString("en-AU", { hour12: false });
      setCases(prev => {
        const updated = prev.map(c => ({ ...c, lastUpdate: (c.lastUpdate || 0) + 30 }));
        updated.filter(c => c.lastUpdate > 60).forEach(c => {
          setEvents(e => [...e, { ts, source: "WATCHDOG", msg: `⚠ Telemetry silence >60s — ${c.name}` }].slice(-300));
        });
        return updated;
      });
    }, 30000);
    return () => clearInterval(wd);
  }, []);

  const lostTelemetry = cases.filter(c => c.lastUpdate > 60).length;
  const hasAlert = cases.some(c => c.status === "emergency");

  return (
    <>
      <style>{`
        .cr2-root {
          display: grid;
          grid-template-rows: 90px auto 1fr auto 120px 70px;
          grid-template-areas:
            "global"
            "exceptions"
            "middle"
            "consensus"
            "timeline"
            "footer";
          height: calc(100vh - 72px);
          min-height: 700px;
          background: #080c12;
          color: #e2e8f0;
          overflow: hidden;
          font-family: 'Courier New', Courier, monospace;
        }
        .cr2-global     { grid-area: global;     border-bottom: 1px solid rgba(255,255,255,0.07); }
        .cr2-exceptions { grid-area: exceptions; }
        .cr2-middle     { grid-area: middle;     display: grid; grid-template-columns: 320px 1fr; overflow: hidden; }
        .cr2-timeline   { grid-area: timeline;   background: #0b0f18; border-top: 1px solid rgba(255,255,255,0.06); }
        .cr2-footer     { grid-area: footer;     border-top: 1px solid rgba(255,255,255,0.07); }
        .cr2-cases      { background: #0d1420; border-right: 1px solid rgba(255,255,255,0.06); overflow-y: auto; padding: 8px; }
        .cr2-agents     { background: #080c12; overflow-y: auto; padding: 10px; }
        @keyframes cr2-pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        .cr2-lost-banner {
          position: fixed; top: 0; left: 0; right: 0; z-index: 9999;
          background: #7f1d1d; color: #fecaca; text-align: center;
          padding: 6px; font-size: 13px; font-weight: 700; letter-spacing: 2px;
          animation: cr2-pulse 1s infinite;
        }
      `}</style>

      {!connected && <div className="cr2-lost-banner">⚠ CONNECTION LOST — DISPLAYING LAST KNOWN DATA</div>}

      <CREmergencyStop
        takeover={takeover}
        onTakeover={() => {
          saveSnapshot("Pre-Takeover", "human");
          setTakeover(true);
          const ts = new Date().toLocaleTimeString("en-AU", { hour12: false });
          setEvents(prev => [...prev, { ts, source: "HUMAN", msg: "⏸ AI AGENTS PAUSED — Human operator paused all agent activity." }].slice(-300));
        }}
        onRelease={() => {
          setTakeover(false);
          const ts = new Date().toLocaleTimeString("en-AU", { hour12: false });
          setEvents(prev => [...prev, { ts, source: "HUMAN", msg: "▶ AI control resumed by human operator." }].slice(-300));
        }}
      />

      <CRStateHistory
        history={stateHistory}
        onRestore={restoreSnapshot}
        open={showHistory}
        onClose={() => setShowHistory(false)}
      />

      <div className="cr2-root">
        {/* ── BAND 1: GLOBAL SITUATION BOARD ── */}
        <div className="cr2-global">
          <GlobalSituationBoard
            cases={cases} agents={agents} onSync={loadBackend}
            calmMode={calmMode} onCalmToggle={() => setCalmMode(v => !v)}
            takeover={takeover}
            onEmergencyStop={() => {
              saveSnapshot("Pre-Takeover", "human");
              setTakeover(true);
            }}
            onResumeAI={() => setTakeover(false)}
            onShowHistory={() => setShowHistory(true)}
            snapshotCount={stateHistory.length}
          />
        </div>

        {/* ── EXCEPTION RADAR ── */}
        <div className="cr2-exceptions">
          <ExceptionRadar exceptions={exceptions} onDismiss={(id) => setExceptions(prev => prev.filter(e => e.id !== id))} />
        </div>

        {/* ── BAND 2: CASE RADAR + AGENT INTEL ── */}
        <div className="cr2-middle">
          <div className="cr2-cases">
            <CaseRadar cases={cases} calmMode={calmMode} />
          </div>
          <div className="cr2-agents">
            <AgentIntelPanel agents={agents} vitals={vitals} />
          </div>
        </div>

        {/* ── BAND 3: AGENT CONSENSUS ── */}
        <div style={{ gridArea: "consensus" }}>
          <CRConsensus cases={cases} vitals={vitals} />
        </div>

        {/* ── BAND 4: LIVE EVENT TIMELINE ── */}
        <div className="cr2-timeline">
          <LiveEventTimeline events={events} />
        </div>

        {/* ── BAND 4: SYSTEM HEALTH FOOTER ── */}
        <div className="cr2-footer">
          <SystemHealthFooter cases={cases} agents={agents} lostTelemetry={lostTelemetry} hasAlert={hasAlert} />
        </div>
      </div>
    </>
  );
}