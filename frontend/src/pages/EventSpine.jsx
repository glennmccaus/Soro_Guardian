import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { RefreshCw, Filter, Search, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

const AGENT_COLORS = {
  soro:       { color: "rgb(212,175,55)",   bg: "rgba(212,175,55,0.12)",  label: "SORO",    icon: "✨" },
  koda:       { color: "rgb(34,197,94)",    bg: "rgba(34,197,94,0.12)",   label: "Koda",    icon: "🩺" },
  poohbah:    { color: "rgb(167,139,250)",  bg: "rgba(167,139,250,0.12)", label: "Poohbah", icon: "🔬" },
  jayda:      { color: "rgb(244,114,182)",  bg: "rgba(244,114,182,0.12)", label: "Jayda",   icon: "🛡️" },
  nelson:     { color: "rgb(52,211,153)",   bg: "rgba(52,211,153,0.12)",  label: "Nelson",  icon: "🔄" },
  system:     { color: "rgb(156,163,175)",  bg: "rgba(156,163,175,0.1)",  label: "System",  icon: "⚙️" },
  user:       { color: "rgb(99,102,241)",   bg: "rgba(99,102,241,0.12)",  label: "User",    icon: "👤" },
  device:     { color: "rgb(14,165,233)",   bg: "rgba(14,165,233,0.12)",  label: "Device",  icon: "⌚" },
  carer:      { color: "rgb(251,146,60)",   bg: "rgba(251,146,60,0.12)",  label: "Carer",   icon: "🤝" },
};

const PRIORITY_COLORS = {
  low:      "rgb(156,163,175)",
  medium:   "rgb(99,102,241)",
  high:     "rgb(251,146,60)",
  critical: "rgb(239,68,68)",
};

const CATEGORY_ICONS = {
  biometric: "❤️", medication: "💊", triage: "🔍", analysis: "🧬",
  conversation: "💬", emergency: "🚨", device: "⌚", infrastructure: "🔧",
  continuity: "🔄", pattern: "📊", alert: "⚠️", social: "👥", development: "🛠️",
};

function EventCard({ event, showDate }) {
  const [expanded, setExpanded] = useState(false);
  const agent = AGENT_COLORS[event.agent] || AGENT_COLORS.system;
  const priorityColor = PRIORITY_COLORS[event.priority] || PRIORITY_COLORS.medium;
  const ts = event.timestamp ? new Date(event.timestamp) : null;

  return (
    <div className="flex gap-3">
      {/* Timeline line + dot */}
      <div className="flex flex-col items-center flex-shrink-0 w-8">
        <div className="w-3 h-3 rounded-full flex-shrink-0 mt-1"
          style={{ background: agent.color, boxShadow: `0 0 6px ${agent.color}80` }} />
        <div className="w-px flex-1 mt-1" style={{ background: "rgba(255,255,255,0.06)" }} />
      </div>

      {/* Card */}
      <div className="flex-1 mb-2 rounded-xl overflow-hidden cursor-pointer hover:brightness-110 transition-all"
        style={{ background: agent.bg, border: `1px solid ${agent.color}25` }}
        onClick={() => setExpanded(v => !v)}>
        <div className="px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm">{CATEGORY_ICONS[event.category] || "•"}</span>
              <span className="text-xs font-semibold truncate" style={{ color: agent.color }}>
                {agent.icon} {event.event_type?.replace(/_/g, " ")}
              </span>
              <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: priorityColor }} />
            </div>
            <span className="text-xs text-gray-500 flex-shrink-0">
              {ts ? format(ts, "HH:mm:ss") : ""}
            </span>
          </div>

          {/* Summary from data */}
          {event.data && (
            <div className="mt-1 text-xs text-gray-400 truncate">
              {event.data.summary || event.data.triage_status || event.data.pattern ||
               (event.data.heart_rate ? `HR ${event.data.heart_rate}bpm${event.data.oxygen ? ` · O₂ ${event.data.oxygen}%` : ""}` : "") ||
               JSON.stringify(event.data).slice(0, 80)}
            </div>
          )}
        </div>

        {/* Expanded payload */}
        {expanded && event.data && (
          <div className="px-3 pb-3 border-t" style={{ borderColor: `${agent.color}20` }}>
            <pre className="text-xs text-gray-300 mt-2 whitespace-pre-wrap break-all"
              style={{ fontFamily: "monospace" }}>
              {JSON.stringify(event.data, null, 2)}
            </pre>
            {event.correlations?.length > 0 && (
              <div className="mt-2 text-xs text-gray-500">
                🔗 Correlations: {event.correlations.join(", ")}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function EventSpine() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterAgent, setFilterAgent] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 50;

  const load = async (reset = true) => {
    if (reset) setLoading(true);
    const skip = reset ? 0 : page * PAGE_SIZE;
    const results = await base44.entities.SOROEvent.list("-epoch_ms", PAGE_SIZE + skip * PAGE_SIZE);
    setEvents(results);
    if (reset) { setPage(0); setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  // Real-time subscription
  useEffect(() => {
    const unsub = base44.entities.SOROEvent.subscribe((ev) => {
      if (ev.type === "create") {
        setEvents(prev => [ev.data, ...prev].slice(0, 500));
      }
    });
    return unsub;
  }, []);

  const filtered = events.filter(e => {
    if (filterAgent !== "all" && e.agent !== filterAgent) return false;
    if (filterCategory !== "all" && e.category !== filterCategory) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        e.event_type?.includes(s) ||
        e.user_email?.includes(s) ||
        JSON.stringify(e.data || {}).toLowerCase().includes(s)
      );
    }
    return true;
  });

  // Group by date
  const grouped = filtered.reduce((acc, ev) => {
    const key = ev.timestamp ? format(new Date(ev.timestamp), "dd MMM yyyy") : "Unknown";
    if (!acc[key]) acc[key] = [];
    acc[key].push(ev);
    return acc;
  }, {});

  const categories = [...new Set(events.map(e => e.category).filter(Boolean))];

  return (
    <div className="p-4 max-w-3xl mx-auto" style={{ color: "white" }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "rgb(212,175,55)" }}>
            <Zap className="inline w-6 h-6 mr-2 mb-1" />
            Event Spine
          </h1>
          <p className="text-xs text-gray-500">Append-only black box · {events.length} events loaded</p>
        </div>
        <Button onClick={() => load()} disabled={loading} size="sm"
          style={{ background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.4)" }}>
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        {/* Search */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg flex-1 min-w-[160px]"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <Search className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search events…"
            className="bg-transparent text-sm text-white placeholder-gray-600 outline-none w-full" />
        </div>

        {/* Agent filter */}
        <select value={filterAgent} onChange={e => setFilterAgent(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm bg-transparent text-white"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <option value="all">All agents</option>
          {Object.entries(AGENT_COLORS).map(([k, v]) => (
            <option key={k} value={k} style={{ background: "rgb(15,23,42)" }}>{v.icon} {v.label}</option>
          ))}
        </select>

        {/* Category filter */}
        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}>
          <option value="all">All categories</option>
          {categories.map(c => (
            <option key={c} value={c} style={{ background: "rgb(15,23,42)" }}>{CATEGORY_ICONS[c]} {c}</option>
          ))}
        </select>
      </div>

      {/* Agent legend */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {Object.entries(AGENT_COLORS).map(([k, v]) => {
          const count = events.filter(e => e.agent === k).length;
          if (count === 0) return null;
          return (
            <button key={k} onClick={() => setFilterAgent(filterAgent === k ? "all" : k)}
              className="flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-all"
              style={{
                background: filterAgent === k ? v.bg : "rgba(255,255,255,0.04)",
                border: `1px solid ${filterAgent === k ? v.color : "rgba(255,255,255,0.08)"}`,
                color: filterAgent === k ? v.color : "rgba(255,255,255,0.5)"
              }}>
              {v.icon} {v.label} <span style={{ opacity: 0.7 }}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Timeline */}
      {loading && (
        <div className="text-center py-16 text-gray-500">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
          Loading spine…
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <p className="text-lg mb-1">No events yet</p>
          <p className="text-sm">Events appear here as agents write to the spine in real-time.</p>
        </div>
      )}

      {!loading && Object.entries(grouped).map(([date, evs]) => (
        <div key={date} className="mb-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{date}</div>
            <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
            <div className="text-xs text-gray-600">{evs.length} events</div>
          </div>
          {evs.map((ev, i) => (
            <EventCard key={ev.id || i} event={ev} />
          ))}
        </div>
      ))}
    </div>
  );
}