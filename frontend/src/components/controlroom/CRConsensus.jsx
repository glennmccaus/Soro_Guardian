import React, { useState } from "react";

const AGENT_COLORS = { SORO: "#22d3ee", JAYDA: "#a78bfa", ECHO: "#fb7185", KODA: "#4ade80" };
const AGENTS = ["SORO", "JAYDA", "ECHO", "KODA"];

// Seed decisions that arise from high-risk vitals/events
export function buildDecisions(cases = [], vitals = []) {
  const decisions = [];
  const latest = vitals[0];

  if (latest) {
    if (latest.heart_rate > 100)
      decisions.push({ id: "hr-high", text: `Elevated HR (${latest.heart_rate} BPM) — Escalate to clinical review?`, severity: "HIGH" });
    if (latest.heart_rate < 50)
      decisions.push({ id: "hr-low", text: `Critically low HR (${latest.heart_rate} BPM) — Trigger emergency protocol?`, severity: "CRITICAL" });
    if (latest.oxygen_saturation && latest.oxygen_saturation < 95)
      decisions.push({ id: "spo2-low", text: `Low SpO₂ (${latest.oxygen_saturation}%) — Alert carers immediately?`, severity: latest.oxygen_saturation < 90 ? "CRITICAL" : "HIGH" });
    if (latest.blood_pressure_systolic && latest.blood_pressure_systolic >= 140)
      decisions.push({ id: "bp-high", text: `High BP (${latest.blood_pressure_systolic}/${latest.blood_pressure_diastolic} mmHg) — Notify treating doctor?`, severity: "HIGH" });
  }

  cases.forEach(c => {
    if (c.status === "emergency")
      decisions.push({ id: `sos-${c.id}`, text: `EMERGENCY active for ${c.name} — Dispatch emergency response?`, severity: "CRITICAL" });
  });

  if (decisions.length === 0)
    decisions.push({ id: "routine", text: "Vitals within normal range — Continue routine monitoring?", severity: "LOW" });

  return decisions;
}

const SEV_COLORS = { CRITICAL: "#ef4444", HIGH: "#f59e0b", MEDIUM: "#3b82f6", LOW: "#22c55e" };

export default function CRConsensus({ cases = [], vitals = [] }) {
  const decisions = buildDecisions(cases, vitals);
  const [votes, setVotes] = useState({}); // { [decisionId]: { [agent]: 'agree'|'disagree' } }
  const [collapsed, setCollapsed] = useState(false);

  const vote = (decisionId, agent, choice) => {
    setVotes(prev => ({
      ...prev,
      [decisionId]: { ...(prev[decisionId] || {}), [agent]: choice }
    }));
  };

  const getConsensus = (decisionId) => {
    const v = votes[decisionId] || {};
    const cast = Object.values(v);
    if (cast.length === 0) return null;
    const agrees = cast.filter(x => x === "agree").length;
    const disagrees = cast.filter(x => x === "disagree").length;
    if (cast.length < AGENTS.length) return { status: "pending", agrees, disagrees, total: cast.length };
    if (agrees === AGENTS.length) return { status: "unanimous-agree", agrees, disagrees, total: cast.length };
    if (disagrees === AGENTS.length) return { status: "unanimous-disagree", agrees, disagrees, total: cast.length };
    return { status: "split", agrees, disagrees, total: cast.length };
  };

  return (
    <div style={{ background: "#0a0f1a", borderTop: "1px solid rgba(255,255,255,0.07)", padding: "8px 12px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: collapsed ? 0 : 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#f59e0b", boxShadow: "0 0 8px #f59e0b" }} />
          <span style={{ fontSize: 9, color: "#f59e0b", letterSpacing: 2, fontWeight: 700 }}>AGENT CONSENSUS — ALL MUST AGREE TO PROCEED</span>
        </div>
        <button
          onClick={() => setCollapsed(v => !v)}
          style={{ fontSize: 9, color: "#6b7280", background: "none", border: "none", cursor: "pointer", padding: "2px 6px" }}
        >
          {collapsed ? "▼ EXPAND" : "▲ COLLAPSE"}
        </button>
      </div>

      {!collapsed && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
          {decisions.map(d => {
            const consensus = getConsensus(d.id);
            const sevColor = SEV_COLORS[d.severity] || "#9ca3af";
            const decVotes = votes[d.id] || {};

            let consensusBorder = "rgba(255,255,255,0.08)";
            if (consensus?.status === "unanimous-agree") consensusBorder = "#22c55e";
            if (consensus?.status === "unanimous-disagree") consensusBorder = "#ef4444";
            if (consensus?.status === "split") consensusBorder = "#f59e0b";

            return (
              <div key={d.id} style={{
                minWidth: 260, maxWidth: 300, flexShrink: 0,
                background: "rgba(255,255,255,0.03)",
                border: `1px solid ${consensusBorder}`,
                borderTop: `3px solid ${sevColor}`,
                borderRadius: 6, padding: "8px 10px",
              }}>
                {/* Severity + decision text */}
                <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 6 }}>
                  <span style={{ fontSize: 8, color: sevColor, fontWeight: 800, letterSpacing: 1 }}>{d.severity}</span>
                </div>
                <div style={{ fontSize: 10, color: "#e2e8f0", marginBottom: 8, lineHeight: 1.4 }}>{d.text}</div>

                {/* Agent votes */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 6 }}>
                  {AGENTS.map(agent => {
                    const acol = AGENT_COLORS[agent] || "#9ca3af";
                    const v = decVotes[agent];
                    return (
                      <div key={agent} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ width: 5, height: 5, borderRadius: "50%", background: acol, flexShrink: 0 }} />
                        <span style={{ fontSize: 9, color: acol, fontWeight: 700, width: 42, flexShrink: 0 }}>{agent}</span>
                        <button
                          onClick={() => vote(d.id, agent, "agree")}
                          style={{
                            fontSize: 8, padding: "2px 6px", borderRadius: 3, cursor: "pointer", fontWeight: 700,
                            background: v === "agree" ? "rgba(34,197,94,0.3)" : "rgba(255,255,255,0.05)",
                            border: v === "agree" ? "1px solid #22c55e" : "1px solid rgba(255,255,255,0.1)",
                            color: v === "agree" ? "#22c55e" : "#6b7280",
                          }}
                        >✓ AGREE</button>
                        <button
                          onClick={() => vote(d.id, agent, "disagree")}
                          style={{
                            fontSize: 8, padding: "2px 6px", borderRadius: 3, cursor: "pointer", fontWeight: 700,
                            background: v === "disagree" ? "rgba(239,68,68,0.3)" : "rgba(255,255,255,0.05)",
                            border: v === "disagree" ? "1px solid #ef4444" : "1px solid rgba(255,255,255,0.1)",
                            color: v === "disagree" ? "#ef4444" : "#6b7280",
                          }}
                        >✗ DISAGREE</button>
                      </div>
                    );
                  })}
                </div>

                {/* Consensus result */}
                {consensus && (
                  <div style={{
                    fontSize: 9, fontWeight: 800, textAlign: "center", padding: "4px 6px", borderRadius: 4,
                    background: consensus.status === "unanimous-agree" ? "rgba(34,197,94,0.15)"
                               : consensus.status === "unanimous-disagree" ? "rgba(239,68,68,0.15)"
                               : consensus.status === "split" ? "rgba(245,158,11,0.15)"
                               : "rgba(255,255,255,0.05)",
                    color: consensus.status === "unanimous-agree" ? "#22c55e"
                          : consensus.status === "unanimous-disagree" ? "#ef4444"
                          : consensus.status === "split" ? "#f59e0b"
                          : "#9ca3af",
                    letterSpacing: 1,
                  }}>
                    {consensus.status === "unanimous-agree" && "✅ UNANIMOUS — PROCEED"}
                    {consensus.status === "unanimous-disagree" && "🚫 UNANIMOUS — DO NOT PROCEED"}
                    {consensus.status === "split" && `⚡ SPLIT — ${consensus.agrees} AGREE / ${consensus.disagrees} DISAGREE`}
                    {consensus.status === "pending" && `⏳ WAITING (${consensus.total}/${AGENTS.length} voted)`}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}