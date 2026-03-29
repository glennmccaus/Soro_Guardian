import React, { useEffect, useRef } from "react";
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";

const AGENT_META = {
  soro:    { color: "rgb(212,175,55)",  icon: "✨" },
  koda:    { color: "rgb(34,197,94)",   icon: "🩺" },
  poohbah: { color: "rgb(167,139,250)", icon: "🔬" },
  jayda:   { color: "rgb(244,114,182)", icon: "🛡️" },
  nelson:  { color: "rgb(52,211,153)",  icon: "🔄" },
  system:  { color: "rgb(156,163,175)", icon: "⚙️" },
  user:    { color: "rgb(99,102,241)",  icon: "👤" },
  device:  { color: "rgb(14,165,233)",  icon: "⌚" },
  carer:   { color: "rgb(251,146,60)",  icon: "🤝" },
};

const PRIORITY_COLORS = {
  low: "rgb(100,116,139)", medium: "rgb(99,102,241)", high: "rgb(251,146,60)", critical: "rgb(239,68,68)"
};

function getLabel(ev) {
  if (ev.data?.summary)       return ev.data.summary.slice(0, 70);
  if (ev.data?.triage_status) return `Triage: ${ev.data.triage_status.toUpperCase()}`;
  if (ev.data?.pattern)       return `Pattern: ${ev.data.pattern}`;
  if (ev.data?.heart_rate)    return `HR ${ev.data.heart_rate}bpm${ev.data.oxygen ? ` · O₂ ${ev.data.oxygen}%` : ""}`;
  return ev.event_type?.replace(/_/g, " ") || "event";
}

export default function EventTimeline({ events, setEvents, calmMode }) {
  const scrollRef = useRef(null);

  // Live subscription
  useEffect(() => {
    const unsub = base44.entities.SOROEvent.subscribe((ev) => {
      if (ev.type === "create") {
        setEvents(prev => [ev.data, ...prev].slice(0, 300));
      }
    });
    return unsub;
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-2 px-0.5 flex-shrink-0">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Event Timeline</div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" style={{ boxShadow: "0 0 5px rgb(34,197,94)" }} />
          <span className="text-gray-600 font-mono" style={{ fontSize: "9px" }}>LIVE · {events.length}</span>
        </div>
      </div>

      {events.length === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-gray-600" style={{ fontSize: "11px" }}>Awaiting events from agents…</div>
        </div>
      )}

      {/* Horizontal scrolling strip — newest left */}
      <div ref={scrollRef} className="flex-1 overflow-x-auto overflow-y-hidden flex items-center gap-2 pb-1"
        style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.1) transparent" }}>
        {events.map((ev, i) => {
          const meta = AGENT_META[ev.agent] || AGENT_META.system;
          const pc   = PRIORITY_COLORS[ev.priority] || PRIORITY_COLORS.medium;
          const isHighPriority = ev.priority === "critical" || ev.priority === "high";
          const dimmed = calmMode && !isHighPriority;

          return (
            <div key={ev.id || i}
              className="flex-shrink-0 rounded-lg px-2.5 py-2 transition-all duration-500"
              style={{
                background: isHighPriority ? `${pc}12` : "rgba(255,255,255,0.04)",
                border: `1px solid ${meta.color}${isHighPriority ? "50" : "25"}`,
                minWidth: "130px",
                maxWidth: "180px",
                opacity: dimmed ? 0.3 : 1,
              }}>
              <div className="flex items-center gap-1 mb-1">
                <span style={{ fontSize: "9px" }}>{meta.icon}</span>
                <span className="font-bold" style={{ color: meta.color, fontSize: "8px", letterSpacing: "0.06em" }}>
                  {ev.agent?.toUpperCase()}
                </span>
                <div className="w-1 h-1 rounded-full ml-auto flex-shrink-0" style={{ background: pc }} />
              </div>
              <div className="text-white truncate" style={{ fontSize: "10px", lineHeight: 1.3 }}>{getLabel(ev)}</div>
              <div className="text-gray-600 mt-1 font-mono" style={{ fontSize: "8px" }}>
                {ev.timestamp ? format(new Date(ev.timestamp), "HH:mm:ss") : ""}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}