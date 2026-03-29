import React, { useEffect, useRef } from "react";

const SOURCE_COLORS = {
  SORO:    "#22d3ee", JAYDA: "#a78bfa", ECHO: "#fb7185", KODA: "#4ade80",
  SYSTEM:  "#6b7280", WATCHDOG: "#f59e0b", USER: "#e2e8f0",
};

export default function CRTimeline({ events }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [events]);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", padding: "6px 12px" }}>
      <div style={{ fontSize: 9, color: "#6b7280", letterSpacing: 2, marginBottom: 4, fontWeight: 700, flexShrink: 0 }}>
        LIVE EVENT TIMELINE — {events.length} EVENTS
      </div>
      <div style={{ flex: 1, overflowY: "auto", fontFamily: "'Courier New', Courier, monospace" }}>
        {events.length === 0 && (
          <div style={{ fontSize: 10, color: "#374151", padding: "4px 0" }}>Awaiting events...</div>
        )}
        {events.map((ev, i) => {
          const srcColor = SOURCE_COLORS[ev.source] || "#6b7280";
          const isAlert  = ev.msg?.includes("⚠") || ev.msg?.includes("🚨");
          return (
            <div key={i} style={{ fontSize: 10, lineHeight: "18px", color: isAlert ? "#fca5a5" : "#9ca3af" }}>
              <span style={{ color: "#374151" }}>{ev.ts}</span>
              {"  "}
              <span style={{ color: srcColor, fontWeight: 700 }}>{ev.source}:</span>
              {"  "}
              <span>{ev.msg}</span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}