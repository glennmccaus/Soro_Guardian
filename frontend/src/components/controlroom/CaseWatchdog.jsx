import React, { useState, useEffect } from "react";
import { differenceInSeconds } from "date-fns";

const SILENT_THRESHOLD_SECONDS = 60;
const CHECK_INTERVAL_MS = 30000;

export default function CaseWatchdog({ triageEvents, spineEvents }) {
  const [now, setNow] = useState(new Date());

  // Tick every 30s
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), CHECK_INTERVAL_MS);
    return () => clearInterval(t);
  }, []);

  const activeCases = triageEvents.filter(t => !t.poohbah_reviewed || t.triage_status === "red");

  // For each active case, find most recent spine event
  const silentCases = activeCases.filter(t => {
    const lastEvent = spineEvents.find(e => e.user_email === t.user_email);
    if (!lastEvent?.timestamp) return true;
    return differenceInSeconds(now, new Date(lastEvent.timestamp)) > SILENT_THRESHOLD_SECONDS;
  });

  const unassigned = activeCases.filter(t => !t.baseline_reference);

  const allOk = activeCases.length > 0 && silentCases.length === 0 && unassigned.length === 0;
  const critical = silentCases.length > 0;

  return (
    <div className="rounded-xl px-4 py-3 flex items-center gap-6"
      style={{
        background: critical ? "rgba(239,68,68,0.07)" : "rgba(255,255,255,0.02)",
        border: `1px solid ${critical ? "rgba(239,68,68,0.3)" : "rgba(255,255,255,0.07)"}`,
      }}>

      {/* Label */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <div className="w-2 h-2 rounded-full" style={{
          background: critical ? "rgb(239,68,68)" : allOk ? "rgb(34,197,94)" : "rgb(251,146,60)",
          boxShadow: `0 0 5px ${critical ? "rgb(239,68,68)" : allOk ? "rgb(34,197,94)" : "rgb(251,146,60)"}`,
          animation: critical ? "pulse 1s infinite" : "none",
        }} />
        <span className="font-bold" style={{ color: "rgb(212,175,55)", fontSize: "10px", letterSpacing: "0.08em" }}>CASE WATCHDOG</span>
      </div>

      <div className="w-px self-stretch" style={{ background: "rgba(255,255,255,0.06)" }} />

      {/* Stats */}
      {[
        { label: "Active Cases",     value: activeCases.length,  ok: true,                         okColor: "rgb(34,197,94)",   badColor: "rgb(14,165,233)" },
        { label: "Silent >60s",      value: silentCases.length,  ok: silentCases.length === 0,     okColor: "rgb(34,197,94)",   badColor: "rgb(239,68,68)" },
        { label: "Unassigned",       value: unassigned.length,   ok: unassigned.length === 0,      okColor: "rgb(34,197,94)",   badColor: "rgb(251,146,60)" },
        { label: "Telemetry Loss",   value: silentCases.length,  ok: silentCases.length === 0,     okColor: "rgb(34,197,94)",   badColor: "rgb(239,68,68)" },
      ].map(stat => (
        <div key={stat.label} className="text-center">
          <div className="font-black" style={{
            color: stat.ok ? stat.okColor : stat.badColor,
            fontSize: "18px",
            lineHeight: 1,
          }}>{stat.value}</div>
          <div className="text-gray-600 mt-0.5" style={{ fontSize: "8px", letterSpacing: "0.06em" }}>{stat.label}</div>
        </div>
      ))}

      {/* Silent case names */}
      {silentCases.length > 0 && (
        <>
          <div className="w-px self-stretch" style={{ background: "rgba(255,255,255,0.06)" }} />
          <div className="flex flex-col gap-1">
            <div className="text-red-400 font-bold" style={{ fontSize: "9px", letterSpacing: "0.06em" }}>⚠ SILENT CASES</div>
            {silentCases.map(t => (
              <div key={t.id} className="text-red-300" style={{ fontSize: "10px" }}>
                {t.user_email?.split("@")[0]}
              </div>
            ))}
          </div>
        </>
      )}

      {allOk && (
        <div className="text-green-400" style={{ fontSize: "10px" }}>All cases reporting telemetry ✓</div>
      )}

      {activeCases.length === 0 && (
        <div className="text-gray-600" style={{ fontSize: "10px" }}>No active cases to watch</div>
      )}
    </div>
  );
}