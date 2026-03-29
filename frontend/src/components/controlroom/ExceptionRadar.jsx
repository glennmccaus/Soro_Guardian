import React from "react";
import { format } from "date-fns";
import { AlertTriangle, Clock } from "lucide-react";

const PRIORITY_STYLES = {
  critical: { border: "rgba(239,68,68,0.4)",   bg: "rgba(239,68,68,0.08)",   color: "rgb(239,68,68)",   dot: "rgb(239,68,68)",   label: "CRITICAL" },
  high:     { border: "rgba(251,146,60,0.35)",  bg: "rgba(251,146,60,0.07)",  color: "rgb(251,146,60)",  dot: "rgb(251,146,60)",  label: "HIGH" },
  warning:  { border: "rgba(251,191,36,0.3)",   bg: "rgba(251,191,36,0.06)",  color: "rgb(251,191,36)",  dot: "rgb(251,191,36)",  label: "WARN" },
  info:     { border: "rgba(99,102,241,0.25)",  bg: "rgba(99,102,241,0.05)",  color: "rgb(99,102,241)",  dot: "rgb(99,102,241)",  label: "INFO" },
};

function buildExceptions(triageEvents, driftAlerts, systemStatuses) {
  const exceptions = [];

  // Red triage events
  triageEvents.filter(t => t.triage_status === "red" && !t.poohbah_reviewed).forEach(t => {
    exceptions.push({
      id: `triage-${t.id}`,
      priority: "critical",
      icon: "🚨",
      title: "RED TRIAGE",
      detail: t.escalation_reason || `User: ${t.user_email}`,
      time: t.timestamp,
      source: "Koda",
    });
  });

  // Yellow triage events
  triageEvents.filter(t => t.triage_status === "yellow" && !t.poohbah_reviewed).forEach(t => {
    exceptions.push({
      id: `triage-y-${t.id}`,
      priority: "warning",
      icon: "⚠️",
      title: "YELLOW TRIAGE",
      detail: t.escalation_reason || `User: ${t.user_email}`,
      time: t.timestamp,
      source: "Koda",
    });
  });

  // Critical drift alerts
  driftAlerts.filter(d => !d.admin_reviewed && d.severity === "critical").forEach(d => {
    exceptions.push({
      id: `drift-c-${d.id}`,
      priority: "critical",
      icon: "💥",
      title: `DRIFT: ${d.agent?.toUpperCase()}`,
      detail: d.description?.slice(0, 70) || d.drift_type,
      time: d.detected_at,
      source: "Drift Catcher",
    });
  });

  // Warning drift alerts
  driftAlerts.filter(d => !d.admin_reviewed && d.severity === "warning").forEach(d => {
    exceptions.push({
      id: `drift-w-${d.id}`,
      priority: "high",
      icon: "⚡",
      title: `DRIFT: ${d.agent?.toUpperCase()}`,
      detail: d.description?.slice(0, 70) || d.drift_type,
      time: d.detected_at,
      source: "Drift Catcher",
    });
  });

  // Agent alerts
  systemStatuses.filter(s => s.alert_flag).forEach(s => {
    exceptions.push({
      id: `agent-${s.id}`,
      priority: "high",
      icon: "🔔",
      title: `${s.component?.toUpperCase()} ALERT`,
      detail: s.alert_message || `${s.component} requires attention`,
      time: s.last_check,
      source: "Jayda",
    });
  });

  // Offline agents
  systemStatuses.filter(s => s.status === "offline").forEach(s => {
    exceptions.push({
      id: `offline-${s.id}`,
      priority: "critical",
      icon: "💀",
      title: `${s.component?.toUpperCase()} OFFLINE`,
      detail: `Agent is not responding`,
      time: s.last_check,
      source: "System",
    });
  });

  // Sort: critical first
  const order = { critical: 0, high: 1, warning: 2, info: 3 };
  return exceptions.sort((a, b) => (order[a.priority] ?? 9) - (order[b.priority] ?? 9));
}

export default function ExceptionRadar({ triageEvents, driftAlerts, systemStatuses }) {
  const exceptions = buildExceptions(triageEvents, driftAlerts, systemStatuses);

  return (
    <div className="flex flex-col h-full gap-2">
      <div className="flex items-center justify-between px-1 mb-1">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Exception Radar</div>
        {exceptions.length > 0 && (
          <div className="px-2 py-0.5 rounded-full text-xs font-bold"
            style={{ background: "rgba(239,68,68,0.15)", color: "rgb(239,68,68)", border: "1px solid rgba(239,68,68,0.3)" }}>
            {exceptions.length}
          </div>
        )}
      </div>

      {exceptions.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 rounded-xl"
          style={{ background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.15)" }}>
          <div className="text-2xl">✅</div>
          <div className="text-green-400 font-bold" style={{ fontSize: "11px", letterSpacing: "0.06em" }}>ALL CLEAR</div>
          <div className="text-gray-600" style={{ fontSize: "10px" }}>No exceptions detected</div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5" style={{ maxHeight: "480px" }}>
        {exceptions.map(ex => {
          const style = PRIORITY_STYLES[ex.priority] || PRIORITY_STYLES.info;
          return (
            <div key={ex.id} className="rounded-lg p-2.5"
              style={{ background: style.bg, border: `1px solid ${style.border}` }}>
              <div className="flex items-start gap-2">
                <span style={{ fontSize: "13px", lineHeight: 1, marginTop: "1px" }}>{ex.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-black" style={{ color: style.color, fontSize: "9px", letterSpacing: "0.1em" }}>{ex.title}</span>
                    {ex.time && <span className="text-gray-600 flex-shrink-0" style={{ fontSize: "8px" }}>{format(new Date(ex.time), "HH:mm")}</span>}
                  </div>
                  <div className="text-gray-300 mt-0.5" style={{ fontSize: "10px", lineHeight: 1.4 }}>{ex.detail}</div>
                  <div className="text-gray-600 mt-0.5" style={{ fontSize: "8px" }}>via {ex.source}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}