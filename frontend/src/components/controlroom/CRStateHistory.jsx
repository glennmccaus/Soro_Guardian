import React, { useState } from "react";
import { format } from "date-fns";

export default function CRStateHistory({ history, onRestore, open, onClose }) {
  const [selected, setSelected] = useState(null);

  if (!open) return null;

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 9990,
      display: "flex", alignItems: "flex-start", justifyContent: "flex-end", padding: 16,
    }} onClick={onClose}>
      <div style={{
        background: "#0d1420", border: "1px solid rgba(212,175,55,0.3)",
        borderRadius: 10, width: 420, maxHeight: "85vh", display: "flex", flexDirection: "column",
        overflow: "hidden",
      }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{
          padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#d4af37", letterSpacing: 2 }}>STATE HISTORY</div>
            <div style={{ fontSize: 9, color: "#6b7280" }}>Every snapshot is timestamped — click any to restore</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 14 }}>✕</button>
        </div>

        {/* List */}
        <div style={{ overflowY: "auto", flex: 1, padding: "8px 0" }}>
          {history.length === 0 && (
            <div style={{ textAlign: "center", color: "#6b7280", fontSize: 11, padding: 24 }}>No snapshots yet</div>
          )}
          {[...history].reverse().map((snap, i) => {
            const isSelected = selected?.ts === snap.ts;
            const emergency  = snap.cases?.some(c => c.status === "emergency");
            return (
              <div
                key={snap.ts}
                onClick={() => setSelected(isSelected ? null : snap)}
                style={{
                  padding: "10px 16px", cursor: "pointer",
                  background: isSelected ? "rgba(212,175,55,0.08)" : "transparent",
                  borderLeft: `3px solid ${emergency ? "#ef4444" : i === 0 ? "#22c55e" : "transparent"}`,
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                  transition: "background 0.15s",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontSize: 10, color: "#e2e8f0", fontWeight: 700 }}>
                      {i === 0 && history.length > 1
                        ? <span style={{ color: "#22c55e", marginRight: 6 }}>● LATEST</span>
                        : null}
                      {snap.label || "Snapshot"}
                      {emergency && <span style={{ marginLeft: 6, color: "#ef4444" }}>⚠ EMERGENCY</span>}
                    </div>
                    <div style={{ fontSize: 9, color: "#6b7280", marginTop: 2 }}>
                      {format(new Date(snap.ts), "dd MMM yyyy HH:mm:ss")}
                    </div>
                    <div style={{ fontSize: 9, color: "#9ca3af", marginTop: 3 }}>
                      {snap.cases?.length || 0} cases ·{" "}
                      {snap.cases?.filter(c => c.status === "emergency").length || 0} emergencies ·{" "}
                      {snap.cases?.filter(c => c.status === "watch").length || 0} watch
                    </div>
                  </div>
                  <div style={{ fontSize: 9, color: "#6b7280", textAlign: "right" }}>
                    {snap.triggerBy || "auto"}
                  </div>
                </div>

                {/* Expanded preview */}
                {isSelected && (
                  <div style={{ marginTop: 10 }}>
                    {/* Vitals snapshot */}
                    {snap.vitals?.[0] && (
                      <div style={{ fontSize: 9, color: "#9ca3af", marginBottom: 6 }}>
                        HR: <strong style={{ color: "#fb7185" }}>{snap.vitals[0].heart_rate} BPM</strong>
                        {snap.vitals[0].oxygen_saturation ? <>  SpO₂: <strong style={{ color: "#60a5fa" }}>{snap.vitals[0].oxygen_saturation}%</strong></> : null}
                        {snap.vitals[0].blood_pressure_systolic ? <>  BP: <strong style={{ color: "#a78bfa" }}>{snap.vitals[0].blood_pressure_systolic}/{snap.vitals[0].blood_pressure_diastolic}</strong></> : null}
                      </div>
                    )}
                    {/* Agent states */}
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 }}>
                      {snap.agents?.map(a => (
                        <span key={a.name} style={{
                          fontSize: 8, padding: "2px 6px", borderRadius: 3,
                          background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                          color: "#9ca3af",
                        }}>{a.name} — {a.intent?.slice(0, 22)}…</span>
                      ))}
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); onRestore(snap); onClose(); }}
                      style={{
                        width: "100%", padding: "7px 0", borderRadius: 5, cursor: "pointer",
                        background: "rgba(212,175,55,0.2)", border: "1px solid rgba(212,175,55,0.5)",
                        color: "#d4af37", fontSize: 10, fontWeight: 800, letterSpacing: 1,
                      }}
                    >
                      ↩ RESTORE THIS STATE
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ padding: "8px 16px", borderTop: "1px solid rgba(255,255,255,0.07)", fontSize: 9, color: "#6b7280" }}>
          {history.length} snapshots stored · auto-saved every 30s
        </div>
      </div>
    </div>
  );
}