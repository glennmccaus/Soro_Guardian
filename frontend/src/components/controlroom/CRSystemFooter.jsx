import React from "react";

const AGENT_COLORS = { SORO: "#22d3ee", JAYDA: "#a78bfa", ECHO: "#fb7185", KODA: "#4ade80" };

export default function CRSystemFooter({ cases, agents, lostTelemetry, hasAlert }) {
  // Patient safety checks
  const batteryOk  = cases.every(c => c.battery === null || c.battery >= 25);
  const vitalsOk   = cases.every(c => c.hr > 0);
  const spo2Ok     = cases.every(c => (c.spo2 ?? 100) >= 93);

  const safetyFactors = [
    { label: "Medication", ok: true },
    { label: "Vitals",     ok: vitalsOk },
    { label: "SpO₂",       ok: spo2Ok },
    { label: "Battery",    ok: batteryOk },
    { label: "Location",   ok: true },
    { label: "Clinician",  ok: true },
  ];

  const unassigned    = 0; // would come from backend
  const noUpdateCases = cases.filter(c => c.lastUpdate > 60).length;

  return (
    <div style={{
      display: "grid", gridTemplateColumns: "1fr 1fr 1fr", height: "100%",
      background: hasAlert ? "rgba(239,68,68,0.05)" : "#080c12",
      borderTop: hasAlert ? "1px solid rgba(239,68,68,0.4)" : "1px solid rgba(255,255,255,0.07)",
      fontFamily: "'Courier New', Courier, monospace",
    }}>

      {/* 5.1 Agent Status Grid */}
      <div style={{ padding: "8px 12px", borderRight: "1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ fontSize: 8, color: "#4b5563", letterSpacing: 2, marginBottom: 5, fontWeight: 700 }}>AGENT STATUS</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {agents.map(a => (
            <div key={a.name} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: AGENT_COLORS[a.name] || "#22c55e" }} />
              <span style={{ fontSize: 8, color: AGENT_COLORS[a.name] || "#9ca3af", fontWeight: 700 }}>{a.name}:</span>
              <span style={{ fontSize: 8, color: "#6b7280" }}>{a.status}</span>
            </div>
          ))}
          {["DRIFT 1", "DRIFT 2", "DRIFT 3"].map(d => (
            <div key={d} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#22c55e" }} />
              <span style={{ fontSize: 8, color: "#6b7280" }}>{d}: <span style={{ color: "#22c55e" }}>OK</span></span>
            </div>
          ))}
        </div>
      </div>

      {/* 5.2 Patient Safety Tracker */}
      <div style={{ padding: "8px 12px", borderRight: "1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ fontSize: 8, color: "#4b5563", letterSpacing: 2, marginBottom: 5, fontWeight: 700 }}>PATIENT SAFETY</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {safetyFactors.map(f => (
            <div key={f.label} style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <span style={{ fontSize: 9, color: f.ok ? "#22c55e" : "#f59e0b" }}>{f.ok ? "✓" : "⚠"}</span>
              <span style={{ fontSize: 8, color: f.ok ? "#6b7280" : "#f59e0b" }}>{f.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 5.3 Nobody-Forgotten Monitor */}
      <div style={{ padding: "8px 12px" }}>
        <div style={{ fontSize: 8, color: "#4b5563", letterSpacing: 2, marginBottom: 5, fontWeight: 700 }}>NOBODY FORGOTTEN</div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {[
            { label: "Active Cases",     value: cases.length,   alert: false },
            { label: ">60s No Update",   value: noUpdateCases,  alert: noUpdateCases > 0 },
            { label: "Unassigned",       value: unassigned,     alert: unassigned > 0 },
            { label: "Lost Telemetry",   value: lostTelemetry,  alert: lostTelemetry > 0 },
          ].map(m => (
            <div key={m.label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: m.alert ? "#ef4444" : "#e2e8f0", lineHeight: 1 }}>{m.value}</div>
              <div style={{ fontSize: 7, color: m.alert ? "#ef4444" : "#4b5563", letterSpacing: 1, marginTop: 1 }}>{m.label}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}