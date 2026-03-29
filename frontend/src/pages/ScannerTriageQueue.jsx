import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { AlertTriangle, CheckCircle2, TrendingUp, Clock, MessageSquare } from "lucide-react";
import { format } from "date-fns";

const PRIORITY_CONFIG = {
  critical_maybe: {
    label: "🚨 CRITICAL MAYBE",
    color: "#ef4444",
    bgColor: "rgba(239,68,68,0.1)",
    timeout: "Interrupt",
  },
  high_maybe: {
    label: "⚠️ HIGH MAYBE",
    color: "#f59e0b",
    bgColor: "rgba(245,158,11,0.1)",
    timeout: "15 minutes",
  },
  standard_maybe: {
    label: "? STANDARD MAYBE",
    color: "#eab308",
    bgColor: "rgba(234,179,8,0.1)",
    timeout: "1 hour",
  },
  low_maybe: {
    label: "~ LOW MAYBE",
    color: "#3b82f6",
    bgColor: "rgba(59,130,246,0.1)",
    timeout: "End of shift",
  },
};

export default function ScannerTriageQueue() {
  const [maybes, setMaybes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMaybe, setSelectedMaybe] = useState(null);
  const [adjudication, setAdjudication] = useState(null);
  const [contextNote, setContextNote] = useState("");
  const [filter, setFilter] = useState("pending"); // pending | all

  const load = async () => {
    setLoading(true);
    try {
      const user = await base44.auth.me();
      const query =
        filter === "all"
          ? { user_email: user.email }
          : { user_email: user.email, adjudication: "pending" };

      const data = await base44.entities.ScannerMaybe.filter(query, "-urgency_score", 100);
      setMaybes(data);
    } catch (err) {
      console.error("Failed to load Maybe queue:", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [filter]);

  const handleAdjudicate = async (maybe, decision) => {
    try {
      await base44.entities.ScannerMaybe.update(maybe.id, {
        adjudication: decision,
        adjudication_at: new Date().toISOString(),
        adjudication_by: (await base44.auth.me()).email,
        context_note: contextNote,
      });

      // If confirmed normal, trigger baseline update
      if (decision === "confirmed_normal") {
        await base44.functions.invoke("scannerBaselineBuilder", {
          user_email_target: maybe.user_email,
          baseline_type: "active",
        });
      }

      setMaybes(prev => prev.map(m => m.id === maybe.id ? { ...m, adjudication: decision } : m));
      setSelectedMaybe(null);
      setContextNote("");
      load();
    } catch (err) {
      alert(`Failed to adjudicate: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[rgb(10,14,39)]">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  const pendingMaybes = maybes.filter(m => m.adjudication === "pending");
  const adjudicatedMaybes = maybes.filter(m => m.adjudication !== "pending");

  return (
    <div className="min-h-screen p-4 md:p-6 bg-[rgb(10,14,39)]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2" style={{ color: "rgb(212,175,55)" }}>
            🔍 Scanner Triage Queue
          </h1>
          <p className="text-gray-400">Green Agent review of ambiguous cases. Your judgment focuses the system.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Pending", value: pendingMaybes.length, color: "#ef4444" },
            { label: "Critical", value: pendingMaybes.filter(m => m.priority_tier === "critical_maybe").length, color: "#ef4444" },
            { label: "High", value: pendingMaybes.filter(m => m.priority_tier === "high_maybe").length, color: "#f59e0b" },
            { label: "Adjudicated", value: adjudicatedMaybes.length, color: "#10b981" },
          ].map(s => (
            <div key={s.label} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "16px" }}>
              <div style={{ fontSize: 12, color: "#6b7280", letterSpacing: "0.1em", marginBottom: 4 }}>
                {s.label.toUpperCase()}
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {["pending", "all"].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: "6px 16px",
                borderRadius: 6,
                background: filter === f ? "rgba(212,175,55,0.2)" : "rgba(255,255,255,0.05)",
                border: `1px solid ${filter === f ? "rgba(212,175,55,0.5)" : "rgba(255,255,255,0.1)"}`,
                color: filter === f ? "rgb(212,175,55)" : "#9ca3af",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.05em",
              }}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Queue list */}
          <div className="lg:col-span-1">
            <h2 className="text-lg font-bold mb-4 text-white">Queue</h2>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {maybes.length === 0 ? (
                <div style={{ padding: 20, textAlign: "center", color: "#6b7280", fontSize: 12 }}>
                  No cases in this view
                </div>
              ) : (
                maybes.map(maybe => {
                  const config = PRIORITY_CONFIG[maybe.priority_tier];
                  const isSelected = selectedMaybe?.id === maybe.id;

                  return (
                    <button
                      key={maybe.id}
                      onClick={() => setSelectedMaybe(maybe)}
                      style={{
                        width: "100%",
                        padding: 12,
                        borderRadius: 6,
                        textAlign: "left",
                        background: isSelected ? config.bgColor : "rgba(255,255,255,0.02)",
                        border: `1px solid ${isSelected ? config.color : "rgba(255,255,255,0.1)"}`,
                        borderLeft: `3px solid ${config.color}`,
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: config.color }} />
                        <span style={{ fontSize: 10, color: config.color, fontWeight: 700, letterSpacing: "0.05em" }}>
                          {maybe.priority_tier.replace("_", " ").toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: "#e2e8f0", marginBottom: 2 }}>
                        {maybe.user_email.split("@")[0]}
                      </div>
                      <div style={{ fontSize: 11, color: "#6b7280" }}>
                        HR {maybe.heart_rate} ({maybe.deviation_sd.toFixed(1)}σ)
                      </div>
                      <div style={{ fontSize: 10, color: "#6b7280", marginTop: 4 }}>
                        {format(new Date(maybe.timestamp), "HH:mm:ss")}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Detail panel */}
          {selectedMaybe && (
            <div className="lg:col-span-2">
              <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: 24 }}>
                {/* Header */}
                <div style={{ marginBottom: 24, paddingBottom: 16, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <div
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        background: PRIORITY_CONFIG[selectedMaybe.priority_tier].color,
                      }}
                    />
                    <span style={{ fontSize: 16, fontWeight: 800, color: PRIORITY_CONFIG[selectedMaybe.priority_tier].color }}>
                      {PRIORITY_CONFIG[selectedMaybe.priority_tier].label}
                    </span>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: "#e2e8f0", marginBottom: 4 }}>
                    {selectedMaybe.user_email}
                  </div>
                  <div style={{ fontSize: 12, color: "#6b7280" }}>
                    {format(new Date(selectedMaybe.timestamp), "EEEE dd MMM yyyy, HH:mm:ss")}
                  </div>
                </div>

                {/* Vitals & Scoring */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <div style={{ fontSize: 10, color: "#6b7280", letterSpacing: "0.1em", marginBottom: 4 }}>
                      HEART RATE
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: "#e2e8f0" }}>
                      {selectedMaybe.heart_rate} <span style={{ fontSize: 12, color: "#6b7280" }}>BPM</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: "#6b7280", letterSpacing: "0.1em", marginBottom: 4 }}>
                      DEVIATION
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: PRIORITY_CONFIG[selectedMaybe.priority_tier].color }}>
                      {selectedMaybe.deviation_sd.toFixed(1)} <span style={{ fontSize: 12 }}>σ</span>
                    </div>
                  </div>
                </div>

                {/* Scoring components */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 10, color: "#6b7280", letterSpacing: "0.1em", marginBottom: 8, fontWeight: 700 }}>
                    URGENCY COMPONENTS
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, padding: 10 }}>
                      <div style={{ fontSize: 9, color: "#6b7280", marginBottom: 3 }}>Anomaly Severity</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0" }}>
                        {selectedMaybe.anomaly_severity.toFixed(1)} <span style={{ fontSize: 10, color: "#6b7280" }}>/10</span>
                      </div>
                    </div>
                    <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, padding: 10 }}>
                      <div style={{ fontSize: 9, color: "#6b7280", marginBottom: 3 }}>Baseline Uncertainty</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0" }}>
                        {selectedMaybe.baseline_uncertainty.toFixed(1)} <span style={{ fontSize: 10, color: "#6b7280" }}>/10</span>
                      </div>
                    </div>
                    <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, padding: 10 }}>
                      <div style={{ fontSize: 9, color: "#6b7280", marginBottom: 3 }}>Ghost Divergence (2y)</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: selectedMaybe.ghost_divergence > 5 ? "#f59e0b" : "#e2e8f0" }}>
                        {selectedMaybe.ghost_divergence.toFixed(1)} <span style={{ fontSize: 10, color: "#6b7280" }}>/10</span>
                      </div>
                    </div>
                    <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, padding: 10 }}>
                      <div style={{ fontSize: 9, color: "#6b7280", marginBottom: 3 }}>Data Quality</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0" }}>
                        {selectedMaybe.data_quality.toFixed(1)} <span style={{ fontSize: 10, color: "#6b7280" }}>/10</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Flag reason */}
                <div style={{ marginBottom: 20, padding: 12, background: "rgba(255,255,255,0.02)", borderLeft: `3px solid ${PRIORITY_CONFIG[selectedMaybe.priority_tier].color}`, borderRadius: 4 }}>
                  <div style={{ fontSize: 10, color: "#6b7280", letterSpacing: "0.1em", marginBottom: 4 }}>
                    WHY THIS WAS FLAGGED
                  </div>
                  <div style={{ fontSize: 13, color: "#e2e8f0", lineHeight: 1.5 }}>
                    {selectedMaybe.flag_reason}
                  </div>
                </div>

                {/* Ghost hint */}
                {selectedMaybe.ghost_hint && (
                  <div style={{ marginBottom: 20, padding: 12, background: "rgba(212,175,55,0.08)", borderLeft: "3px solid rgb(212,175,55)", borderRadius: 4 }}>
                    <div style={{ fontSize: 10, color: "#6b7280", letterSpacing: "0.1em", marginBottom: 4 }}>
                      ⭐ 2-YEAR PATTERN INSIGHT
                    </div>
                    <div style={{ fontSize: 12, color: "rgb(212,175,55)", lineHeight: 1.5 }}>
                      {selectedMaybe.ghost_hint}
                    </div>
                  </div>
                )}

                {/* Context note */}
                {selectedMaybe.adjudication === "pending" && (
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ fontSize: 10, color: "#6b7280", letterSpacing: "0.1em", display: "block", marginBottom: 6 }}>
                      ADD CONTEXT NOTE
                    </label>
                    <textarea
                      value={contextNote}
                      onChange={(e) => setContextNote(e.target.value)}
                      style={{
                        width: "100%",
                        padding: 10,
                        background: "rgba(0,0,0,0.3)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 6,
                        color: "#e2e8f0",
                        fontSize: 12,
                        fontFamily: "monospace",
                      }}
                      rows={3}
                      placeholder="Optional context (patient report, observed activity, etc)"
                    />
                  </div>
                )}

                {/* Adjudication buttons */}
                {selectedMaybe.adjudication === "pending" ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleAdjudicate(selectedMaybe, "confirmed_normal")}
                      style={{
                        padding: 10,
                        borderRadius: 6,
                        background: "rgba(16,185,129,0.15)",
                        border: "1px solid rgba(16,185,129,0.3)",
                        color: "#10b981",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: 12,
                      }}
                    >
                      ✓ CONFIRM NORMAL
                    </button>
                    <button
                      onClick={() => handleAdjudicate(selectedMaybe, "escalated_amber")}
                      style={{
                        padding: 10,
                        borderRadius: 6,
                        background: "rgba(245,158,11,0.15)",
                        border: "1px solid rgba(245,158,11,0.3)",
                        color: "#f59e0b",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: 12,
                      }}
                    >
                      🟨 ESCALATE AMBER
                    </button>
                    <button
                      onClick={() => handleAdjudicate(selectedMaybe, "escalated_red")}
                      style={{
                        padding: 10,
                        borderRadius: 6,
                        background: "rgba(239,68,68,0.15)",
                        border: "1px solid rgba(239,68,68,0.3)",
                        color: "#ef4444",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: 12,
                      }}
                    >
                      🔴 ESCALATE RED
                    </button>
                    <button
                      onClick={() => handleAdjudicate(selectedMaybe, "ghost_deep_dive")}
                      style={{
                        padding: 10,
                        borderRadius: 6,
                        background: "rgba(212,175,55,0.15)",
                        border: "1px solid rgba(212,175,55,0.3)",
                        color: "rgb(212,175,55)",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: 12,
                      }}
                    >
                      ⭐ GHOST DEEP-DIVE
                    </button>
                  </div>
                ) : (
                  <div style={{ padding: 12, background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)", borderRadius: 6 }}>
                    <div style={{ fontSize: 10, color: "#6b7280", marginBottom: 4 }}>
                      ADJUDICATED
                    </div>
                    <div style={{ fontSize: 12, color: "#10b981", fontWeight: 700, marginBottom: 2 }}>
                      {selectedMaybe.adjudication.replace("_", " ").toUpperCase()}
                    </div>
                    <div style={{ fontSize: 10, color: "#6b7280" }}>
                      by {selectedMaybe.adjudication_by} at {format(new Date(selectedMaybe.adjudication_at), "HH:mm:ss")}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}