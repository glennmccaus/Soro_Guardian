import React from "react";
import { format } from "date-fns";

const AGENTS = [
  { key: "soro",    label: "SORO",    icon: "✨", color: "rgb(212,175,55)",  domain: "Companion"   },
  { key: "koda",    label: "KODA",    icon: "🩺", color: "rgb(34,197,94)",   domain: "Triage"      },
  { key: "poohbah", label: "POOHBAH", icon: "🔬", color: "rgb(167,139,250)", domain: "Analysis"    },
  { key: "jayda",   label: "JAYDA",   icon: "🛡️", color: "rgb(244,114,182)", domain: "Infra"       },
  { key: "nelson",  label: "NELSON",  icon: "🔄", color: "rgb(52,211,153)",  domain: "Continuity"  },
];

const INTENT_MAP = {
  vital_recorded:      { intent: "Processing biometric data",         next: "Compare against baseline",      conf: 0.95 },
  triage_result:       { intent: "Evaluating triage outcome",          next: "Log result to spine",           conf: 0.90 },
  triage_escalation:   { intent: "Escalating to Poohbah",             next: "Transmit vitals snapshot",      conf: 0.88 },
  deep_analysis:       { intent: "Running pattern recognition",        next: "Update baseline library",       conf: 0.85 },
  soro_warning:        { intent: "Warning threshold reached",          next: "Notify user and carer",         conf: 0.92 },
  soro_escalation:     { intent: "Escalation protocol engaged",        next: "Activate emergency response",   conf: 0.99 },
  emergency_activated: { intent: "Emergency mode active",              next: "Coordinate response chain",     conf: 0.99 },
  medication_missed:   { intent: "Missed medication detected",         next: "Send reminder notification",    conf: 0.87 },
  baseline_updated:    { intent: "Refreshing baseline reference",      next: "Propagate updated ranges",      conf: 0.93 },
  drift_detected:      { intent: "Anomaly pattern identified",         next: "Log DriftAlert to spine",       conf: 0.80 },
  device_sync:         { intent: "Syncing wearable telemetry",         next: "Route to triage pipeline",      conf: 0.97 },
  continuity_event:    { intent: "Mirroring conversation state",       next: "Update warm standby",           conf: 0.94 },
  infrastructure_event:{ intent: "Infrastructure event detected",      next: "Assess health impact",          conf: 0.82 },
  conversation:        { intent: "Processing user interaction",        next: "Update context cache",          conf: 0.91 },
};

function AgentTile({ agent, spineEvents, systemStatuses, driftAlerts, calmMode, isEmergency }) {
  const recentEvents = spineEvents.filter(e => e.agent === agent.key).slice(0, 3);
  const status  = systemStatuses.find(s => s.component === agent.key)?.status || "unknown";
  const drifts  = driftAlerts.filter(d => d.agent === agent.key && !d.admin_reviewed);
  const latest  = recentEvents[0];

  let intent   = "Monitoring system state";
  let next     = "Awaiting incoming data";
  let conf     = 0.70;
  let lastSeen = null;

  if (latest) {
    lastSeen = latest.timestamp;
    const mapped = INTENT_MAP[latest.event_type];
    if (mapped) { intent = mapped.intent; next = mapped.next; conf = mapped.conf; }
    else if (latest.data?.summary) { intent = latest.data.summary.slice(0, 55); }
  }

  if (drifts.length > 0) {
    intent = `Drift: ${drifts[0].description?.slice(0, 45) || drifts[0].drift_type}`;
    next   = drifts[0].recommended_action?.slice(0, 45) || "Escalate to Jayda";
    conf   = 0.60;
  }

  const statusColor = { online:"rgb(34,197,94)", degraded:"rgb(251,146,60)", offline:"rgb(239,68,68)", unknown:"rgb(100,116,139)" }[status] || "rgb(100,116,139)";
  const confPct = Math.round(conf * 100);
  const confColor = conf >= 0.85 ? "rgb(34,197,94)" : conf >= 0.70 ? "rgb(251,191,36)" : "rgb(239,68,68)";

  const dimmed = calmMode && !isEmergency;

  return (
    <div className="rounded-xl p-3 flex-1 min-w-0 transition-all duration-500"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: `1px solid ${agent.color}20`,
        opacity: dimmed ? 0.3 : 1,
        transform: calmMode && isEmergency ? "scale(1.01)" : "scale(1)",
      }}>

      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span style={{ fontSize: "12px" }}>{agent.icon}</span>
          <span className="font-black" style={{ color: agent.color, fontSize: "10px", letterSpacing: "0.08em" }}>{agent.label}</span>
          <span className="text-gray-700" style={{ fontSize: "8px" }}>{agent.domain}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor, boxShadow: status === "online" ? `0 0 4px ${statusColor}` : "none" }} />
          <span style={{ color: statusColor, fontSize: "8px", fontWeight: 700 }}>{status.toUpperCase()}</span>
        </div>
      </div>

      {/* Intent */}
      <div className="mb-1.5">
        <div className="text-gray-600" style={{ fontSize: "8px", letterSpacing: "0.06em", marginBottom: "2px" }}>INTENT</div>
        <div className="text-white font-medium" style={{ fontSize: "11px", lineHeight: 1.4 }}>{intent}</div>
      </div>

      {/* Next action */}
      <div className="mb-2">
        <div className="text-gray-600" style={{ fontSize: "8px", letterSpacing: "0.06em", marginBottom: "2px" }}>NEXT</div>
        <div style={{ color: agent.color, fontSize: "10px", lineHeight: 1.3 }}>{next}</div>
      </div>

      {/* Confidence bar */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <div className="text-gray-600" style={{ fontSize: "8px", letterSpacing: "0.06em" }}>CONFIDENCE</div>
          <span style={{ color: confColor, fontSize: "9px", fontWeight: 700 }}>{confPct}%</span>
        </div>
        <div className="w-full rounded-full overflow-hidden" style={{ height: "3px", background: "rgba(255,255,255,0.08)" }}>
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${confPct}%`, background: confColor, boxShadow: `0 0 4px ${confColor}60` }} />
        </div>
      </div>

      {lastSeen && (
        <div className="text-gray-700 mt-1.5" style={{ fontSize: "8px" }}>
          {format(new Date(lastSeen), "HH:mm:ss")}
        </div>
      )}
    </div>
  );
}

export default function AgentIntelligence({ spineEvents, systemStatuses, driftAlerts, calmMode }) {
  const hasEmergency = spineEvents.some(e => e.event_type === "emergency_activated");

  return (
    <div className="flex flex-col h-full">
      <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-0.5">Agent Intelligence</div>
      <div className="flex-1 flex flex-col gap-2 overflow-y-auto">
        {AGENTS.map(a => (
          <AgentTile
            key={a.key}
            agent={a}
            spineEvents={spineEvents}
            systemStatuses={systemStatuses}
            driftAlerts={driftAlerts}
            calmMode={calmMode}
            isEmergency={hasEmergency}
          />
        ))}
      </div>
    </div>
  );
}