import React from "react";

const DRIFT_AGENTS = ["soro", "koda", "poohbah", "jayda", "nelson"];
const AGENT_META = {
  soro:    { icon: "✨", color: "rgb(212,175,55)"  },
  koda:    { icon: "🩺", color: "rgb(34,197,94)"   },
  poohbah: { icon: "🔬", color: "rgb(167,139,250)" },
  jayda:   { icon: "🛡️", color: "rgb(244,114,182)" },
  nelson:  { icon: "🔄", color: "rgb(52,211,153)"  },
};

export default function DriftMonitor({ driftAlerts }) {
  const getAgentDrift = (agentKey) => {
    const alerts = driftAlerts.filter(d => d.agent === agentKey && !d.admin_reviewed);
    if (alerts.length === 0) return { status: "OK", color: "rgb(34,197,94)", label: "OK", count: 0 };
    const hasCritical = alerts.some(d => d.severity === "critical");
    return {
      status: hasCritical ? "CRITICAL" : "WARNING",
      color: hasCritical ? "rgb(239,68,68)" : "rgb(251,146,60)",
      label: hasCritical ? "CRITICAL" : "WARNING",
      count: alerts.length,
    };
  };

  const allOk = DRIFT_AGENTS.every(a => getAgentDrift(a).status === "OK");

  return (
    <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Drift Monitor</div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: allOk ? "rgb(34,197,94)" : "rgb(239,68,68)", boxShadow: `0 0 4px ${allOk ? "rgb(34,197,94)" : "rgb(239,68,68)"}` }} />
          <span style={{ color: allOk ? "rgb(34,197,94)" : "rgb(239,68,68)", fontSize: "9px", fontWeight: 700 }}>
            {allOk ? "STABLE" : "ANOMALY"}
          </span>
        </div>
      </div>

      <div className="flex gap-2">
        {DRIFT_AGENTS.map(key => {
          const drift = getAgentDrift(key);
          const meta = AGENT_META[key];
          return (
            <div key={key} className="flex-1 rounded-lg p-2 text-center"
              style={{ background: `${drift.color}10`, border: `1px solid ${drift.color}30` }}>
              <div style={{ fontSize: "12px" }}>{meta.icon}</div>
              <div className="font-black mt-0.5" style={{ color: drift.color, fontSize: "8px", letterSpacing: "0.06em" }}>{drift.label}</div>
              {drift.count > 0 && (
                <div style={{ color: drift.color, fontSize: "8px" }}>{drift.count}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}