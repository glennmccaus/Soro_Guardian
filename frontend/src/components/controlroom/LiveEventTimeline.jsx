import React, { useEffect, useRef } from "react";
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";

const AGENT_COLORS = {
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

export default function LiveEventTimeline({ events, setEvents }) {
  const bottomRef = useRef(null);

  // Real-time subscription
  useEffect(() => {
    const unsub = base44.entities.SOROEvent.subscribe((ev) => {
      if (ev.type === "create") {
        setEvents(prev => [ev.data, ...prev].slice(0, 200));
      }
    });
    return unsub;
  }, []);

  const agentOf = (ev) => AGENT_COLORS[ev.agent] || AGENT_COLORS.system;

  const getLabel = (ev) => {
    if (ev.data?.summary) return ev.data.summary.slice(0, 80);
    if (ev.data?.triage_status) return `Triage: ${ev.data.triage_status.toUpperCase()}`;
    if (ev.data?.pattern) return `Pattern: ${ev.data.pattern}`;
    if (ev.data?.heart_rate) return `HR ${ev.data.heart_rate}bpm${ev.data.oxygen ? ` · O₂ ${ev.data.oxygen}%` : ""}`;
    return ev.event_type?.replace(/_/g, " ");
  };

  return (
    <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Live Event Timeline</div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" style={{ boxShadow: "0 0 5px rgb(34,197,94)" }} />
          <span className="text-gray-600" style={{ fontSize: "9px" }}>LIVE · {events.length} EVENTS</span>
        </div>
      </div>

      {events.length === 0 && (
        <div className="text-center py-4 text-gray-600" style={{ fontSize: "11px" }}>
          Awaiting events… agents will write here as they act.
        </div>
      )}

      <div className="overflow-x-auto">
        <div className="flex gap-0 min-w-0" style={{ maxHeight: "64px", overflowY: "hidden" }}>
          {/* Horizontal scrolling timeline */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1" style={{ minWidth: 0 }}>
            {[...events].reverse().map((ev, i) => {
              const meta = agentOf(ev);
              const pc = PRIORITY_COLORS[ev.priority] || PRIORITY_COLORS.medium;
              return (
                <React.Fragment key={ev.id || i}>
                  <div className="flex-shrink-0 rounded-lg px-2.5 py-1.5 cursor-default group relative"
                    style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${meta.color}25`, minWidth: "120px", maxWidth: "180px" }}>
                    <div className="flex items-center gap-1 mb-0.5">
                      <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: meta.color, boxShadow: `0 0 4px ${meta.color}` }} />
                      <span style={{ color: meta.color, fontSize: "9px", fontWeight: 700, letterSpacing: "0.06em" }}>
                        {meta.icon} {ev.agent?.toUpperCase()}
                      </span>
                      <div className="w-1 h-1 rounded-full ml-auto" style={{ background: pc }} />
                    </div>
                    <div className="text-white truncate" style={{ fontSize: "10px", lineHeight: 1.3 }}>{getLabel(ev)}</div>
                    <div className="text-gray-600" style={{ fontSize: "8px" }}>
                      {ev.timestamp ? format(new Date(ev.timestamp), "HH:mm:ss") : ""}
                    </div>
                  </div>
                  {i < events.length - 1 && (
                    <div className="flex-shrink-0 text-gray-700" style={{ fontSize: "10px" }}>→</div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}