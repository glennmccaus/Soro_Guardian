import React from "react";
import { format } from "date-fns";

const AGENT_COLORS = { SORO: "#22d3ee", JAYDA: "#a78bfa", ECHO: "#fb7185", KODA: "#4ade80" };
const URGENCY_CONFIG = {
  HIGH:   { color: "#ef4444", dot: "#ef4444" },
  MEDIUM: { color: "#f59e0b", dot: "#f59e0b" },
  LOW:    { color: "#22c55e", dot: "#22c55e" },
};

export default function CRAgentIntelPanel({ agents, vitals = [] }) {
  const latest = vitals[0];
  const hrStatus = latest ? (latest.heart_rate > 100 || latest.heart_rate < 50 ? "#ef4444" : latest.heart_rate > 90 ? "#f59e0b" : "#22c55e") : "#6b7280";
  const o2Status = latest?.oxygen_saturation ? (latest.oxygen_saturation < 90 ? "#ef4444" : latest.oxygen_saturation < 95 ? "#f59e0b" : "#22c55e") : "#6b7280";

  return (
    <div>
      {/* Live Vitals Strip — visible to all agents */}
      <div style={{ marginBottom: 12, padding: "8px 10px", borderRadius: 6, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ fontSize: 9, color: "#6b7280", letterSpacing: 2, fontWeight: 700, marginBottom: 6 }}>LIVE VITALS — ALL AGENTS</div>
        {latest ? (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 8, color: "#6b7280" }}>HEART RATE</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: hrStatus }}>{latest.heart_rate} <span style={{ fontSize: 9, color: "#9ca3af", fontWeight: 400 }}>BPM</span></span>
            </div>
            {latest.blood_pressure_systolic && (
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 8, color: "#6b7280" }}>BLOOD PRESSURE</span>
                <span style={{ fontSize: 16, fontWeight: 800, color: "#a78bfa" }}>{latest.blood_pressure_systolic}/{latest.blood_pressure_diastolic} <span style={{ fontSize: 9, color: "#9ca3af", fontWeight: 400 }}>mmHg</span></span>
              </div>
            )}
            {latest.oxygen_saturation && (
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 8, color: "#6b7280" }}>SpO₂</span>
                <span style={{ fontSize: 16, fontWeight: 800, color: o2Status }}>{latest.oxygen_saturation}<span style={{ fontSize: 9, color: "#9ca3af", fontWeight: 400 }}>%</span></span>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 2, marginLeft: "auto" }}>
              <span style={{ fontSize: 8, color: "#6b7280" }}>RECORDED</span>
              <span style={{ fontSize: 9, color: "#9ca3af" }}>{format(new Date(latest.recorded_at), "dd MMM HH:mm")}</span>
              <span style={{ fontSize: 8, color: "#6b7280" }}>{latest.source || "manual"}</span>
            </div>
          </div>
        ) : (
          <span style={{ fontSize: 9, color: "#6b7280" }}>No vitals on record</span>
        )}

        {/* Recent readings mini-list */}
        {vitals.length > 1 && (
          <div style={{ marginTop: 8, borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: 6 }}>
            <div style={{ fontSize: 8, color: "#6b7280", marginBottom: 4, letterSpacing: 1 }}>RECENT HISTORY</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {vitals.slice(1, 6).map(v => (
                <div key={v.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "#9ca3af" }}>
                  <span>❤ {v.heart_rate} BPM{v.oxygen_saturation ? `  🫁 ${v.oxygen_saturation}%` : ""}{v.blood_pressure_systolic ? `  💊 ${v.blood_pressure_systolic}/${v.blood_pressure_diastolic}` : ""}</span>
                  <span style={{ color: "#6b7280" }}>{format(new Date(v.recorded_at), "dd MMM HH:mm")}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ fontSize: 9, color: "#6b7280", letterSpacing: 2, marginBottom: 10, fontWeight: 700 }}>AGENT INTELLIGENCE</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {agents.map(a => {
          const acol  = AGENT_COLORS[a.name] || "#9ca3af";
          const urgCfg = URGENCY_CONFIG[a.urgency] || URGENCY_CONFIG.LOW;
          const confPct = Math.round((a.confidence || 0) * 100);

          return (
            <div key={a.name} style={{
              background: "rgba(255,255,255,0.03)",
              border: `1px solid ${acol}22`,
              borderLeft: `3px solid ${urgCfg.dot}`,
              borderRadius: 6, padding: "10px 12px",
            }}>
              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: acol, boxShadow: `0 0 8px ${acol}` }} />
                  <span style={{ fontSize: 11, fontWeight: 800, color: acol, letterSpacing: 1 }}>{a.name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: urgCfg.dot }} />
                  <span style={{ fontSize: 8, color: urgCfg.color, fontWeight: 700 }}>{a.urgency || "LOW"}</span>
                </div>
              </div>

              <div style={{ fontSize: 10, color: "#9ca3af", marginBottom: 2 }}>
                <span style={{ color: "#6b7280" }}>Intent: </span>{a.intent || "--"}
              </div>
              <div style={{ fontSize: 10, color: "#9ca3af", marginBottom: 6 }}>
                <span style={{ color: "#6b7280" }}>Next: </span>{a.next || "--"}
              </div>

              {/* Confidence bar */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 8, color: "#6b7280", width: 70, flexShrink: 0 }}>Confidence</span>
                <div style={{ flex: 1, height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
                  <div style={{ width: `${confPct}%`, height: "100%", background: acol, borderRadius: 2, transition: "width 0.5s ease" }} />
                </div>
                <span style={{ fontSize: 8, color: acol, width: 28, textAlign: "right", fontWeight: 700 }}>{confPct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}