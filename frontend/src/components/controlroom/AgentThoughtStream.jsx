import React from "react";
import { format } from "date-fns";

const AGENT_META = {
  soro:    { label: "SORO",    color: "rgb(212,175,55)",  icon: "✨", domain: "User Companion" },
  koda:    { label: "KODA",    color: "rgb(34,197,94)",   icon: "🩺", domain: "Triage Gate" },
  poohbah: { label: "POOHBAH", color: "rgb(167,139,250)", icon: "🔬", domain: "Baseline Library" },
  jayda:   { label: "JAYDA",   color: "rgb(244,114,182)", icon: "🛡️", domain: "Infrastructure" },
  nelson:  { label: "NELSON",  color: "rgb(52,211,153)",  icon: "🔄", domain: "Continuity Layer" },
};

// Derive agent "thought" from most recent spine events per agent
function deriveThought(agentKey, spineEvents, systemStatuses, driftAlerts) {
  const recentEvents = spineEvents.filter(e => e.agent === agentKey).slice(0, 3);
  const status = systemStatuses.find(s => s.component === agentKey);
  const agentDrifts = driftAlerts.filter(d => d.agent === agentKey && !d.admin_reviewed);

  let intent = "Monitoring system state";
  let nextAction = "Awaiting incoming data";
  let urgency = "LOW";
  let lastSeen = null;

  if (recentEvents.length > 0) {
    const latest = recentEvents[0];
    lastSeen = latest.timestamp;

    const typeMap = {
      vital_recorded:      { intent: "Processing biometric data",        next: "Compare against baselines",    urgency: "LOW"    },
      triage_result:       { intent: "Evaluating triage outcome",         next: "Log result to spine",          urgency: "MEDIUM" },
      triage_escalation:   { intent: "Escalating to Poohbah",            next: "Transmit vitals snapshot",     urgency: "HIGH"   },
      deep_analysis:       { intent: "Running pattern analysis",          next: "Update baseline library",      urgency: "MEDIUM" },
      soro_warning:        { intent: "Warning threshold reached",         next: "Notify user and carer",        urgency: "HIGH"   },
      soro_escalation:     { intent: "Escalation protocol engaged",       next: "Activate emergency response",  urgency: "CRITICAL" },
      emergency_activated: { intent: "Emergency in progress",             next: "Coordinate response chain",    urgency: "CRITICAL" },
      medication_missed:   { intent: "Missed medication detected",        next: "Send reminder notification",   urgency: "MEDIUM" },
      baseline_updated:    { intent: "Refreshing baseline reference",     next: "Propagate to Koda",            urgency: "LOW"    },
      drift_detected:      { intent: "Drift anomaly identified",          next: "Log DriftAlert to spine",      urgency: "HIGH"   },
      device_sync:         { intent: "Syncing wearable telemetry",        next: "Route to triage pipeline",     urgency: "LOW"    },
      continuity_event:    { intent: "Mirroring conversation state",      next: "Update warm standby snapshot", urgency: "LOW"    },
      infrastructure_event:{ intent: "Infrastructure event detected",     next: "Assess system health impact",  urgency: "MEDIUM" },
      agent_action:        { intent: "Processing agent directive",        next: "Await confirmation",           urgency: "LOW"    },
    };

    const mapped = typeMap[latest.event_type];
    if (mapped) { intent = mapped.intent; nextAction = mapped.next; urgency = mapped.urgency; }
    else if (latest.data?.summary) { intent = latest.data.summary.slice(0, 60); }
  }

  if (agentDrifts.length > 0) {
    urgency = agentDrifts.some(d => d.severity === "critical") ? "CRITICAL" : "HIGH";
    intent = `Drift detected: ${agentDrifts[0].description?.slice(0, 50) || agentDrifts[0].drift_type}`;
    nextAction = agentDrifts[0].recommended_action?.slice(0, 50) || "Escalate to Jayda";
  }

  if (status?.alert_flag) {
    urgency = "HIGH";
    intent = status.alert_message?.slice(0, 60) || intent;
  }

  return { intent, nextAction, urgency, lastSeen };
}

const URGENCY_COLOR = {
  LOW:      "rgb(100,116,139)",
  MEDIUM:   "rgb(99,102,241)",
  HIGH:     "rgb(251,146,60)",
  CRITICAL: "rgb(239,68,68)",
};

export default function AgentThoughtStream({ spineEvents, systemStatuses, driftAlerts }) {
  return (
    <div className="flex flex-col gap-2 h-full">
      <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 px-1">Agent Intelligence</div>
      {Object.entries(AGENT_META).map(([key, meta]) => {
        const { intent, nextAction, urgency, lastSeen } = deriveThought(key, spineEvents, systemStatuses, driftAlerts);
        const uc = URGENCY_COLOR[urgency];
        return (
          <div key={key} className="rounded-xl p-3 flex-1"
            style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${meta.color}20` }}>
            {/* Agent header */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span style={{ fontSize: "13px" }}>{meta.icon}</span>
                <span className="font-black" style={{ color: meta.color, fontSize: "11px", letterSpacing: "0.08em" }}>{meta.label}</span>
                <span className="text-gray-600" style={{ fontSize: "9px" }}>{meta.domain}</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: uc, boxShadow: urgency !== "LOW" ? `0 0 4px ${uc}` : "none" }} />
                <span style={{ color: uc, fontSize: "8px", fontWeight: 700, letterSpacing: "0.1em" }}>{urgency}</span>
              </div>
            </div>

            {/* Intent */}
            <div className="space-y-1">
              <div>
                <div className="text-gray-600" style={{ fontSize: "8px", letterSpacing: "0.06em", marginBottom: "1px" }}>INTENT</div>
                <div className="text-white" style={{ fontSize: "11px", lineHeight: 1.4 }}>{intent}</div>
              </div>
              <div>
                <div className="text-gray-600" style={{ fontSize: "8px", letterSpacing: "0.06em", marginBottom: "1px" }}>NEXT ACTION</div>
                <div style={{ color: meta.color, fontSize: "10px", lineHeight: 1.4 }}>{nextAction}</div>
              </div>
            </div>

            {lastSeen && (
              <div className="text-gray-700 mt-1.5" style={{ fontSize: "8px" }}>
                Last event: {format(new Date(lastSeen), "HH:mm:ss")}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}