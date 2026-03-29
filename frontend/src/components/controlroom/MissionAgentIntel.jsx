import React from "react";

const AGENT_COLORS = {
  SORO:    "rgb(212,175,55)",
  KODA:    "rgb(34,197,94)",
  POOHBAH: "rgb(167,139,250)",
  JAYDA:   "rgb(244,114,182)",
  NELSON:  "rgb(52,211,153)",
};
const AGENT_ICONS = {
  SORO:"✨", KODA:"🩺", POOHBAH:"🔬", JAYDA:"🛡️", NELSON:"🔄"
};

export default function MissionAgentIntel({ agents, calmMode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ fontSize: 9, fontWeight: 700, color: "#4b5563", letterSpacing: "0.09em", marginBottom: 6 }}>
        AGENT INTELLIGENCE
      </div>
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
        {agents.map((a, i) => {
          const color   = AGENT_COLORS[a.name?.toUpperCase()] || "rgb(99,102,241)";
          const icon    = AGENT_ICONS[a.name?.toUpperCase()]  || "🤖";
          const confPct = Math.round((a.confidence ?? 0.5) * 100);
          const confColor = confPct >= 85 ? "#22c55e" : confPct >= 65 ? "#f59e0b" : "#ef4444";
          const dimmed  = calmMode && confPct < 90;

          return (
            <div key={i} style={{
              background: "#1b2430",
              border: `1px solid ${color}20`,
              borderRadius: 8,
              padding: "10px 12px",
              transition: "all 0.5s ease",
              opacity: dimmed ? 0.35 : 1,
            }}>
              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 14 }}>{icon}</span>
                  <span style={{ color, fontWeight: 900, fontSize: 12, letterSpacing: "0.06em" }}>{a.name}</span>
                </div>
                <span style={{ color: confColor, fontSize: 11, fontWeight: 700 }}>{confPct}%</span>
              </div>

              {/* Intent */}
              <div style={{ marginBottom: 4 }}>
                <div style={{ color: "#4b5563", fontSize: 8, letterSpacing: "0.06em", marginBottom: 2 }}>INTENT</div>
                <div style={{ color: "white", fontSize: 12 }}>{a.intent}</div>
              </div>

              {/* Next */}
              <div style={{ marginBottom: 8 }}>
                <div style={{ color: "#4b5563", fontSize: 8, letterSpacing: "0.06em", marginBottom: 2 }}>NEXT ACTION</div>
                <div style={{ color, fontSize: 11 }}>{a.next}</div>
              </div>

              {/* Confidence bar */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                  <span style={{ color: "#4b5563", fontSize: 8, letterSpacing: "0.06em" }}>CONFIDENCE</span>
                </div>
                <div style={{ width: "100%", height: 4, background: "rgba(255,255,255,0.07)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{
                    height: "100%", borderRadius: 4,
                    width: `${confPct}%`,
                    background: confColor,
                    boxShadow: `0 0 6px ${confColor}80`,
                    transition: "width 0.7s ease",
                  }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}