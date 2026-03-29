import React from "react";

const STATUS_CONFIG = {
  emergency: { label: "EMERGENCY", color: "#ef4444", bg: "rgba(239,68,68,0.08)", border: "rgba(239,68,68,0.5)" },
  watch:     { label: "WATCH",     color: "#f59e0b", bg: "rgba(245,158,11,0.06)", border: "rgba(245,158,11,0.4)" },
  stable:    { label: "STABLE",    color: "#22c55e", bg: "rgba(34,197,94,0.04)",  border: "rgba(34,197,94,0.2)" },
};

function Sparkline({ data = [] }) {
  if (data.length < 2) return null;
  const min = Math.min(...data), max = Math.max(...data), range = max - min || 1;
  const W = 48, H = 18;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * W},${H - ((v - min) / range) * H}`).join(" ");
  return (
    <svg width={W} height={H} style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function trendArrow(slope) {
  if (slope > 1)  return { arrow: "↑↑", color: "#ef4444" };
  if (slope > 0)  return { arrow: "↗",  color: "#f59e0b" };
  if (slope < -1) return { arrow: "↓↓", color: "#22c55e" };
  if (slope < 0)  return { arrow: "↘",  color: "#60a5fa" };
  return { arrow: "→", color: "#6b7280" };
}

function sortCases(cases) {
  const order = { emergency: 0, watch: 1, stable: 2 };
  return [...cases].sort((a, b) => {
    const od = order[a.status] - order[b.status];
    if (od !== 0) return od;
    const as = a.trajectory?.slope || 0, bs = b.trajectory?.slope || 0;
    return bs - as; // rising first
  });
}

export default function CRCaseRadar({ cases, calmMode }) {
  const sorted = sortCases(cases);

  return (
    <div>
      <div style={{ fontSize: 9, color: "#6b7280", letterSpacing: 2, marginBottom: 8, fontWeight: 700 }}>CASE RADAR — {cases.length} ACTIVE</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {sorted.map(c => {
          const cfg = STATUS_CONFIG[c.status] || STATUS_CONFIG.stable;
          const { arrow, color: arrowColor } = trendArrow(c.trajectory?.slope || 0);
          const dimmed = calmMode && c.status !== "emergency";

          return (
            <div key={c.id} onClick={() => {}} style={{
              background: cfg.bg, border: `1px solid ${cfg.border}`,
              borderRadius: 6, padding: "8px 10px",
              opacity: dimmed ? 0.4 : 1,
              cursor: "pointer", transition: "opacity 0.3s",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#e2e8f0" }}>{c.name}</div>
                  <div style={{ fontSize: 8, color: "#6b7280" }}>{c.location || "--"}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ fontSize: 9, color: cfg.color, fontWeight: 800, letterSpacing: 1 }}>{cfg.label}</span>
                  <span style={{ fontSize: 14, color: arrowColor, fontWeight: 700 }}>{arrow}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <div style={{ fontSize: 10 }}>
                  <span style={{ color: "#9ca3af" }}>HR </span>
                  <span style={{ color: c.hr > 100 ? "#ef4444" : "#e2e8f0", fontWeight: 700 }}>{c.hr ?? "--"}</span>
                </div>
                <div style={{ fontSize: 10 }}>
                  <span style={{ color: "#9ca3af" }}>SpO₂ </span>
                  <span style={{ color: (c.spo2 ?? 100) < 93 ? "#ef4444" : "#e2e8f0", fontWeight: 700 }}>{c.spo2 ?? "--"}%</span>
                </div>
                <div style={{ fontSize: 10 }}>
                  <span style={{ color: "#9ca3af" }}>BAT </span>
                  <span style={{ color: (c.battery ?? 100) < 25 ? "#f59e0b" : "#e2e8f0", fontWeight: 700 }}>{c.battery ?? "--"}%</span>
                </div>
                <div style={{ marginLeft: "auto" }}>
                  <Sparkline data={c.hrHistory || []} />
                </div>
              </div>

              {c.trajectory && (
                <div style={{ fontSize: 8, color: "#6b7280", marginTop: 3 }}>
                  PRED: {Math.round(c.trajectory.predictedHR)} bpm in 5min
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}