import React from "react";
import { computeSlope, predictHR, riskLevel, trajectoryLabel } from "./TrajectoryEngine";

const STATUS_STYLE = {
  emergency: { border: "#ef4444", bg: "rgba(239,68,68,0.07)", color: "#ef4444", label: "EMERGENCY" },
  watch:     { border: "#f59e0b", bg: "rgba(245,158,11,0.06)", color: "#f59e0b", label: "WATCH"     },
  stable:    { border: "#22c55e", bg: "rgba(34,197,94,0.05)",  color: "#22c55e", label: "STABLE"    },
};

// Mini sparkline using SVG
function Sparkline({ history, color }) {
  if (!history || history.length < 2) return null;
  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = max - min || 1;
  const w = 80, h = 24;
  const pts = history.map((v, i) => {
    const x = (i / (history.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export default function MissionCaseRadar({ cases, calmMode }) {
  const sorted = [...cases].sort((a, b) => {
    const order = { emergency: 0, watch: 1, stable: 2 };
    return (order[a.status] ?? 9) - (order[b.status] ?? 9);
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ fontSize: 9, fontWeight: 700, color: "#4b5563", letterSpacing: "0.09em", marginBottom: 6 }}>
        CASE RADAR — {sorted.length} CASE{sorted.length !== 1 ? "S" : ""}
      </div>

      {sorted.length === 0 && (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(34,197,94,0.04)", border: "1px solid rgba(34,197,94,0.1)", borderRadius: 10 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24 }}>🟢</div>
            <div style={{ color: "#22c55e", fontSize: 10, fontWeight: 700, marginTop: 4 }}>ALL CLEAR</div>
          </div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
        {sorted.map(c => {
          const style   = STATUS_STYLE[c.status] || STATUS_STYLE.stable;
          const slope   = computeSlope(c.hrHistory || [c.hr]);
          const pred5   = predictHR(c.hr, slope, 5);
          const pred15  = predictHR(c.hr, slope, 15);
          const risk5   = riskLevel(pred5, c.baselineHR || 70);
          const risk15  = riskLevel(pred15, c.baselineHR || 70);
          const tLabel  = trajectoryLabel(slope);
          const isEmerg = c.status === "emergency";
          const dimmed  = calmMode && !isEmerg;

          return (
            <div key={c.id} style={{
              background: style.bg,
              border: `1.5px solid ${style.border}`,
              borderLeft: `5px solid ${style.border}`,
              borderRadius: 8,
              padding: "10px 12px",
              transition: "all 0.5s ease",
              opacity: dimmed ? 0.3 : 1,
              boxShadow: isEmerg ? `0 0 14px ${style.border}25` : "none",
            }}>
              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {isEmerg && <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#ef4444",
                    boxShadow: "0 0 6px #ef4444", animation: "cr-pulse 1s infinite" }} />}
                  <span style={{ fontWeight: 800, color: "white", fontSize: 13 }}>{c.name}</span>
                  <span style={{ color: style.color, fontSize: 8, fontWeight: 900, letterSpacing: "0.1em",
                    background: `${style.border}15`, borderRadius: 4, padding: "1px 6px" }}>{style.label}</span>
                </div>
                <Sparkline history={c.hrHistory} color={style.color} />
              </div>

              {/* Vitals row */}
              <div style={{ display: "flex", gap: 14, marginBottom: 6 }}>
                <span style={{ fontSize: 12 }}>
                  <span style={{ color: "#f87171" }}>♥ </span>
                  <span style={{ color: "white", fontWeight: 700 }}>{c.hr}</span>
                  <span style={{ color: "#6b7280", fontSize: 10 }}> bpm</span>
                </span>
                {c.spo2 && <span style={{ fontSize: 12 }}>
                  <span style={{ color: "#38bdf8" }}>O₂ </span>
                  <span style={{ color: "white", fontWeight: 700 }}>{c.spo2}</span>
                  <span style={{ color: "#6b7280", fontSize: 10 }}>%</span>
                </span>}
                {c.battery != null && <span style={{ fontSize: 12 }}>
                  <span style={{ color: "#a3e635" }}>⚡ </span>
                  <span style={{ color: c.battery < 20 ? "#ef4444" : "white", fontWeight: 700 }}>{c.battery}</span>
                  <span style={{ color: "#6b7280", fontSize: 10 }}>%</span>
                </span>}
                {c.lastUpdate != null && <span style={{ color: "#6b7280", fontSize: 10 }}>
                  {c.lastUpdate}s ago
                </span>}
              </div>

              {/* Trajectory box */}
              <div style={{
                background: "#172030", borderRadius: 6, padding: "6px 10px",
                border: "1px solid rgba(255,255,255,0.05)",
              }}>
                <div style={{ fontSize: 10, color: "#9ca3af", marginBottom: 3, fontWeight: 700 }}>TRAJECTORY ENGINE</div>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 11, color: slope > 0 ? "#f87171" : slope < 0 ? "#22c55e" : "#9ca3af" }}>
                    {tLabel} ({slope > 0 ? "+" : ""}{slope.toFixed(1)} bpm/r)
                  </span>
                  <span style={{ fontSize: 11 }}>
                    <span style={{ color: "#6b7280" }}>+5min: </span>
                    <span style={{ color: { emergency:"#ef4444", watch:"#f59e0b", stable:"#22c55e" }[risk5], fontWeight: 700 }}>{pred5}</span>
                  </span>
                  <span style={{ fontSize: 11 }}>
                    <span style={{ color: "#6b7280" }}>+15min: </span>
                    <span style={{ color: { emergency:"#ef4444", watch:"#f59e0b", stable:"#22c55e" }[risk15], fontWeight: 700 }}>{pred15}</span>
                  </span>
                  <span style={{
                    fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", padding: "1px 6px", borderRadius: 4,
                    color: { emergency:"#ef4444", watch:"#f59e0b", stable:"#22c55e" }[risk15],
                    background: { emergency:"rgba(239,68,68,0.1)", watch:"rgba(245,158,11,0.1)", stable:"rgba(34,197,94,0.1)" }[risk15],
                  }}>15MIN RISK: {risk15.toUpperCase()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}