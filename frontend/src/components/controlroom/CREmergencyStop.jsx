import React, { useState } from "react";

export default function CREmergencyStop({ takeover, onTakeover, onRelease }) {
  const [confirming, setConfirming] = useState(false);

  const handlePress = () => {
    if (takeover) { onRelease(); return; }
    setConfirming(true);
  };

  const handleConfirm = () => {
    setConfirming(false);
    onTakeover();
  };

  return (
    <>
      {/* Confirm dialog */}
      {confirming && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{
            background: "#0f172a", border: "2px solid #ef4444",
            borderRadius: 12, padding: 28, maxWidth: 360, textAlign: "center",
          }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>🛑</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f59e0b", letterSpacing: 1, marginBottom: 8 }}>
                PAUSE AI AGENTS
                </div>
                <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 20, lineHeight: 1.6 }}>
                  This will <strong style={{ color: "#fff" }}>pause all AI agent activity</strong>. Nothing is shut down — agents will resume exactly where they left off when you unpause.
                </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirming(false)} style={{
                flex: 1, padding: "10px 0", borderRadius: 6, cursor: "pointer", fontWeight: 700,
                background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)", color: "#9ca3af", fontSize: 12,
              }}>Cancel</button>
              <button onClick={handleConfirm} style={{
                flex: 1, padding: "10px 0", borderRadius: 6, cursor: "pointer", fontWeight: 800,
                background: "#f59e0b", border: "none", color: "#000", fontSize: 12, letterSpacing: 1,
              }}>⏸ CONFIRM PAUSE</button>
            </div>
          </div>
        </div>
      )}

      {/* Takeover Banner */}
      {takeover && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 9998,
          background: "linear-gradient(90deg, #7f1d1d, #991b1b)",
          borderBottom: "2px solid #ef4444",
          padding: "8px 16px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444", boxShadow: "0 0 12px #ef4444", animation: "pulse 1s infinite" }} />
            <span style={{ fontSize: 13, fontWeight: 800, color: "#fde68a", letterSpacing: 2 }}>
              ⏸ AI AGENTS PAUSED — CLICK RESUME TO CONTINUE
            </span>
          </div>
          <button onClick={onRelease} style={{
            padding: "4px 14px", borderRadius: 4, cursor: "pointer", fontWeight: 700,
            background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.3)", color: "#fff", fontSize: 11,
          }}>
            ▶ RESUME AI CONTROL
          </button>
        </div>
      )}

      {/* The button itself (shown in header area) */}
      <button
        onClick={handlePress}
        style={{
          padding: "5px 14px", borderRadius: 5, cursor: "pointer", fontWeight: 800,
          fontSize: 10, letterSpacing: 1,
          background: takeover ? "rgba(34,197,94,0.2)" : "rgba(245,158,11,0.2)",
          border: `1px solid ${takeover ? "#22c55e" : "#f59e0b"}`,
          color: takeover ? "#22c55e" : "#f59e0b",
          boxShadow: takeover ? "0 0 12px rgba(34,197,94,0.4)" : "0 0 12px rgba(245,158,11,0.4)",
          transition: "all 0.2s",
        }}
      >
        {takeover ? "▶ RESUME AI" : "⏸ PAUSE AI"}
      </button>
    </>
  );
}