import React, { useState, useEffect, useRef, useCallback } from "react";

/**
 * SORO GUARDIAN: EMERGENCY RESPONDER FACILITATION
 * Compliance: v1.2 Audit-Ready (Non-Medical Classification)
 * Features: Visual Handshake, WiFi Spatial Mapping, Google Home Control
 *
 * Wired to SORO Guardian emergency state.
 * Google Home token configured in backend .env — runs in simulation mode until token set.
 */

const API = process.env.REACT_APP_BACKEND_URL;

// --- System Constants ---
const TIMEOUT_SECONDS = 10;
const WARNING_SECONDS = 5;
const TWO_HOUR_PULSE_MS = 7200000; // 120 minutes — matches QR code expiry

// --- Default home layout (overridden by saved config) ---
const DEFAULT_DEVICES = {
  frontDoor:     { id: "lock_01",   label: "Front Door",      icon: "🚪", type: "lock" },
  hallwayLights: { id: "light_01",  label: "Hallway Path",    icon: "💡", type: "light" },
  bedroomLights: { id: "light_02",  label: "Patient Room",    icon: "💡", type: "light" },
  doorSpeaker:   { id: "spk_01",    label: "Entry Broadcast", icon: "🔊", type: "speaker" },
};

const DEFAULT_ROOMS = [
  { id: "bedroom", label: "Master Bedroom", icon: "🛏️" },
  { id: "kitchen", label: "Kitchen",        icon: "🍳" },
  { id: "study",   label: "Study",          icon: "📚" },
  { id: "lounge",  label: "Living Room",    icon: "🛋️" },
  { id: "bathroom",label: "Bathroom",       icon: "🚿" },
];

// --- Send command through backend (handles Google Home token + audit) ---
async function sendHomeCommand(deviceId, command, params = {}, auditCode = null) {
  try {
    const res = await fetch(`${API}/api/home/command`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        device_id: deviceId,
        command,
        params,
        audit_code: auditCode,
        triggered_by: "responder_facilitation",
      }),
    });
    return res.json();
  } catch (e) {
    console.error("Home command failed:", e);
    return { success: false, error: e.message };
  }
}

// --- Audit log entry component ---
function AuditEntry({ log }) {
  const color = log.type === "critical" ? "#f87171" : log.type === "warning" ? "#fbbf24" : "#94a3b8";
  return (
    <div style={{ fontSize: "11px", padding: "8px", borderBottom: "1px solid #1e293b", color }}>
      <strong>[{log.time}]</strong>{log.auditCode ? <span style={{ color: "#38bdf8", marginLeft: 4 }}>{log.auditCode}</span> : null}
      <span style={{ marginLeft: 4 }}>{log.message}</span>
    </div>
  );
}

// --- Room path visualiser ---
function RescuePath({ devices, arrivalStep, clientRoom, rooms }) {
  const room = rooms.find(r => r.id === clientRoom);
  return (
    <div style={{ height: 160, background: "#0f172a", borderRadius: 10, position: "relative", border: "1px dashed #334155", overflow: "hidden" }}>
      {/* Door */}
      <div style={{ position: "absolute", top: 18, left: 18, display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: "1.4rem" }}>{devices.frontDoor.icon}</span>
        <span style={{ fontSize: "0.75rem", color: arrivalStep >= 1 ? "#fbbf24" : "#475569", fontWeight: 700 }}>
          {arrivalStep >= 1 ? "UNLOCKED" : "LOCKED"}
        </span>
      </div>

      {/* Path arrow */}
      <div style={{ position: "absolute", top: "50%", left: 70, right: 80, height: 2, background: arrivalStep >= 2 ? "#fde047" : "#1e293b", transition: "background 0.5s", transform: "translateY(-50%)" }} />
      {arrivalStep >= 2 && (
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", fontSize: "1.2rem", color: "#fde047" }}>
          {devices.hallwayLights.icon}
        </div>
      )}

      {/* Hallway lights label */}
      <div style={{ position: "absolute", top: 68, left: 18, fontSize: "0.7rem", color: arrivalStep >= 2 ? "#fde047" : "#475569" }}>
        {arrivalStep >= 2 ? "PATH LIT" : "PATH OFF"}
      </div>

      {/* Client location */}
      <div style={{ position: "absolute", bottom: 18, right: 18, textAlign: "right" }}>
        <div style={{ fontSize: "1.4rem", color: arrivalStep >= 2 ? "#38bdf8" : "#475569" }}>👤</div>
        <div style={{ fontSize: "0.7rem", color: "#38bdf8", fontWeight: 700 }}>{room ? room.label.toUpperCase() : "ROOM"}</div>
        {arrivalStep >= 2 && <div style={{ fontSize: "0.65rem", color: "#fde047" }}>{devices.bedroomLights.icon} LIT</div>}
      </div>

      {/* Audio broadcast indicator */}
      {arrivalStep >= 3 && (
        <div style={{ position: "absolute", top: 18, right: 18, fontSize: "0.7rem", color: "#a78bfa", display: "flex", alignItems: "center", gap: 4 }}>
          {devices.doorSpeaker.icon} <span style={{ animation: "pulse 1s infinite" }}>LIVE</span>
        </div>
      )}
    </div>
  );
}

export default function HomeGuardian() {
  // --- System State ---
  const [systemState, setSystemState]   = useState("SAFE");   // SAFE | WARNING | CRITICAL
  const [clientRoom, setClientRoom]     = useState("bedroom");
  const [emergencyActive, setEmergencyActive] = useState(false);
  const [arrivalStep, setArrivalStep]   = useState(0);         // 0:Idle 1:Unlocking 2:Lighting 3:Audio 4:Active
  const [simMode, setSimMode]           = useState(true);      // true until Google Home token set

  // --- Safety Monitoring ---
  const [isOccupied, setIsOccupied]       = useState(false);
  const [isMotionless, setIsMotionless]   = useState(false);
  const [motionlessTime, setMotionlessTime] = useState(0);

  // --- Config (loaded from backend) ---
  const [rooms, setRooms]     = useState(DEFAULT_ROOMS);
  const [devices, setDevices] = useState(DEFAULT_DEVICES);
  const [configOpen, setConfigOpen] = useState(false);

  // --- Audit Log ---
  const [auditLog, setAuditLog] = useState([]);

  const addAudit = useCallback((type, message, auditCode = null) => {
    setAuditLog(prev => [{
      id: Date.now(),
      type,
      message,
      auditCode,
      time: new Date().toLocaleTimeString(),
    }, ...prev].slice(0, 20));
  }, []);

  // Load home config and check Google Home token status
  useEffect(() => {
    fetch(`${API}/api/home/config`)
      .then(r => r.json())
      .then(cfg => {
        if (cfg.rooms?.length) setRooms(cfg.rooms);
        if (cfg.devices)       setDevices({ ...DEFAULT_DEVICES, ...cfg.devices });
      })
      .catch(() => {});
  }, []);

  // Check if emergency is already active in the system
  useEffect(() => {
    fetch(`${API}/api/patient/status`)
      .then(r => r.json())
      .then(s => {
        if (s.level === "red") {
          setEmergencyActive(true);
          setSystemState("CRITICAL");
          addAudit("critical", "🚨 System emergency state detected — responder facilitation active.", "12.1");
        }
      })
      .catch(() => {});
  }, [addAudit]);

  // --- Emergency Arrival Sequence — The Visual Handshake ---
  const triggerRescuePath = useCallback(async () => {
    if (arrivalStep > 0) return;
    setArrivalStep(1);
    addAudit("critical", "📸 Visual Handshake: Emergency vehicle confirmed.", "12.5");

    // A — Unlock entry
    const lockRes = await sendHomeCommand(devices.frontDoor.id, "action.devices.commands.LockUnlock", { lock: false }, "12.8");
    addAudit("warning",
      lockRes.simulated ? "🔓 12.8: Entry unlocked [SIMULATION — Google Home token not set]." : "🔓 12.8: Entry unlocked.",
      "12.8"
    );
    if (lockRes.simulated) setSimMode(true);
    setArrivalStep(2);

    // B — Light the path
    setTimeout(async () => {
      await sendHomeCommand(devices.hallwayLights.id, "action.devices.commands.OnOff", { on: true }, "12.9");
      await sendHomeCommand(devices.bedroomLights.id, "action.devices.commands.OnOff", { on: true }, "12.9");
      const room = rooms.find(r => r.id === clientRoom);
      addAudit("info", `💡 12.9: Visual path activated to ${room?.label || clientRoom}.`, "12.9");
      setArrivalStep(3);
    }, 1000);

    // C — Audio guidance
    setTimeout(async () => {
      const room = rooms.find(r => r.id === clientRoom);
      const msg = `Assistance required in the ${room?.label || clientRoom}. Entry is unlocked. Please proceed directly.`;
      await sendHomeCommand(devices.doorSpeaker.id, "action.devices.commands.Broadcast", { message: msg }, "12.9");
      addAudit("info", "🔊 12.9: Audio guidance broadcast active.", "12.9");
      setArrivalStep(4);
    }, 2000);
  }, [arrivalStep, clientRoom, devices, rooms, addAudit]);

  // --- Session Close & Re-Secure ---
  const terminateSession = useCallback(async (isManual = true) => {
    addAudit("info",
      isManual ? "🔐 Manual close: Securing home." : "🕒 12.6.4: Two-hour pulse — auto-purge.",
      "12.6"
    );

    await sendHomeCommand(devices.frontDoor.id, "action.devices.commands.LockUnlock", { lock: true }, "12.6");
    await sendHomeCommand(devices.hallwayLights.id, "action.devices.commands.OnOff", { on: false }, "12.6");
    await sendHomeCommand(devices.bedroomLights.id, "action.devices.commands.OnOff", { on: false }, "12.6");

    setTimeout(() => {
      setArrivalStep(0);
      setEmergencyActive(false);
      setSystemState("SAFE");
      setIsOccupied(false);
      setIsMotionless(false);
      addAudit("info", "✓ System re-secured. Audit log finalised.", "12.7");
    }, 1500);
  }, [devices, addAudit]);

  // --- 2-hour auto-purge (matches QR code expiry) ---
  useEffect(() => {
    if (arrivalStep !== 4) return;
    const t = setTimeout(() => terminateSession(false), TWO_HOUR_PULSE_MS);
    return () => clearTimeout(t);
  }, [arrivalStep, terminateSession]);

  // --- Motionless detection ---
  useEffect(() => {
    if (!isOccupied || !isMotionless) {
      setMotionlessTime(0);
      return;
    }
    const t = setInterval(() => {
      setMotionlessTime(prev => {
        const next = prev + 1;
        if (next >= TIMEOUT_SECONDS) {
          setSystemState("CRITICAL");
          setEmergencyActive(true);
          addAudit("critical", "🚨 33: Critical pattern deviation — static mass detected.", "33");
        } else if (next >= WARNING_SECONDS) {
          setSystemState("WARNING");
          addAudit("warning", `⚠️ Pattern deviation — motionless ${next}s. Monitoring.`, "33");
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [isOccupied, isMotionless, addAudit]);

  const stateColor = systemState === "CRITICAL" ? "#ef4444" : systemState === "WARNING" ? "#f59e0b" : "#22c55e";
  const stateBg    = systemState === "CRITICAL" ? "#450a0a" : systemState === "WARNING" ? "#451a03" : "#0f2e1f";

  return (
    <div style={{ background: "#0f172a", color: "#f8fafc", minHeight: "100vh", padding: 20, fontFamily: "system-ui, sans-serif" }}>

      {/* Header */}
      <div style={{ borderBottom: "1px solid #334155", paddingBottom: 12, marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ color: "#38bdf8", margin: 0, fontSize: "1.4rem" }}>SORO Guardian — Home Facilitation</h1>
          <p style={{ fontSize: "11px", color: "#475569", margin: "4px 0 0" }}>
            Operational Law v1.2 · Audit-Ready · {simMode ? <span style={{ color: "#f59e0b" }}>SIMULATION MODE — Google Home token not set</span> : <span style={{ color: "#22c55e" }}>GOOGLE HOME LIVE</span>}
          </p>
        </div>
        <button onClick={() => setConfigOpen(c => !c)} style={{ background: "#1e293b", border: "1px solid #334155", color: "#94a3b8", padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: "0.8rem" }}>
          ⚙️ Configure Rooms
        </button>
      </div>

      {/* Room config panel */}
      {configOpen && (
        <div style={{ background: "#1e293b", borderRadius: 10, padding: 16, marginBottom: 20, border: "1px solid #334155" }}>
          <p style={{ color: "#94a3b8", fontSize: "0.8rem", margin: "0 0 10px" }}>
            Set the room where the patient is usually located. This guides responders directly.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {rooms.map(r => (
              <button key={r.id} onClick={() => setClientRoom(r.id)} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${clientRoom === r.id ? "#38bdf8" : "#334155"}`, background: clientRoom === r.id ? "rgba(56,189,248,0.15)" : "transparent", color: clientRoom === r.id ? "#38bdf8" : "#94a3b8", cursor: "pointer", fontSize: "0.85rem" }}>
                {r.icon} {r.label}
              </button>
            ))}
          </div>
          <p style={{ color: "#475569", fontSize: "0.72rem", margin: "12px 0 0" }}>To add Google Home devices, set GOOGLE_HOME_TOKEN in the backend environment settings.</p>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20 }}>

        {/* Main panel */}
        <div>
          {/* Status block */}
          <div style={{ background: stateBg, padding: 20, borderRadius: 12, border: `2px solid ${stateColor}`, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: stateColor, boxShadow: `0 0 10px ${stateColor}`, animation: systemState === "CRITICAL" ? "pulse 1s infinite" : "none" }} />
              <h2 style={{ margin: 0, fontSize: "1rem", color: stateColor }}>
                {systemState === "CRITICAL" ? "UNUSUAL READING — SEEK ASSISTANCE" : systemState === "WARNING" ? "PATTERN DEVIATION — MONITORING" : "COORDINATION ACTIVE"}
              </h2>
            </div>

            {/* WiFi map status */}
            <p style={{ margin: "0 0 14px", fontSize: "0.85rem", color: "#94a3b8" }}>
              WiFi Map: Patient presence{isOccupied ? <span style={{ color: "#38bdf8" }}> confirmed in <strong>{rooms.find(r => r.id === clientRoom)?.label || clientRoom}</strong></span> : <span style={{ color: "#475569" }}> — no signal</span>}
            </p>

            {/* Visual rescue path */}
            <RescuePath devices={devices} arrivalStep={arrivalStep} clientRoom={clientRoom} rooms={rooms} />

            {/* Motionless indicator */}
            {isMotionless && isOccupied && (
              <div style={{ marginTop: 12, padding: "8px 12px", background: "rgba(239,68,68,0.1)", borderRadius: 8, border: "1px solid rgba(239,68,68,0.3)" }}>
                <p style={{ margin: 0, fontSize: "0.82rem", color: "#fca5a5" }}>
                  Static mass detected — {motionlessTime}s of {TIMEOUT_SECONDS}s threshold
                </p>
                <div style={{ height: 4, background: "#1e293b", borderRadius: 2, marginTop: 6, overflow: "hidden" }}>
                  <div style={{ width: `${(motionlessTime / TIMEOUT_SECONDS) * 100}%`, height: "100%", background: motionlessTime >= WARNING_SECONDS ? "#ef4444" : "#f59e0b", transition: "width 1s linear, background 0.3s" }} />
                </div>
              </div>
            )}
          </div>

          {/* Simulation controls (for testing) */}
          <div style={{ background: "#1e293b", borderRadius: 10, padding: 14, marginBottom: 16, border: "1px solid #334155" }}>
            <p style={{ color: "#475569", fontSize: "0.72rem", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: "0.08em" }}>Simulation Controls (Testing)</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button onClick={() => { setIsOccupied(v => !v); if (isOccupied) { setIsMotionless(false); setMotionlessTime(0); }}} style={{ padding: "10px", borderRadius: 8, cursor: "pointer", background: isOccupied ? "#dc2626" : "#059669", color: "white", border: "none", fontSize: "0.82rem" }}>
                {isOccupied ? "▪ Clear Area" : "▶ Simulate Presence"}
              </button>
              <button disabled={!isOccupied} onClick={() => setIsMotionless(v => !v)} style={{ padding: "10px", borderRadius: 8, cursor: "pointer", background: "#6366f1", color: "white", border: "none", opacity: isOccupied ? 1 : 0.4, fontSize: "0.82rem" }}>
                {isMotionless ? "▶ Restore Motion" : "▪ Simulate Pattern Deviation"}
              </button>
            </div>
          </div>

          {/* Emergency responder facilitation */}
          {emergencyActive && (
            <div style={{ padding: 20, background: "#0c4a6e", borderRadius: 12, border: "2px solid #0ea5e9" }}>
              <h3 style={{ margin: "0 0 12px", color: "#38bdf8", fontSize: "1rem" }}>🚨 Responder Facilitation — Active</h3>

              {arrivalStep === 0 && (
                <>
                  <p style={{ color: "#94a3b8", fontSize: "0.85rem", margin: "0 0 12px" }}>
                    Camera detection scanning for emergency vehicle. Trigger manually if automatic detection has not fired.
                  </p>
                  <button onClick={triggerRescuePath} style={{ width: "100%", padding: 16, background: "#0ea5e9", color: "white", borderRadius: 10, fontWeight: 800, cursor: "pointer", border: "none", fontSize: "1rem", letterSpacing: "0.05em" }}>
                    MANUAL ARRIVAL HANDSHAKE
                  </button>
                </>
              )}

              {arrivalStep > 0 && arrivalStep < 4 && (
                <div style={{ textAlign: "center", padding: 16 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid #38bdf8", borderTopColor: "transparent", animation: "spin 1s linear infinite", margin: "0 auto 12px" }} />
                  <p style={{ color: "#38bdf8", fontWeight: 700, margin: 0 }}>
                    {arrivalStep === 1 ? "Unlocking entry..." : arrivalStep === 2 ? "Lighting path..." : "Broadcasting guidance..."}
                  </p>
                </div>
              )}

              {arrivalStep === 4 && (
                <div>
                  <div style={{ padding: "10px 14px", background: "rgba(56,189,248,0.1)", borderRadius: 8, marginBottom: 12, border: "1px solid rgba(56,189,248,0.25)" }}>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "#7dd3fc" }}>
                      <strong>Protocol 12.5:</strong> Entry unlocked · Path lit · Audio active · QR Vault accessible.<br />
                      <span style={{ color: "#475569" }}>Session purges automatically in 120 minutes.</span>
                    </p>
                  </div>
                  <button onClick={() => terminateSession(true)} style={{ width: "100%", padding: 16, background: "#16a34a", color: "white", borderRadius: 10, fontWeight: 800, cursor: "pointer", border: "none", fontSize: "1rem" }}>
                    🔐 SECURE HOME &amp; CLOSE SESSION
                  </button>
                </div>
              )}
            </div>
          )}

          {!emergencyActive && (
            <div style={{ padding: "12px 16px", background: "rgba(34,197,94,0.08)", borderRadius: 10, border: "1px solid rgba(34,197,94,0.2)", marginTop: 8 }}>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "rgb(134,239,172)" }}>
                ✓ Standing by. Responder facilitation activates automatically when a SORO emergency is triggered.
              </p>
            </div>
          )}
        </div>

        {/* Audit sidebar */}
        <div style={{ background: "#0b1120", borderRadius: 12, border: "1px solid #1e293b", overflow: "hidden", display: "flex", flexDirection: "column", maxHeight: 600 }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid #1e293b", background: "#0f172a" }}>
            <p style={{ margin: 0, fontSize: "0.72rem", color: "#475569", textTransform: "uppercase", letterSpacing: "0.1em" }}>System Audit Log</p>
          </div>
          <div style={{ overflowY: "auto", flex: 1 }}>
            {auditLog.length === 0 ? (
              <p style={{ color: "#334155", fontSize: "0.78rem", padding: 16, textAlign: "center" }}>No events recorded yet.</p>
            ) : auditLog.map(log => <AuditEntry key={log.id} log={log} />)}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
        @keyframes spin  { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
