import React from "react";

const AGENT_META = [
  { key: "soro",    label: "SORO",    icon: "✨", color: "rgb(212,175,55)"  },
  { key: "koda",    label: "KODA",    icon: "🩺", color: "rgb(34,197,94)"   },
  { key: "poohbah", label: "POOHBAH", icon: "🔬", color: "rgb(167,139,250)" },
  { key: "jayda",   label: "JAYDA",   icon: "🛡️", color: "rgb(244,114,182)" },
  { key: "nelson",  label: "NELSON",  icon: "🔄", color: "rgb(52,211,153)"  },
];

export default function MissionGlobalBoard({ cases, agents, events, systemStatuses }) {
  const emergencies = cases.filter(c => c.status === "emergency").length;
  const watching    = cases.filter(c => c.status === "watch").length;
  const stable      = cases.filter(c => c.status === "stable").length;

  const sysHealth = emergencies > 0 ? "EMERGENCY" : watching > 0 ? "WATCH" : "NOMINAL";
  const healthColor = { EMERGENCY: "#ef4444", WATCH: "#f59e0b", NOMINAL: "#22c55e" }[sysHealth];

  const getAgentStatus = (key) => systemStatuses?.find(s => s.component === key)?.status || "online";

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "12px",
      background: "#111827", padding: "10px 14px", height: "100%", boxSizing: "border-box",
    }}>

      {/* System health beacon */}
      <div style={{ textAlign: "center", flexShrink: 0 }}>
        <div style={{
          width: 52, height: 52, borderRadius: "50%",
          background: `${healthColor}18`,
          border: `2px solid ${healthColor}`,
          boxShadow: `0 0 16px ${healthColor}50`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 22,
        }}>
          {sysHealth === "EMERGENCY" ? "🚨" : sysHealth === "WATCH" ? "⚠️" : "✅"}
        </div>
        <div style={{ color: healthColor, fontSize: 9, fontWeight: 900, letterSpacing: "0.1em", marginTop: 3 }}>{sysHealth}</div>
      </div>

      <div style={{ width: 1, alignSelf: "stretch", background: "rgba(255,255,255,0.07)" }} />

      {/* Count tiles */}
      {[
        { label: "ACTIVE",      value: cases.length,  color: "#60a5fa" },
        { label: "EMERGENCY",   value: emergencies,   color: emergencies > 0 ? "#ef4444" : "#22c55e" },
        { label: "WATCH",       value: watching,      color: watching > 0 ? "#f59e0b" : "#22c55e" },
        { label: "STABLE",      value: stable,        color: "#22c55e" },
        { label: "AGENTS",      value: AGENT_META.length, color: "#a78bfa" },
        { label: "EVENTS",      value: events.length, color: "#38bdf8" },
      ].map(t => (
        <div key={t.label} style={{
          background: "#1b2430", borderRadius: 8, padding: "6px 12px",
          textAlign: "center", minWidth: 54, border: `1px solid ${t.color}25`,
        }}>
          <div style={{ color: t.color, fontSize: 22, fontWeight: 900, lineHeight: 1 }}>{t.value}</div>
          <div style={{ color: "#4b5563", fontSize: 8, letterSpacing: "0.08em", marginTop: 2 }}>{t.label}</div>
        </div>
      ))}

      <div style={{ width: 1, alignSelf: "stretch", background: "rgba(255,255,255,0.07)" }} />

      {/* Agent status pills */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: 1 }}>
        {AGENT_META.map(a => {
          const st = getAgentStatus(a.key);
          const sc = { online:"#22c55e", degraded:"#f59e0b", offline:"#ef4444", unknown:"#6b7280" }[st] || "#6b7280";
          return (
            <div key={a.key} style={{
              background: "#1b2430", border: `1px solid ${a.color}25`,
              borderRadius: 8, padding: "4px 10px",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <span style={{ fontSize: 12 }}>{a.icon}</span>
              <div>
                <div style={{ color: a.color, fontSize: 10, fontWeight: 800, letterSpacing: "0.06em" }}>{a.label}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 3, marginTop: 1 }}>
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: sc, boxShadow: st === "online" ? `0 0 4px ${sc}` : "none" }} />
                  <span style={{ color: sc, fontSize: 8, fontWeight: 700 }}>{st.toUpperCase()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}