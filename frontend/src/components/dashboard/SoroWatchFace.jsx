import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";

export default function SoroWatchFace({ vitals = [] }) {
  const [time, setTime] = useState(new Date());
  const [latestVital, setLatestVital] = useState(null);

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Subscribe to real-time vital updates
  useEffect(() => {
    if (vitals.length > 0) setLatestVital(vitals[0]);
  }, [vitals]);

  useEffect(() => {
    const unsub = base44.entities.VitalSign.subscribe((event) => {
      if (event.type === "create" || event.type === "update") {
        setLatestVital(event.data);
      }
    });
    return unsub;
  }, []);

  const hr = latestVital?.heart_rate ?? "--";
  const spo2 = latestVital?.oxygen_saturation ?? "--";
  const bp = latestVital?.blood_pressure_systolic
    ? `${latestVital.blood_pressure_systolic}/${latestVital.blood_pressure_diastolic}`
    : "--/--";

  // Clock hands
  const sec = time.getSeconds();
  const min = time.getMinutes();
  const hr12 = time.getHours() % 12;

  const secDeg = sec * 6;
  const minDeg = min * 6 + sec * 0.1;
  const hrDeg = hr12 * 30 + min * 0.5;

  const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const dayStr = `${days[time.getDay()]}, ${months[time.getMonth()]} ${time.getDate()}`;

  const size = 260; // watch face diameter
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - 4;

  // Generate tick marks
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const angle = (i * 6 - 90) * (Math.PI / 180);
    const isMajor = i % 5 === 0;
    const r1 = R - 2;
    const r2 = isMajor ? R - 14 : R - 8;
    return {
      x1: cx + r1 * Math.cos(angle),
      y1: cy + r1 * Math.sin(angle),
      x2: cx + r2 * Math.cos(angle),
      y2: cy + r2 * Math.sin(angle),
      isMajor,
    };
  });

  // Ring arcs
  const arc = (startDeg, endDeg, r) => {
    const s = ((startDeg - 90) * Math.PI) / 180;
    const e = ((endDeg - 90) * Math.PI) / 180;
    const x1 = cx + r * Math.cos(s);
    const y1 = cy + r * Math.sin(s);
    const x2 = cx + r * Math.cos(e);
    const y2 = cy + r * Math.sin(e);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  };

  const gold = "rgb(212,175,55)";
  const goldDim = "rgba(212,175,55,0.35)";
  const navy = "rgb(8,12,40)";

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative rounded-full flex items-center justify-center"
        style={{
          width: size,
          height: size,
          background: `radial-gradient(ellipse at 35% 30%, rgb(14,20,60) 0%, rgb(6,9,30) 70%, rgb(3,5,18) 100%)`,
          border: `3px solid rgba(212,175,55,0.6)`,
          boxShadow: `0 0 32px rgba(212,175,55,0.25), 0 0 80px rgba(0,0,0,0.8), inset 0 0 40px rgba(0,0,0,0.5)`,
        }}
      >
        <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0 }}>
          <defs>
            <radialGradient id="faceGrad" cx="40%" cy="35%">
              <stop offset="0%" stopColor="rgb(20,30,80)" />
              <stop offset="100%" stopColor="rgb(4,7,22)" />
            </radialGradient>
          </defs>

          {/* Outer ring */}
          <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r={R - 18} fill="none" stroke="rgba(212,175,55,0.15)" strokeWidth="1" />

          {/* Decorative arcs */}
          <path d={arc(20, 160, R - 22)} fill="none" stroke="rgba(212,175,55,0.2)" strokeWidth="1" />
          <path d={arc(200, 340, R - 22)} fill="none" stroke="rgba(212,175,55,0.2)" strokeWidth="1" />

          {/* Tick marks */}
          {ticks.map((tk, i) => (
            <line
              key={i}
              x1={tk.x1} y1={tk.y1} x2={tk.x2} y2={tk.y2}
              stroke={tk.isMajor ? "rgba(212,175,55,0.8)" : "rgba(212,175,55,0.3)"}
              strokeWidth={tk.isMajor ? 2 : 1}
            />
          ))}

          {/* Stars */}
          {[0,1,2,3,4].map(i => (
            <text key={i} x={cx - 30 + i * 14} y={cy - 68} textAnchor="middle" fill="rgba(212,175,55,0.8)" fontSize="9">★</text>
          ))}

          {/* SORO text */}
          <text x={cx} y={cy - 48} textAnchor="middle" fill="rgb(212,175,55)"
            fontSize="22" fontWeight="900" letterSpacing="6" fontFamily="monospace">SORO</text>

          {/* Date */}
          <text x={cx} y={cy - 30} textAnchor="middle" fill="rgba(212,175,55,0.7)"
            fontSize="8" fontWeight="600" letterSpacing="2" fontFamily="monospace">{dayStr}</text>

          {/* HR large number */}
          <text x={cx} y={cy + 20} textAnchor="middle" fill="rgb(212,175,55)"
            fontSize="46" fontWeight="900" fontFamily="monospace">{hr}</text>
          <text x={cx} y={cy + 34} textAnchor="middle" fill="rgba(212,175,55,0.7)"
            fontSize="8" letterSpacing="3" fontFamily="monospace">BPM</text>

          {/* Bottom arc label */}
          <path id="bottomArc" d={arc(140, 400, R - 28)} fill="none" />
          <text fill="rgba(212,175,55,0.85)" fontSize="8" fontWeight="700" letterSpacing="5" fontFamily="monospace">
            <textPath href="#bottomArc" startOffset="50%" textAnchor="middle">HEALTH ASSISTANT</textPath>
          </text>

          {/* SpO2 left */}
          <text x={cx - 70} y={cy + 10} textAnchor="middle" fill="rgba(212,175,55,0.5)" fontSize="7" fontFamily="monospace">SpO₂</text>
          <text x={cx - 70} y={cy + 22} textAnchor="middle" fill="rgba(212,175,55,0.9)" fontSize="13" fontWeight="700" fontFamily="monospace">{spo2}{spo2 !== "--" ? "%" : ""}</text>

          {/* BP right */}
          <text x={cx + 70} y={cy + 10} textAnchor="middle" fill="rgba(212,175,55,0.5)" fontSize="7" fontFamily="monospace">BP</text>
          <text x={cx + 70} y={cy + 22} textAnchor="middle" fill="rgba(212,175,55,0.9)" fontSize="10" fontWeight="700" fontFamily="monospace">{bp}</text>

          {/* Hour hand */}
          <line
            x1={cx} y1={cy}
            x2={cx + 55 * Math.cos(((hrDeg - 90) * Math.PI) / 180)}
            y2={cy + 55 * Math.sin(((hrDeg - 90) * Math.PI) / 180)}
            stroke="rgb(212,175,55)" strokeWidth="4" strokeLinecap="round"
          />
          {/* Minute hand */}
          <line
            x1={cx} y1={cy}
            x2={cx + 72 * Math.cos(((minDeg - 90) * Math.PI) / 180)}
            y2={cy + 72 * Math.sin(((minDeg - 90) * Math.PI) / 180)}
            stroke="rgb(212,175,55)" strokeWidth="2.5" strokeLinecap="round"
          />
          {/* Second hand */}
          <line
            x1={cx - 18 * Math.cos(((secDeg - 90) * Math.PI) / 180)}
            y1={cy - 18 * Math.sin(((secDeg - 90) * Math.PI) / 180)}
            x2={cx + 78 * Math.cos(((secDeg - 90) * Math.PI) / 180)}
            y2={cy + 78 * Math.sin(((secDeg - 90) * Math.PI) / 180)}
            stroke="rgba(255,60,60,0.9)" strokeWidth="1.5" strokeLinecap="round"
          />
          {/* Center dot */}
          <circle cx={cx} cy={cy} r={5} fill="rgb(212,175,55)" />
          <circle cx={cx} cy={cy} r={2} fill="rgb(8,12,40)" />
        </svg>
      </div>

      {/* Live indicator */}
      <div className="flex items-center gap-2 mt-3">
        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" style={{ boxShadow: "0 0 6px rgba(34,197,94,0.8)" }} />
        <span className="text-xs text-gray-400">Live from SORO</span>
      </div>
    </div>
  );
}