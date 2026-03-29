import React from "react";
import { Moon, Sun, RefreshCw } from "lucide-react";

const AGENT_COLORS = { SORO: "#22d3ee", JAYDA: "#a78bfa", ECHO: "#fb7185", KODA: "#4ade80" };
const STATUS_COLOR = { ACTIVE: "#22d3ee", ANALYSING: "#a78bfa", MONITORING: "#fb7185", GUARDING: "#4ade80", IDLE: "#6b7280", OFF: "#374151", ERROR: "#ef4444" };

export default function CRGlobalBoard({ cases, agents, onSync, calmMode, onCalmToggle, takeover, onEmergencyStop, onResumeAI, onShowHistory, snapshotCount = 0 }) {
  const emergencies  = cases.filter(c => c.status === "emergency").length;
  const watching     = cases.filter(c => c.status === "watch").length;
  const monitoring   = cases.filter(c => c.status === "stable").length;
  const batteryRisk  = cases.filter(c => c.battery !== null && c.battery < 25).length;

  const metrics = [
    { label: "ACTIVE USERS",  value: cases.length },
    { label: "EMERGENCIES",   value: emergencies,  alert: emergencies > 0 },
    { label: "MONITORING",    value: monitoring },
    { label: "WATCHING",      value: watching,     alert: watching > 0 },
    { label: "BATTERY RISK",  value: batteryRisk,  alert: batteryRisk > 0 },
  ];

  return (
    <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 14px", gap: 24 }}>
      {/* Logo */}
      <div style={{ flexShrink: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "rgb(212,175,55)", letterSpacing: 3 }}>SORO</div>
        <div style={{ fontSize: 9, color: "#4b5563", letterSpacing: 2 }}>CONTROL ROOM</div>
      </div>

      {/* Metrics */}
      <div style={{ display: "flex", gap: 16, flex: 1 }}>
        {metrics.map(m => (
          <div key={m.label} style={{ textAlign: "center", minWidth: 70 }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: m.alert ? "#ef4444" : "#e2e8f0", lineHeight: 1 }}>{m.value}</div>
            <div style={{ fontSize: 8, color: "#6b7280", letterSpacing: 1, marginTop: 2 }}>{m.label}</div>
          </div>
        ))}
      </div>

      {/* Agent status pills */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", maxWidth: 400 }}>
        {agents.map(a => (
          <div key={a.name} style={{
            display: "flex", alignItems: "center", gap: 5,
            background: "rgba(255,255,255,0.04)", border: `1px solid ${AGENT_COLORS[a.name] || "#374151"}33`,
            borderRadius: 4, padding: "3px 8px",
          }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: STATUS_COLOR[a.status] || "#6b7280", boxShadow: `0 0 6px ${STATUS_COLOR[a.status] || "#6b7280"}` }} />
            <span style={{ fontSize: 9, fontWeight: 700, color: AGENT_COLORS[a.name] || "#9ca3af", letterSpacing: 1 }}>{a.name}</span>
            <span style={{ fontSize: 8, color: "#6b7280" }}>{a.status}</span>
          </div>
        ))}
        <div style={{
          display: "flex", alignItems: "center", gap: 5,
          background: "rgba(255,255,255,0.04)", border: "1px solid rgba(99,102,241,0.2)",
          borderRadius: 4, padding: "3px 8px",
        }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#818cf8" }} />
          <span style={{ fontSize: 9, fontWeight: 700, color: "#818cf8", letterSpacing: 1 }}>DRIFT NET</span>
          <span style={{ fontSize: 8, color: "#4ade80" }}>STABLE</span>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", gap: 6, flexShrink: 0, alignItems: "center" }}>
        <button onClick={onCalmToggle} style={{
          display: "flex", alignItems: "center", gap: 4,
          background: calmMode ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.05)",
          border: `1px solid ${calmMode ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.1)"}`,
          color: calmMode ? "rgb(129,140,248)" : "#6b7280",
          borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 10, fontWeight: 600,
        }}>
          {calmMode ? <Sun size={11} /> : <Moon size={11} />}
          {calmMode ? "CALM ON" : "CALM"}
        </button>
        <button onClick={onSync} style={{
          display: "flex", alignItems: "center", gap: 4,
          background: "rgba(212,175,55,0.08)", border: "1px solid rgba(212,175,55,0.3)",
          color: "rgb(212,175,55)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 10, fontWeight: 600,
        }}>
          <RefreshCw size={11} /> SYNC
        </button>

        {/* History button */}
        <button onClick={onShowHistory} style={{
          display: "flex", alignItems: "center", gap: 4,
          background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.3)",
          color: "rgb(129,140,248)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 10, fontWeight: 600,
        }}>
          ⏱ HISTORY {snapshotCount > 0 ? `(${snapshotCount})` : ""}
        </button>

        {/* Emergency Stop */}
        <button
          onClick={takeover ? onResumeAI : onEmergencyStop}
          style={{
            padding: "5px 12px", borderRadius: 5, cursor: "pointer", fontWeight: 800,
            fontSize: 10, letterSpacing: 1,
            background: takeover ? "rgba(34,197,94,0.2)" : "rgba(245,158,11,0.2)",
            border: `1px solid ${takeover ? "#22c55e" : "#f59e0b"}`,
            color: takeover ? "#22c55e" : "#f59e0b",
            boxShadow: takeover ? "0 0 10px rgba(34,197,94,0.35)" : "0 0 10px rgba(245,158,11,0.4)",
          }}
        >
          {takeover ? "▶ RESUME AI" : "⏸ PAUSE AI"}
        </button>
      </div>
    </div>
  );
}