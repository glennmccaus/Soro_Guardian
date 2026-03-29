import React, { useRef, useEffect } from "react";

const ACTOR_COLORS = {
  SORO:"rgb(212,175,55)", KODA:"rgb(34,197,94)", POOHBAH:"rgb(167,139,250)",
  JAYDA:"rgb(244,114,182)", NELSON:"rgb(52,211,153)", SYSTEM:"rgb(156,163,175)",
  WATCHDOG:"rgb(239,68,68)",
};

function actorColor(actor) {
  const key = (actor || "").toUpperCase().split(" ")[0];
  return ACTOR_COLORS[key] || "rgb(99,102,241)";
}

export default function MissionTimeline({ events, calmMode }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = 0;
  }, [events.length]);

  const recent = [...events].slice(-60).reverse();

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, flexShrink: 0 }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: "#4b5563", letterSpacing: "0.09em" }}>EVENT TIMELINE</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e",
            boxShadow: "0 0 5px #22c55e", animation: "cr-pulse 2s infinite" }} />
          <span style={{ color: "#374151", fontSize: 9, fontFamily: "monospace" }}>LIVE · {events.length}</span>
        </div>
      </div>

      {/* Horizontal scroll strip */}
      <div ref={ref} style={{
        flex: 1, display: "flex", alignItems: "center", gap: 6,
        overflowX: "auto", overflowY: "hidden",
        scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.1) transparent",
        paddingBottom: 2,
      }}>
        {recent.length === 0 && (
          <div style={{ color: "#374151", fontSize: 11, whiteSpace: "nowrap" }}>
            Awaiting events…
          </div>
        )}
        {recent.map((e, i) => {
          const isAlert = typeof e === "string" && e.includes("⚠");
          const ac = actorColor(typeof e === "object" ? e.actor : e);
          const label = typeof e === "object"
            ? `${e.timestamp} — ${e.actor}: ${e.action}`
            : e;
          const dimmed = calmMode && !isAlert;

          return (
            <div key={i} style={{
              flexShrink: 0, borderRadius: 6, padding: "5px 10px",
              background: isAlert ? "rgba(239,68,68,0.1)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${isAlert ? "rgba(239,68,68,0.4)" : ac + "25"}`,
              minWidth: 130, maxWidth: 220,
              opacity: dimmed ? 0.35 : 1,
              transition: "opacity 0.5s ease",
            }}>
              <div style={{ fontSize: 10, color: isAlert ? "#ef4444" : ac, fontWeight: 600,
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}