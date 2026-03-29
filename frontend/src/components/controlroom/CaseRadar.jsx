import React from "react";
import { formatDistanceToNowStrict } from "date-fns";

// Priority order: emergency > risk > monitoring > stable
const STATUS_PRIORITY = { emergency: 0, risk: 1, monitoring: 2, stable: 3 };
const STATUS_STYLE = {
  emergency: { color: "rgb(239,68,68)",   border: "rgba(239,68,68,0.5)",   bg: "rgba(239,68,68,0.08)",   label: "EMERGENCY", pulse: true },
  risk:      { color: "rgb(251,146,60)",  border: "rgba(251,146,60,0.4)",  bg: "rgba(251,146,60,0.06)",  label: "AT RISK",   pulse: false },
  monitoring:{ color: "rgb(251,191,36)",  border: "rgba(251,191,36,0.3)",  bg: "rgba(251,191,36,0.05)",  label: "MONITORING",pulse: false },
  stable:    { color: "rgb(34,197,94)",   border: "rgba(34,197,94,0.25)",  bg: "rgba(34,197,94,0.04)",   label: "STABLE",    pulse: false },
};

function deriveStatus(t) {
  if (t.triage_status === "red") return "emergency";
  if (t.triage_status === "yellow") return "risk";
  return "stable";
}

function CaseCard({ triage, spineEvents, calmMode }) {
  const status = deriveStatus(triage);
  const style  = STATUS_STYLE[status];
  const isEmergency = status === "emergency";

  // Get last vital from spine for this user
  const lastVital = spineEvents.find(e => e.user_email === triage.user_email && e.event_type === "vital_recorded");
  const hr  = lastVital?.data?.heart_rate  || triage.vitals_snapshot?.heart_rate;
  const spo2= lastVital?.data?.oxygen      || triage.vitals_snapshot?.oxygen_saturation;

  const lastUpdateStr = triage.timestamp
    ? formatDistanceToNowStrict(new Date(triage.timestamp), { addSuffix: true })
    : "unknown";

  return (
    <div
      className="rounded-xl p-3 transition-all duration-500"
      style={{
        background: style.bg,
        border: `1.5px solid ${style.border}`,
        boxShadow: isEmergency ? `0 0 16px ${style.color}30` : "none",
        opacity: calmMode && !isEmergency ? 0.35 : 1,
        transform: calmMode && isEmergency ? "scale(1.02)" : "scale(1)",
      }}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {style.pulse ? (
            <div className="relative w-2.5 h-2.5">
              <div className="w-2.5 h-2.5 rounded-full absolute animate-ping" style={{ background: style.color, opacity: 0.4 }} />
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: style.color }} />
            </div>
          ) : (
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: style.color }} />
          )}
          <span className="font-black" style={{ color: style.color, fontSize: "9px", letterSpacing: "0.1em" }}>{style.label}</span>
        </div>
        <span className="text-gray-600" style={{ fontSize: "8px" }}>{lastUpdateStr}</span>
      </div>

      {/* Patient name */}
      <div className="font-bold text-white mb-1" style={{ fontSize: "12px" }}>
        {triage.user_email?.split("@")[0] || "Unknown Patient"}
      </div>

      {/* Vitals */}
      {(hr || spo2) && (
        <div className="flex gap-3 mb-1">
          {hr  && <span style={{ fontSize: "11px", color: "rgb(251,146,60)" }}>♥ {hr} <span className="text-gray-600" style={{ fontSize: "9px" }}>bpm</span></span>}
          {spo2&& <span style={{ fontSize: "11px", color: "rgb(14,165,233)" }}>O₂ {spo2}<span className="text-gray-600" style={{ fontSize: "9px" }}>%</span></span>}
        </div>
      )}

      {/* Escalation reason */}
      {triage.escalation_reason && (
        <div className="text-gray-400 truncate" style={{ fontSize: "10px" }}>{triage.escalation_reason}</div>
      )}
    </div>
  );
}

export default function CaseRadar({ triageEvents, spineEvents, calmMode }) {
  const sorted = [...triageEvents].sort((a, b) =>
    (STATUS_PRIORITY[deriveStatus(a)] ?? 9) - (STATUS_PRIORITY[deriveStatus(b)] ?? 9)
  );

  return (
    <div className="flex flex-col h-full">
      <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-0.5 flex items-center justify-between">
        <span>Case Radar</span>
        <span className="text-gray-600" style={{ fontSize: "9px" }}>{sorted.length} cases</span>
      </div>

      {sorted.length === 0 && (
        <div className="flex-1 flex items-center justify-center rounded-xl"
          style={{ background: "rgba(34,197,94,0.04)", border: "1px solid rgba(34,197,94,0.1)" }}>
          <div className="text-center">
            <div className="text-2xl mb-1">🟢</div>
            <div className="text-green-400 font-bold" style={{ fontSize: "10px" }}>ALL CLEAR</div>
            <div className="text-gray-600" style={{ fontSize: "9px" }}>No active cases</div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
        {sorted.map(t => (
          <CaseCard key={t.id} triage={t} spineEvents={spineEvents} calmMode={calmMode} />
        ))}
      </div>
    </div>
  );
}