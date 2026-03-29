import React, { useState, useEffect, useRef, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Mic, MicOff, Send, Terminal, Volume2 } from "lucide-react";

// ── Simulated data ────────────────────────────────────────────────────────────
const DEMO_PATIENTS = [
  { name: "Helen Parker",  hr: 122, spo2: 91, battery: 39, status: "emergency", trend: "↗ Rising Risk",   baseHR: 75 },
  { name: "Max Brennan",   hr: 108, spo2: 94, battery: 42, status: "watch",     trend: "↗ Rising Risk",   baseHR: 72 },
  { name: "Doris Chen",    hr:  78, spo2: 97, battery: 81, status: "stable",    trend: "→ Stable",        baseHR: 76 },
  { name: "Arthur Walsh",  hr:  92, spo2: 95, battery: 23, status: "watch",     trend: "↗ Rising Risk",   baseHR: 80 },
  { name: "Margaret Liu",  hr:  68, spo2: 99, battery: 90, status: "stable",    trend: "↘ Recovering",    baseHR: 68 },
  { name: "Frank Okafor",  hr:  84, spo2: 96, battery: 55, status: "stable",    trend: "→ Stable",        baseHR: 82 },
];

const AGENTS = [
  { name: "SORO",  status: "ACTIVE",     intent: "Coordinating triage pipeline",   next: "Route vitals",          conf: 0.93, urgency: "low" },
  { name: "JAYDA", status: "ANALYSING",  intent: "Evaluating stroke risk signal",  next: "Request speech sample", conf: 0.82, urgency: "medium" },
  { name: "ECHO",  status: "MONITORING", intent: "Monitoring emotional state",     next: "Log mood baseline",     conf: 0.78, urgency: "low" },
  { name: "KODA",  status: "GUARDING",   intent: "Triage gate active",             next: "Evaluate next vitals",  conf: 0.90, urgency: "high" },
];

const STATUS_ICON = { emergency: "🔴", watch: "🟡", stable: "🟢", inactive: "⚪" };

let suggestionIdCounter = 1;
const INITIAL_SUGGESTIONS = [
  { id: suggestionIdCounter++, agent: "Jayda", type: "suggestion", priority: "high",   title: "Add speech latency monitoring",   message: "Tracking speech latency could improve stroke risk detection accuracy.", time: "12:14:02" },
  { id: suggestionIdCounter++, agent: "Koda",  type: "issue",      priority: "medium", title: "Echo response latency detected",  message: "Echo response time exceeded normal limits by ~340ms.", time: "12:14:22" },
  { id: suggestionIdCounter++, agent: "Echo",  type: "suggestion", priority: "low",    title: "Calm voice protocol improves user response", message: "Softer tone during stress events reduces patient panic scores.", time: "12:15:01" },
];

const WHISPERS = [
  { from: "Jayda", to: "Echo",  msg: "Speech latency increasing for Helen Parker." },
  { from: "Echo",  to: "Jayda", msg: "User stress rising. Cortisol pattern detected." },
  { from: "Jayda", to: "Koda",  msg: "Potential stroke risk forming. Recommend escalation watch." },
  { from: "Koda",  to: "SORO",  msg: "SpO2 trajectory in Helen is concerning. Flag for telehealth?" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function ts() {
  return new Date().toLocaleTimeString("en-AU", { hour12: false });
}

function buildStatus(patients, agents) {
  const emergencies = patients.filter(p => p.status === "emergency").length;
  const watching    = patients.filter(p => p.status === "watch").length;
  return `━━━━━━━━━━━━━━━━━━━━━━
SORO SYSTEM STATUS
━━━━━━━━━━━━━━━━━━━━━━

Active Cases: ${patients.length}
Emergencies: ${emergencies}
Monitoring:  ${watching + patients.filter(p => p.status === "stable").length}

Agents
${agents.map(a => `${a.name}: ${a.status}`).join("\n")}
Drift Net: STABLE`;
}

function buildCases(patients) {
  return `ACTIVE CASES\n\n` + patients.map(p =>
    `${STATUS_ICON[p.status]} ${p.name}\nHR ${p.hr} | SpO2 ${p.spo2 ?? "–"} | Battery ${p.battery ?? "–"}% | ${p.trend}`
  ).join("\n\n");
}

function buildThought(agentName, agents) {
  const a = agents.find(x => x.name.toLowerCase() === agentName.toLowerCase());
  if (!a) return `No agent found named "${agentName}".`;
  return `${a.name}\n\nIntent: ${a.intent}\nNext action: ${a.next}\nConfidence: ${Math.round(a.conf * 100)}%\nUrgency: ${a.urgency.toUpperCase()}`;
}

function buildAllThoughts(agents) {
  return agents.map(a =>
    `${a.name} [${Math.round(a.conf * 100)}%]\n  → ${a.intent}\n  → Next: ${a.next}`
  ).join("\n\n");
}

function buildSuggestions(sug, filter) {
  const items = filter === "critical"
    ? sug.filter(s => s.priority === "critical")
    : filter === "new"
    ? sug.slice(-3)
    : sug;
  if (!items.length) return "No suggestions matching that filter.";
  return `SORO SUGGESTION BOX\n\n` + items.map(s =>
    `[${s.priority.toUpperCase()}] ${s.agent}\n${s.type === "suggestion" ? "Suggestion" : "Issue"}: ${s.title}`
  ).join("\n\n");
}

function buildWatchdog(patients) {
  return `CASE WATCHDOG\n\nActive Cases: ${patients.length}\nCases Without Update >60s: 0\nUnassigned Cases: 0\nLost Telemetry: 0\n\nAll cases actively monitored.`;
}

function buildPatient(name, patients) {
  const p = patients.find(x => x.name.toLowerCase().includes(name.toLowerCase()));
  if (!p) return `No patient found matching "${name}".`;
  return `PATIENT DETAIL\n\n${STATUS_ICON[p.status]} ${p.name}\n\nHR:      ${p.hr} bpm\nSpO2:    ${p.spo2 ?? "–"}%\nBattery: ${p.battery ?? "–"}%\nTrend:   ${p.trend}\nStatus:  ${p.status.toUpperCase()}`;
}

function buildWhispers() {
  return `AI WHISPER SUMMARY\n\n` + WHISPERS.map(w => `${w.from} → ${w.to}\n${w.msg}`).join("\n\n") + `\n\nNo critical internal disagreements detected.`;
}

function buildSafety(name, patients) {
  const p = patients.find(x => x.name.toLowerCase().includes(name.toLowerCase()));
  if (!p) return `No patient found matching "${name}".`;
  const issues = [];
  if (p.spo2 !== null && p.spo2 < 93)       issues.push(`⚠ SpO2 low: ${p.spo2}%`);
  if (p.battery !== null && p.battery < 25)  issues.push(`⚠ Battery critical: ${p.battery}%`);
  if (p.status === "emergency")               issues.push(`🚨 Emergency status active`);
  if (p.trend === "↗ Rising Risk")            issues.push(`↗ HR rising above baseline`);
  return `SAFETY CHECK — ${p.name}\n\n` + (issues.length ? issues.join("\n") : "No immediate safety concerns.");
}

const HELP = `AVAILABLE COMMANDS

status         System overview
overview       Same as status
cases          List all active cases
patient <name> Detail for a patient
thoughts       All agent thoughts
thought <name> Specific agent thought
timeline       Recent event log
alerts         Show recent alerts
watchdog       Case watchdog report
safety <name>  Patient safety check
suggestions    View suggestion box
suggestions critical  Critical only
suggestions new       Recent entries
clear suggestion <id> Dismiss entry
whispers       AI whisper summary
help           This help screen`;

// ── Command parser ────────────────────────────────────────────────────────────
function parseCommand(raw, patients, agents, suggestions, eventLog) {
  const input = raw.trim().toLowerCase();

  if (["status", "overview", "what's happening", "whats happening", "what is happening"].some(k => input === k))
    return buildStatus(patients, agents);
  if (input === "cases" || input === "show active cases" || input === "show cases")
    return buildCases(patients);
  if (input === "thoughts" || input === "what are agents thinking")
    return buildAllThoughts(agents);
  if (input === "timeline" || input === "recent events")
    return `RECENT EVENTS\n\n` + (eventLog.length ? eventLog.slice(-10).map(e => `${e.ts}  ${e.speaker}: ${e.msg}`).join("\n") : "No events yet.");
  if (input === "alerts")
    return `RECENT ALERTS\n\n` + (eventLog.filter(e => e.speaker === "🚨 ALERT").slice(-5).map(e => `${e.ts}  ${e.msg}`).join("\n") || "No recent alerts.");
  if (input === "watchdog")
    return buildWatchdog(patients);
  if (input === "whispers" || input === "show whispers" || input === "agent thoughts")
    return buildWhispers();
  if (input === "suggestions")
    return buildSuggestions(suggestions, "all");
  if (input === "suggestions critical")
    return buildSuggestions(suggestions, "critical");
  if (input === "suggestions new")
    return buildSuggestions(suggestions, "new");
  if (input === "help" || input === "?")
    return HELP;

  const thoughtMatch = input.match(/^(?:thought|what is|what's) (\w+)/);
  if (thoughtMatch) return buildThought(thoughtMatch[1], agents);

  const patientMatch = input.match(/^patient (.+)/);
  if (patientMatch) return buildPatient(patientMatch[1], patients);

  const safetyMatch = input.match(/^safety (.+)/);
  if (safetyMatch) return buildSafety(safetyMatch[1], patients);

  const clearMatch = input.match(/^clear suggestion (\d+)/);
  if (clearMatch) return `__CLEAR_SUGGESTION__${clearMatch[1]}`;

  // Natural language fallbacks
  if (input.includes("emergency") || input.includes("critical")) return buildCases(patients);
  if (input.includes("help")) return HELP;

  return `Unrecognised command: "${raw}"\nType "help" for available commands.`;
}

// ── Message component ─────────────────────────────────────────────────────────
function ChatMessage({ msg }) {
  const isAlert      = msg.speaker.includes("ALERT");
  const isSystem     = msg.speaker.includes("SYSTEM") || msg.speaker.includes("SORO");
  const isOperator   = msg.speaker === "OPERATOR";
  const isSuggestion = msg.speaker.includes("SUGGESTION");

  return (
    <div className={`mb-3 font-mono text-sm ${isAlert ? "bg-red-900/30 border border-red-700/50 rounded p-2" : isSuggestion ? "bg-blue-900/20 border border-blue-700/40 rounded p-2" : ""}`}>
      <div className="flex items-baseline gap-2 mb-0.5">
        <span className="text-gray-500 text-xs tabular-nums">{msg.ts}</span>
        <span className={`font-bold text-xs ${
          isAlert      ? "text-red-400" :
          isSuggestion ? "text-blue-400" :
          isOperator   ? "text-yellow-400" :
          isSystem     ? "text-green-400" :
          "text-cyan-400"
        }`}>{msg.speaker}</span>
      </div>
      <pre className="whitespace-pre-wrap text-gray-200 text-xs leading-relaxed pl-0">{msg.text}</pre>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ConversationalControlRoom() {
  const [messages,    setMessages]    = useState([]);
  const [input,       setInput]       = useState("");
  const [patients,    setPatients]    = useState(DEMO_PATIENTS.map(p => ({ ...p })));
  const [agents,      setAgents]      = useState(AGENTS.map(a => ({ ...a })));
  const [suggestions, setSuggestions] = useState(INITIAL_SUGGESTIONS);
  const [listening,   setListening]   = useState(false);
  const [calmMode,    setCalmMode]    = useState(false);
  const [eventLog,    setEventLog]    = useState([]);
  const bottomRef  = useRef(null);
  const inputRef   = useRef(null);
  const recognRef  = useRef(null);

  // push a message
  const push = useCallback((speaker, text, opts = {}) => {
    const entry = { id: Date.now() + Math.random(), ts: ts(), speaker, text, ...opts };
    setMessages(prev => [...prev, entry]);
    setEventLog(prev => [...prev, { ts: entry.ts, speaker, msg: text.slice(0, 80) }]);
  }, []);

  // startup greeting
  useEffect(() => {
    push("SORO SYSTEM", `SORO Conversational Control Room — ONLINE\nType a command or press the mic.\nType "help" for available commands.`);
  }, []);

  // auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // simulation tick
  useEffect(() => {
    const ALERT_MESSAGES = [
      p => p.spo2 < 93                  && `${p.name} – SpO₂ dropped to ${p.spo2}%\nTime: ${ts()}\nRecommended action: escalate to telehealth`,
      p => p.battery !== null && p.battery < 25 && `${p.name} – Battery critical: ${p.battery}%\nTime: ${ts()}\nRecommended action: request device charge`,
      p => p.status === "emergency"     && `${p.name} – Emergency status active\nTime: ${ts()}\nRecommended action: immediate review`,
    ];

    const tick = setInterval(() => {
      // update vitals
      setPatients(prev => prev.map(p => {
        const delta = Math.floor(Math.random() * 5) - 1;
        return { ...p, hr: Math.max(40, Math.min(200, p.hr + delta)) };
      }));

      // rotate agent thoughts
      setAgents(prev => prev.map(a => ({
        ...a,
        conf: Math.min(1, Math.max(0.5, a.conf + (Math.random() * 0.04 - 0.02))),
      })));

      // random alert (20% chance, suppressed in calm mode for non-critical)
      if (Math.random() < 0.2) {
        const p = patients[Math.floor(Math.random() * patients.length)];
        for (const fn of ALERT_MESSAGES) {
          const msg = fn(p);
          if (msg && !(calmMode && p.status !== "emergency")) {
            push("🚨 ALERT", msg);
            break;
          }
        }
      }

      // random suggestion (10%)
      if (Math.random() < 0.10) {
        const agentNames = ["Jayda", "Echo", "Koda", "SORO"];
        const types      = ["suggestion", "issue", "warning"];
        const priorities = ["low", "medium", "high"];
        const entries    = [
          "Consider increasing check-in frequency",
          "SpO2 baseline may need recalibration",
          "User emotion pattern suggests elevated stress",
          "Telehealth routing latency increased",
        ];
        const newSug = {
          id:       suggestionIdCounter++,
          agent:    agentNames[Math.floor(Math.random() * agentNames.length)],
          type:     types[Math.floor(Math.random() * types.length)],
          priority: priorities[Math.floor(Math.random() * priorities.length)],
          title:    entries[Math.floor(Math.random() * entries.length)],
          message:  "",
          time:     ts(),
        };
        setSuggestions(prev => [...prev, newSug]);
        if (!calmMode && (newSug.priority === "high" || newSug.priority === "critical")) {
          push("📬 SORO SUGGESTION BOX", `New ${newSug.type} from ${newSug.agent}\nPriority: ${newSug.priority.toUpperCase()}\n\nTitle: ${newSug.title}`);
        }
      }
    }, 10000);
    return () => clearInterval(tick);
  }, [patients, calmMode, push]);

  // command handler
  const handleCommand = useCallback((raw) => {
    if (!raw.trim()) return;
    push("OPERATOR", raw);

    const result = parseCommand(raw, patients, agents, suggestions, eventLog);

    if (result.startsWith("__CLEAR_SUGGESTION__")) {
      const id = parseInt(result.replace("__CLEAR_SUGGESTION__", ""), 10);
      setSuggestions(prev => prev.filter(s => s.id !== id));
      push("SORO SYSTEM", `Suggestion #${id} cleared.`);
    } else {
      push("SORO SYSTEM", result);
    }
  }, [patients, agents, suggestions, eventLog, push]);

  const handleSend = () => {
    handleCommand(input);
    setInput("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSend();
  };

  // voice
  const toggleVoice = () => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      push("SORO SYSTEM", "Speech recognition not supported in this browser.");
      return;
    }
    if (listening) {
      recognRef.current?.stop();
      setListening(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recog = new SR();
    recog.lang = "en-AU";
    recog.interimResults = false;
    recog.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      push("OPERATOR 🎤", transcript);
      const result = parseCommand(transcript, patients, agents, suggestions, eventLog);
      push("SORO SYSTEM", result);
    };
    recog.onerror = () => { setListening(false); };
    recog.onend   = () => { setListening(false); };
    recog.start();
    recognRef.current = recog;
    setListening(true);
  };

  const emergencyCount = patients.filter(p => p.status === "emergency").length;
  const watchCount     = patients.filter(p => p.status === "watch").length;

  return (
    <div style={{ height: "calc(100vh - 72px)", display: "flex", flexDirection: "column", background: "#080c12", fontFamily: "'Courier New', monospace", color: "#e2e8f0", overflow: "hidden" }}>

      {/* ── Header bar ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 16px", borderBottom: "1px solid rgba(255,255,255,0.08)", background: "#0b0f18", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Terminal size={18} color="#4ade80" />
          <span style={{ color: "#4ade80", fontWeight: 700, fontSize: 14, letterSpacing: 2 }}>SORO CONTROL ROOM</span>
          <span style={{ fontSize: 11, color: "#64748b" }}>CONVERSATIONAL INTERFACE</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 12 }}>
          {emergencyCount > 0 && <span style={{ color: "#f87171", fontWeight: 700 }}>🔴 {emergencyCount} EMERGENCY</span>}
          {watchCount > 0     && <span style={{ color: "#fbbf24" }}>🟡 {watchCount} WATCH</span>}
          <span style={{ color: "#94a3b8" }}>{patients.length} CASES</span>
          <button
            onClick={() => setCalmMode(v => !v)}
            style={{ fontSize: 11, padding: "3px 10px", borderRadius: 6, border: `1px solid ${calmMode ? "#6366f1" : "rgba(255,255,255,0.15)"}`, background: calmMode ? "rgba(99,102,241,0.2)" : "transparent", color: calmMode ? "#818cf8" : "#64748b", cursor: "pointer" }}
          >
            {calmMode ? "CALM MODE ON" : "CALM MODE"}
          </button>
        </div>
      </div>

      {/* ── Agent status pills ── */}
      <div style={{ display: "flex", gap: 8, padding: "6px 16px", borderBottom: "1px solid rgba(255,255,255,0.05)", background: "#0a0e16", flexShrink: 0 }}>
        {agents.map(a => (
          <div key={a.name} style={{ fontSize: 11, padding: "2px 10px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.04)", color: a.status === "ACTIVE" ? "#4ade80" : a.status === "ANALYSING" ? "#fbbf24" : "#94a3b8" }}>
            {a.name} <span style={{ opacity: 0.6 }}>{a.status}</span>
          </div>
        ))}
        <div style={{ marginLeft: "auto", fontSize: 11, color: "#64748b" }}>DRIFT NET <span style={{ color: "#4ade80" }}>STABLE</span></div>
      </div>

      {/* ── Chat display ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px", minHeight: 0 }}>
        {messages.map(msg => <ChatMessage key={msg.id} msg={msg} />)}
        <div ref={bottomRef} />
      </div>

      {/* ── Input bar ── */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "10px 16px", borderTop: "1px solid rgba(255,255,255,0.08)", background: "#0b0f18", flexShrink: 0 }}>
        <span style={{ color: "#4ade80", fontSize: 14, fontWeight: 700, flexShrink: 0, paddingTop: 10 }}>&gt;</span>
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          placeholder={'Type a command or "help"\n(Shift+Enter for new line)'}
          autoFocus
          rows={3}
          style={{ flex: 1, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, outline: "none", color: "#e2e8f0", fontFamily: "inherit", fontSize: 14, caretColor: "#4ade80", padding: "8px", resize: "vertical", minHeight: 60, maxHeight: 160 }}
        />
        <button
          onClick={handleSend}
          style={{ background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.3)", borderRadius: 6, padding: "6px 12px", cursor: "pointer", color: "#4ade80" }}
          title="Send"
        >
          <Send size={14} />
        </button>
        <button
          onClick={toggleVoice}
          style={{ background: listening ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.05)", border: `1px solid ${listening ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.15)"}`, borderRadius: 6, padding: "6px 12px", cursor: "pointer", color: listening ? "#f87171" : "#94a3b8" }}
          title={listening ? "Stop listening" : "Voice command"}
        >
          {listening ? <MicOff size={14} /> : <Mic size={14} />}
        </button>
      </div>
    </div>
  );
}