import React from "react";

export default function CRExceptionRadar({ exceptions, onDismiss }) {
  if (!exceptions || exceptions.length === 0) return null;

  return (
    <div style={{
      display: "flex", gap: 8, padding: "5px 12px", alignItems: "center",
      background: "rgba(239,68,68,0.06)", borderBottom: "1px solid rgba(239,68,68,0.2)",
      overflowX: "auto",
    }}>
      <span style={{ fontSize: 8, color: "#6b7280", letterSpacing: 2, flexShrink: 0, fontWeight: 700 }}>EXCEPTIONS</span>
      {exceptions.map(ex => (
        <button key={ex.id} onClick={() => onDismiss(ex.id)} style={{
          display: "flex", alignItems: "center", gap: 6, flexShrink: 0,
          background: ex.type === "critical" ? "rgba(239,68,68,0.12)" : "rgba(245,158,11,0.1)",
          border: `1px solid ${ex.type === "critical" ? "rgba(239,68,68,0.4)" : "rgba(245,158,11,0.4)"}`,
          color: ex.type === "critical" ? "#fca5a5" : "#fcd34d",
          borderRadius: 4, padding: "3px 8px", cursor: "pointer",
          fontSize: 10, fontWeight: 600,
        }}>
          {ex.msg}
          <span style={{ fontSize: 8, color: "#6b7280", marginLeft: 2 }}>✕</span>
        </button>
      ))}
    </div>
  );
}