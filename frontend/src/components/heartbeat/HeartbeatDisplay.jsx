import React, { useEffect, useRef, useState, useCallback } from 'react';

// ─── Web Audio — lub-dub generator ────────────────────────────────────────────
function createLubDub(audioCtx, time, volume = 0.5) {
  // LUB — lower, longer thud (mitral/tricuspid valves closing)
  const lubGain = audioCtx.createGain();
  lubGain.gain.setValueAtTime(0, time);
  lubGain.gain.linearRampToValueAtTime(volume * 0.9, time + 0.01);
  lubGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
  lubGain.connect(audioCtx.destination);

  const lubOsc = audioCtx.createOscillator();
  lubOsc.type = 'sine';
  lubOsc.frequency.setValueAtTime(58, time);
  lubOsc.frequency.exponentialRampToValueAtTime(38, time + 0.14);
  lubOsc.connect(lubGain);
  lubOsc.start(time);
  lubOsc.stop(time + 0.15);

  // DUB — slightly higher, shorter snap (aortic/pulmonary valves closing)
  const dubTime = time + 0.18;
  const dubGain = audioCtx.createGain();
  dubGain.gain.setValueAtTime(0, dubTime);
  dubGain.gain.linearRampToValueAtTime(volume * 0.65, dubTime + 0.008);
  dubGain.gain.exponentialRampToValueAtTime(0.001, dubTime + 0.1);
  dubGain.connect(audioCtx.destination);

  const dubOsc = audioCtx.createOscillator();
  dubOsc.type = 'sine';
  dubOsc.frequency.setValueAtTime(75, dubTime);
  dubOsc.frequency.exponentialRampToValueAtTime(50, dubTime + 0.1);
  dubOsc.connect(dubGain);
  dubOsc.start(dubTime);
  dubOsc.stop(dubTime + 0.11);
}

// ─── Anatomical heart SVG path ─────────────────────────────────────────────────
// A simplified but recognisable anatomical heart — not a cartoon, not horrifying
function AnatomicalHeart({ scale = 1, opacity = 0.92 }) {
  return (
    <svg
      viewBox="0 0 100 100"
      style={{
        width: '58%',
        height: '58%',
        transform: `scale(${scale})`,
        transformOrigin: 'center',
        transition: 'transform 0.06s ease-out',
        filter: 'drop-shadow(0 0 6px rgba(180,0,0,0.6))',
        opacity,
      }}
    >
      <defs>
        <radialGradient id="heartFill" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#c0392b" />
          <stop offset="45%" stopColor="#922b21" />
          <stop offset="100%" stopColor="#641e16" />
        </radialGradient>
        <radialGradient id="aortaGrad" cx="50%" cy="30%" r="60%">
          <stop offset="0%" stopColor="#e74c3c" />
          <stop offset="100%" stopColor="#922b21" />
        </radialGradient>
      </defs>

      {/* Main heart body */}
      <path
        d="M50 85
           C30 72, 12 60, 10 44
           C8 30, 16 18, 28 17
           C36 16, 43 21, 50 30
           C57 21, 64 16, 72 17
           C84 18, 92 30, 90 44
           C88 60, 70 72, 50 85Z"
        fill="url(#heartFill)"
        stroke="rgba(100,0,0,0.4)"
        strokeWidth="0.8"
      />

      {/* Aortic arch — the big artery coming off the top */}
      <path
        d="M50 30 C50 22, 46 14, 40 10 C36 7, 32 8, 32 12 C32 16, 36 17, 38 20"
        fill="none"
        stroke="#c0392b"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M40 10 C44 6, 54 6, 58 10 C62 14, 62 20, 58 22"
        fill="none"
        stroke="#c0392b"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* Pulmonary artery — slightly left */}
      <path
        d="M44 22 C38 16, 30 14, 26 18"
        fill="none"
        stroke="#a93226"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Right ventricle ridge */}
      <path
        d="M28 50 C26 42, 30 34, 38 32 C42 31, 46 34, 48 40"
        fill="none"
        stroke="rgba(180,60,60,0.35)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Coronary vessel suggestions */}
      <path
        d="M50 45 C44 48, 38 55, 36 65"
        fill="none"
        stroke="rgba(200,80,80,0.3)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M50 45 C56 50, 60 58, 58 68"
        fill="none"
        stroke="rgba(200,80,80,0.25)"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Highlight — wet tissue sheen */}
      <ellipse cx="36" cy="35" rx="9" ry="6" fill="rgba(255,120,100,0.18)" transform="rotate(-20,36,35)" />
    </svg>
  );
}

// ─── Glass Love Heart ──────────────────────────────────────────────────────────
function GlassLoveHeart({ pulseGlow }) {
  return (
    <svg
      viewBox="0 0 200 190"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    >
      <defs>
        {/* Main glass body gradient */}
        <radialGradient id="glassBody" cx="38%" cy="32%" r="70%">
          <stop offset="0%"  stopColor="#ff6b7a" stopOpacity="0.55" />
          <stop offset="35%" stopColor="#cc1a2e" stopOpacity="0.75" />
          <stop offset="70%" stopColor="#8b0a1a" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#4a0010" stopOpacity="0.95" />
        </radialGradient>

        {/* Inner glow that pulses */}
        <radialGradient id="innerGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%"  stopColor="#ff3355" stopOpacity={pulseGlow ? "0.5" : "0.15"} />
          <stop offset="100%" stopColor="#cc0022" stopOpacity="0" />
        </radialGradient>

        {/* Glass edge highlight */}
        <linearGradient id="edgeSheen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor="rgba(255,200,200,0.5)" />
          <stop offset="30%"  stopColor="rgba(255,100,100,0.15)" />
          <stop offset="100%" stopColor="rgba(100,0,20,0.3)" />
        </linearGradient>

        {/* Top-left glass glint */}
        <radialGradient id="glint1" cx="30%" cy="25%" r="30%">
          <stop offset="0%"  stopColor="rgba(255,240,240,0.7)" />
          <stop offset="100%" stopColor="rgba(255,200,200,0)" />
        </radialGradient>

        {/* Bottom right depth */}
        <radialGradient id="depth1" cx="72%" cy="78%" r="28%">
          <stop offset="0%"  stopColor="rgba(60,0,10,0.6)" />
          <stop offset="100%" stopColor="rgba(60,0,10,0)" />
        </radialGradient>

        <filter id="heartGlow">
          <feGaussianBlur stdDeviation={pulseGlow ? "6" : "3"} result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>

        <clipPath id="heartClip">
          <path d="M100 165 C60 145, 15 118, 12 82 C8 52, 25 30, 50 28 C65 27, 80 35, 100 52 C120 35, 135 27, 150 28 C175 30, 192 52, 188 82 C185 118, 140 145, 100 165Z" />
        </clipPath>
      </defs>

      {/* Outer glow when pulsing */}
      <path
        d="M100 165 C60 145, 15 118, 12 82 C8 52, 25 30, 50 28 C65 27, 80 35, 100 52 C120 35, 135 27, 150 28 C175 30, 192 52, 188 82 C185 118, 140 145, 100 165Z"
        fill="none"
        stroke="rgba(255,30,60,0.35)"
        strokeWidth={pulseGlow ? "12" : "6"}
        filter="url(#heartGlow)"
        style={{ transition: 'stroke-width 0.15s ease, opacity 0.15s ease', opacity: pulseGlow ? 1 : 0.5 }}
      />

      {/* Main glass body */}
      <path
        d="M100 165 C60 145, 15 118, 12 82 C8 52, 25 30, 50 28 C65 27, 80 35, 100 52 C120 35, 135 27, 150 28 C175 30, 192 52, 188 82 C185 118, 140 145, 100 165Z"
        fill="url(#glassBody)"
        stroke="rgba(255,80,100,0.5)"
        strokeWidth="1.5"
      />

      {/* Inner glow layer (pulses) */}
      <path
        d="M100 165 C60 145, 15 118, 12 82 C8 52, 25 30, 50 28 C65 27, 80 35, 100 52 C120 35, 135 27, 150 28 C175 30, 192 52, 188 82 C185 118, 140 145, 100 165Z"
        fill="url(#innerGlow)"
        style={{ transition: 'opacity 0.12s ease' }}
      />

      {/* Edge sheen */}
      <path
        d="M100 165 C60 145, 15 118, 12 82 C8 52, 25 30, 50 28 C65 27, 80 35, 100 52 C120 35, 135 27, 150 28 C175 30, 192 52, 188 82 C185 118, 140 145, 100 165Z"
        fill="url(#edgeSheen)"
      />

      {/* Depth shadow bottom-right */}
      <path
        d="M100 165 C60 145, 15 118, 12 82 C8 52, 25 30, 50 28 C65 27, 80 35, 100 52 C120 35, 135 27, 150 28 C175 30, 192 52, 188 82 C185 118, 140 145, 100 165Z"
        fill="url(#depth1)"
      />

      {/* Top-left primary glint — the main glass highlight */}
      <ellipse
        cx="68" cy="55"
        rx="22" ry="14"
        fill="rgba(255,245,245,0.55)"
        transform="rotate(-32,68,55)"
      />

      {/* Secondary smaller glint */}
      <ellipse
        cx="58" cy="48"
        rx="8" ry="5"
        fill="rgba(255,255,255,0.7)"
        transform="rotate(-38,58,48)"
      />

      {/* Right lobe glint */}
      <ellipse
        cx="138" cy="52"
        rx="14" ry="9"
        fill="rgba(255,220,220,0.3)"
        transform="rotate(28,138,52)"
      />

      {/* Bottom reflection — light catching the tip */}
      <ellipse
        cx="100" cy="155"
        rx="10" ry="5"
        fill="rgba(255,160,160,0.2)"
      />

      {/* Inner rim line */}
      <path
        d="M100 155 C68 138, 28 115, 25 85 C22 60, 36 42, 55 40 C68 39, 82 46, 100 60 C118 46, 132 39, 145 40 C164 42, 178 60, 175 85 C172 115, 132 138, 100 155Z"
        fill="none"
        stroke="rgba(255,120,130,0.2)"
        strokeWidth="1"
      />
    </svg>
  );
}

// ─── Main HeartbeatDisplay ─────────────────────────────────────────────────────
export default function HeartbeatDisplay({
  bpm = 72,
  size = 280,
  showBPM = true,
  audioEnabled = false,
  onAudioToggle,
  label = null,
  statusColor = 'green',
}) {
  const [heartScale, setHeartScale] = useState(1.0);
  const [pulseGlow, setPulseGlow] = useState(false);
  const audioCtxRef = useRef(null);
  const beatRef = useRef(null);
  const animRef = useRef(null);

  const safeBpm = Math.max(20, Math.min(300, bpm || 72));
  const intervalMs = (60 / safeBpm) * 1000;

  // ── Beat animation ───────────────────────────────────────────────────────
  const doBeat = useCallback(() => {
    // SYSTOLE — heart squeezes (gets slightly smaller, contracts)
    setHeartScale(0.87);
    setPulseGlow(true);

    // Play sound if enabled
    if (audioEnabled) {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      try {
        createLubDub(audioCtxRef.current, audioCtxRef.current.currentTime, 0.55);
      } catch (e) { /* silent */ }
    }

    // DIASTOLE — heart relaxes and fills (expands back, slightly larger than rest)
    setTimeout(() => {
      setHeartScale(1.06);
      setTimeout(() => {
        setHeartScale(1.0);
        setPulseGlow(false);
      }, 120);
    }, 110);
  }, [audioEnabled]);

  // ── Beat scheduler ────────────────────────────────────────────────────────
  useEffect(() => {
    if (beatRef.current) clearInterval(beatRef.current);
    doBeat(); // immediate first beat
    beatRef.current = setInterval(doBeat, intervalMs);
    return () => clearInterval(beatRef.current);
  }, [doBeat, intervalMs]);

  // Cleanup audio context
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) audioCtxRef.current.close();
    };
  }, []);

  const statusDot = {
    green:   { color: 'rgb(34,197,94)',  glow: 'rgba(34,197,94,0.6)',  label: 'Normal' },
    yellow:  { color: 'rgb(234,179,8)',  glow: 'rgba(234,179,8,0.6)',  label: 'Elevated' },
    red:     { color: 'rgb(220,38,38)',  glow: 'rgba(220,38,38,0.8)',  label: 'Alert' },
    gray:    { color: 'rgb(148,163,184)', glow: 'rgba(148,163,184,0.4)', label: 'No data' },
  }[statusColor] || { color: 'rgb(148,163,184)', glow: 'rgba(148,163,184,0.4)', label: 'Unknown' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
      {label && (
        <p style={{ color: 'rgb(212,175,55)', fontWeight: 700, fontSize: '0.9rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          {label}
        </p>
      )}

      {/* The heart container */}
      <div
        style={{
          position: 'relative',
          width: size,
          height: size * 0.92,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Glass love heart (outer) */}
        <GlassLoveHeart pulseGlow={pulseGlow} />

        {/* Anatomical heart (inner, beating) */}
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
          <AnatomicalHeart scale={heartScale} />
        </div>
      </div>

      {/* BPM readout */}
      {showBPM && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
            <span style={{ fontSize: '2.2rem', fontWeight: 800, fontFamily: 'monospace', color: 'white', lineHeight: 1 }}>
              {safeBpm}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>BPM</span>
          </div>

          {/* Status dot */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 8, height: 8, borderRadius: '50%',
              background: statusDot.color,
              boxShadow: `0 0 8px ${statusDot.glow}`,
              animation: statusColor === 'red' ? 'sos-pulse 1.5s infinite' : 'none',
            }} />
            <span style={{ fontSize: '0.75rem', color: statusDot.color, fontWeight: 600 }}>{statusDot.label}</span>
          </div>
        </div>
      )}

      {/* Audio toggle */}
      {onAudioToggle && (
        <button
          onClick={onAudioToggle}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 14px', borderRadius: 20,
            background: audioEnabled ? 'rgba(212,175,55,0.15)' : 'rgba(255,255,255,0.06)',
            border: `1px solid ${audioEnabled ? 'rgba(212,175,55,0.5)' : 'rgba(255,255,255,0.15)'}`,
            color: audioEnabled ? 'rgb(212,175,55)' : 'rgba(255,255,255,0.5)',
            fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
          }}
        >
          {audioEnabled ? '🔊 Sound On' : '🔇 Sound Off'}
        </button>
      )}
    </div>
  );
}
