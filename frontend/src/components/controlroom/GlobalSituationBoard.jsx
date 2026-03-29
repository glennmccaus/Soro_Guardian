import React from "react";
import { format } from "date-fns";

const AGENTS = [
  { key: "soro",    label: "SORO",    role: "Companion",   color: "rgb(212,175,55)",  icon: "✨" },
  { key: "koda",    label: "KODA",    role: "Triage",      color: "rgb(34,197,94)",   icon: "🩺" },
  { key: "poohbah", label: "POOHBAH", role: "Analysis",    color: "rgb(167,139,250)", icon: "🔬" },
  { key: "jayda",   label: "JAYDA",   role: "Infra",       color: "rgb(244,114,182)", icon: "🛡️" },
  { key: "nelson",  label: "NELSON",  role: "Continuity",  color: "rgb(52,211,153)",  icon: "🔄" },
];

function AgentPill({ agent, status }) {
  const statusColor = {
    online:   "rgb(34,197,94)",
    degraded: "rgb(251,146,60)",
    offline:  "rgb(239,68,68)",
    unknown:  "rgb(100,116,139)",
  }[status] || "rgb(100,116,139)";

  const statusLabel = {
    online: "ACTIVE", degraded: "DEGRADED", offline: "OFFLINE", unknown: "UNKNOWN"
  }[status] || "UNKNOWN";

  return (
    <div className="flex items-center justify-between px-3 py-2 rounded-lg"
      style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${agent.color}25` }}>
      <div className="flex items-center gap-2">
        <span style={{ fontSize: "14px" }}>{agent.icon}</span>
        <div>
          <div className="font-bold" style={{ color: agent.color, fontSize: "11px", letterSpacing: "0.05em" }}>{agent.label}</div>
          <div className="text-gray-500" style={{ fontSize: "9px" }}>{agent.role}</div>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <div className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor, boxShadow: status === "online" ? `0 0 5px ${statusColor}` : "none" }} />
        <span style={{ color: statusColor, fontSize: "9px", fontWeight: 700, letterSpacing: "0.08em" }}>{statusLabel}</span>
      </div>
    </div>
  );
}

export default function GlobalSituationBoard({ systemStatuses, triageEvents, driftAlerts, spineEvents, lastRefresh }) {
  const getAgentStatus = (key) => systemStatuses.find(s => s.component === key)?.status || "unknown";

  const emergencies = triageEvents.filter(t => t.triage_status === "red").length;
  const watching    = triageEvents.filter(t => t.triage_status === "yellow").length;
  const openDrifts  = driftAlerts.filter(d => !d.admin_reviewed).length;
  const critDrifts  = driftAlerts.filter(d => d.severity === "critical" && !d.admin_reviewed).length;

  const systemHealth = emergencies > 0 ? "EMERGENCY" : openDrifts > 0 ? "WATCH" : "NOMINAL";
  const healthColor  = { EMERGENCY: "rgb(239,68,68)", WATCH: "rgb(251,191,36)", NOMINAL: "rgb(34,197,94)" }[systemHealth];

  return (
    <div className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(212,175,55,0.15)" }}>
      <div className="flex flex-col lg:flex-row gap-4">

        {/* System Health Beacon */}
        <div className="flex items-center gap-4 flex-shrink-0">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto"
              style={{ background: `${healthColor}15`, border: `2px solid ${healthColor}`, boxShadow: `0 0 20px ${healthColor}40` }}>
              <span style={{ fontSize: "26px" }}>{systemHealth === "EMERGENCY" ? "🚨" : systemHealth === "WATCH" ? "⚠️" : "✅"}</span>
            </div>
            <div className="mt-1 font-bold" style={{ color: healthColor, fontSize: "10px", letterSpacing: "0.1em" }}>{systemHealth}</div>
          </div>

          {/* Live counts */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "EMERGENCIES",  value: emergencies,            color: emergencies > 0 ? "rgb(239,68,68)" : "rgb(34,197,94)" },
              { label: "WATCHING",     value: watching,               color: watching > 0 ? "rgb(251,191,36)" : "rgb(34,197,94)" },
              { label: "OPEN DRIFTS",  value: openDrifts,             color: openDrifts > 0 ? "rgb(251,146,60)" : "rgb(34,197,94)" },
              { label: "SPINE EVENTS", value: spineEvents.length,     color: "rgb(14,165,233)" },
            ].map(s => (
              <div key={s.label} className="rounded-lg px-3 py-2 text-center" style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${s.color}25`, minWidth: "70px" }}>
                <div className="font-black" style={{ color: s.color, fontSize: "20px", lineHeight: 1 }}>{s.value}</div>
                <div className="text-gray-500 mt-0.5" style={{ fontSize: "8px", letterSpacing: "0.08em" }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="hidden lg:block w-px self-stretch" style={{ background: "rgba(255,255,255,0.06)" }} />

        {/* Agent Status Grid */}
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {AGENTS.map(a => (
            <AgentPill key={a.key} agent={a} status={getAgentStatus(a.key)} />
          ))}
        </div>

        {/* Last refresh */}
        {lastRefresh && (
          <div className="flex-shrink-0 self-end text-right">
            <div className="text-gray-600" style={{ fontSize: "9px" }}>LAST SYNC</div>
            <div className="text-gray-400 font-mono" style={{ fontSize: "11px" }}>{format(lastRefresh, "HH:mm:ss")}</div>
          </div>
        )}
      </div>
    </div>
  );
}