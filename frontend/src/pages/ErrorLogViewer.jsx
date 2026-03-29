import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { AlertTriangle, CheckCircle2, RefreshCw, Brain, Clock } from "lucide-react";
import { format } from "date-fns";

const TYPE_COLOR = {
  react_boundary:       "#ef4444",
  unhandled_rejection:  "#f59e0b",
  global_error:         "#fb923c",
  console_error:        "#a78bfa",
};

export default function ErrorLogViewer() {
  const [errors,   setErrors]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState(null);
  const [analysing, setAnalysing] = useState(false);
  const [filter,   setFilter]   = useState("all"); // all | unreviewed | unresolved

  const load = async () => {
    setLoading(true);
    const data = await base44.entities.AppErrorLog.list("-timestamp", 100);
    setErrors(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const markResolved = async (id) => {
    await base44.entities.AppErrorLog.update(id, { resolved: true });
    setErrors(prev => prev.map(e => e.id === id ? { ...e, resolved: true } : e));
    if (selected?.id === id) setSelected(s => ({ ...s, resolved: true }));
  };

  const runPoohbahAnalysis = async (err) => {
    setAnalysing(true);
    const prompt = `You are Poohbah, the deep analysis and pattern-recognition engine for the SORO Guardian health system.

A frontend error has been captured. Analyse it thoroughly and provide:
1. Root cause (what actually went wrong, in plain English)
2. Component/code area most likely responsible
3. Whether this is a known JS/React pattern or a SORO-specific logic failure
4. Risk level: could this affect patient safety? (YES/NO + reason)
5. Recommended fix (be specific — code-level if possible)
6. Prevention: what guard should be added to stop this recurring?

ERROR DETAILS:
Type: ${err.error_type}
Message: ${err.message}
URL: ${err.url}
Stack Trace:
${err.stack_trace || "(none)"}

Component Stack:
${err.component_stack || "(none)"}

Session Context:
${JSON.stringify(err.session_context || {}, null, 2)}

Timestamp: ${err.timestamp}
User: ${err.user_email || "unknown"}`;

    const result = await base44.integrations.Core.InvokeLLM({ prompt, model: "claude_sonnet_4_6" });
    const analysis = typeof result === "string" ? result : result?.text || JSON.stringify(result);

    await base44.entities.AppErrorLog.update(err.id, {
      poohbah_analysis: analysis,
      poohbah_reviewed: true,
    });

    setErrors(prev => prev.map(e => e.id === err.id ? { ...e, poohbah_analysis: analysis, poohbah_reviewed: true } : e));
    setSelected(s => ({ ...s, poohbah_analysis: analysis, poohbah_reviewed: true }));
    setAnalysing(false);
  };

  const filtered = errors.filter(e => {
    if (filter === "unreviewed") return !e.poohbah_reviewed;
    if (filter === "unresolved") return !e.resolved;
    return true;
  });

  return (
    <div className="min-h-screen p-4 md:p-6" style={{ fontFamily: "'Courier New', monospace" }}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "rgb(212,175,55)" }}>🔬 Poohbah's Error Log</h1>
            <p className="text-gray-400 text-sm mt-1">Every caught error — timestamped, stacked, ready for root-cause analysis</p>
          </div>
          <div className="flex gap-2 items-center flex-wrap">
            {["all", "unreviewed", "unresolved"].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: "4px 12px", borderRadius: 5, cursor: "pointer", fontSize: 11, fontWeight: 700,
                background: filter === f ? "rgba(212,175,55,0.2)" : "rgba(255,255,255,0.05)",
                border: `1px solid ${filter === f ? "rgba(212,175,55,0.5)" : "rgba(255,255,255,0.1)"}`,
                color: filter === f ? "rgb(212,175,55)" : "#9ca3af",
              }}>{f.replace("_", " ").toUpperCase()}</button>
            ))}
            <button onClick={load} style={{
              padding: "4px 12px", borderRadius: 5, cursor: "pointer", fontSize: 11, fontWeight: 700,
              background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)", color: "#818cf8",
              display: "flex", alignItems: "center", gap: 4,
            }}>
              <RefreshCw size={11} className={loading ? "animate-spin" : ""} /> RELOAD
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total Errors",     value: errors.length,                                        color: "#ef4444" },
            { label: "Unreviewed",       value: errors.filter(e => !e.poohbah_reviewed).length,       color: "#f59e0b" },
            { label: "Unresolved",       value: errors.filter(e => !e.resolved).length,               color: "#fb923c" },
            { label: "Reviewed by Poohbah", value: errors.filter(e => e.poohbah_reviewed).length,    color: "#22c55e" },
          ].map(s => (
            <div key={s.label} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "12px 16px" }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 9, color: "#6b7280", letterSpacing: 1, marginTop: 2 }}>{s.label.toUpperCase()}</div>
            </div>
          ))}
        </div>

        <div className="flex gap-4" style={{ height: "calc(100vh - 280px)", minHeight: 400 }}>
          {/* Error list */}
          <div style={{ width: 380, flexShrink: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
            {filtered.length === 0 && (
              <div style={{ color: "#6b7280", textAlign: "center", padding: 32, fontSize: 12 }}>No errors in this filter</div>
            )}
            {filtered.map(err => (
              <div
                key={err.id}
                onClick={() => setSelected(err)}
                style={{
                  padding: "10px 12px", borderRadius: 6, cursor: "pointer",
                  background: selected?.id === err.id ? "rgba(212,175,55,0.08)" : "rgba(255,255,255,0.02)",
                  border: `1px solid ${selected?.id === err.id ? "rgba(212,175,55,0.4)" : "rgba(255,255,255,0.06)"}`,
                  borderLeft: `3px solid ${TYPE_COLOR[err.error_type] || "#6b7280"}`,
                  opacity: err.resolved ? 0.5 : 1,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, color: TYPE_COLOR[err.error_type] || "#9ca3af", letterSpacing: 1 }}>
                    {err.error_type?.replace(/_/g, " ").toUpperCase()}
                  </span>
                  <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                    {err.poohbah_reviewed && <Brain size={10} style={{ color: "#22c55e" }} />}
                    {err.resolved && <CheckCircle2 size={10} style={{ color: "#22c55e" }} />}
                  </div>
                </div>
                <div style={{ fontSize: 10, color: "#e2e8f0", marginBottom: 4, lineHeight: 1.4 }}>
                  {err.message?.substring(0, 80)}{err.message?.length > 80 ? "…" : ""}
                </div>
                <div style={{ fontSize: 9, color: "#6b7280", display: "flex", alignItems: "center", gap: 4 }}>
                  <Clock size={9} />
                  {err.timestamp ? format(new Date(err.timestamp), "dd MMM yyyy HH:mm:ss") : "—"}
                </div>
              </div>
            ))}
          </div>

          {/* Detail panel */}
          <div style={{ flex: 1, overflowY: "auto", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: 16 }}>
            {!selected ? (
              <div style={{ color: "#6b7280", textAlign: "center", paddingTop: 60, fontSize: 12 }}>
                Select an error to inspect
              </div>
            ) : (
              <div>
                {/* Title */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 9, color: TYPE_COLOR[selected.error_type] || "#9ca3af", fontWeight: 800, letterSpacing: 2, marginBottom: 4 }}>
                      {selected.error_type?.replace(/_/g, " ").toUpperCase()}
                    </div>
                    <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 700, marginBottom: 4 }}>{selected.message}</div>
                    <div style={{ fontSize: 10, color: "#6b7280" }}>
                      {selected.timestamp ? format(new Date(selected.timestamp), "EEEE dd MMM yyyy, HH:mm:ss") : "—"}
                      {selected.user_email ? ` · ${selected.user_email}` : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {!selected.resolved && (
                      <button onClick={() => markResolved(selected.id)} style={{
                        padding: "4px 10px", borderRadius: 4, cursor: "pointer", fontSize: 10, fontWeight: 700,
                        background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.4)", color: "#22c55e",
                      }}>✓ Mark Resolved</button>
                    )}
                    <button onClick={() => runPoohbahAnalysis(selected)} disabled={analysing} style={{
                      padding: "4px 10px", borderRadius: 4, cursor: analysing ? "wait" : "pointer", fontSize: 10, fontWeight: 700,
                      background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.4)", color: "rgb(212,175,55)",
                      display: "flex", alignItems: "center", gap: 4,
                    }}>
                      <Brain size={11} /> {analysing ? "Analysing…" : "Poohbah: Analyse"}
                    </button>
                  </div>
                </div>

                {/* Meta */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                  {[
                    { label: "URL", value: selected.url },
                    { label: "Error ID", value: selected.error_id },
                  ].map(m => m.value && (
                    <div key={m.label} style={{ fontSize: 9, color: "#9ca3af", background: "rgba(255,255,255,0.04)", padding: "3px 8px", borderRadius: 4, border: "1px solid rgba(255,255,255,0.08)" }}>
                      <span style={{ color: "#6b7280" }}>{m.label}:</span> {m.value}
                    </div>
                  ))}
                </div>

                {/* Stack trace */}
                {selected.stack_trace && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 9, color: "#6b7280", letterSpacing: 1, marginBottom: 6, fontWeight: 700 }}>STACK TRACE</div>
                    <pre style={{ fontSize: 9, color: "#f87171", background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)", borderRadius: 6, padding: 10, overflowX: "auto", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
                      {selected.stack_trace}
                    </pre>
                  </div>
                )}

                {/* Component stack */}
                {selected.component_stack && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 9, color: "#6b7280", letterSpacing: 1, marginBottom: 6, fontWeight: 700 }}>REACT COMPONENT STACK</div>
                    <pre style={{ fontSize: 9, color: "#a78bfa", background: "rgba(167,139,250,0.06)", border: "1px solid rgba(167,139,250,0.15)", borderRadius: 6, padding: 10, overflowX: "auto", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
                      {selected.component_stack}
                    </pre>
                  </div>
                )}

                {/* Session context */}
                {selected.session_context && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 9, color: "#6b7280", letterSpacing: 1, marginBottom: 6, fontWeight: 700 }}>SESSION CONTEXT</div>
                    <pre style={{ fontSize: 9, color: "#9ca3af", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, padding: 10, overflowX: "auto", whiteSpace: "pre-wrap" }}>
                      {JSON.stringify(selected.session_context, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Poohbah analysis */}
                {selected.poohbah_analysis && (
                  <div style={{
                    background: "rgba(212,175,55,0.06)", border: "1px solid rgba(212,175,55,0.3)",
                    borderRadius: 8, padding: 14, marginTop: 8,
                  }}>
                    <div style={{ fontSize: 10, color: "rgb(212,175,55)", fontWeight: 800, letterSpacing: 1, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                      <Brain size={13} /> POOHBAH'S ANALYSIS
                    </div>
                    <div style={{ fontSize: 11, color: "#e2e8f0", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                      {selected.poohbah_analysis}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}