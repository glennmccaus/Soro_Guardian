import React, { useState, useEffect, useRef, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';

const API = process.env.REACT_APP_BACKEND_URL;

// ─── Attention Heartbeat ───────────────────────────────────────────────────
// Not the gentle lub-dub for family reassurance.
// This is a loud, thumping beacon designed to make nearby people look at the phone.
// ──────────────────────────────────────────────────────────────────────────────
function createAttentionThump(audioCtx, time, intensity = 1.0) {
  // Deep, powerful thump — felt as much as heard
  const gainNode = audioCtx.createGain();
  gainNode.gain.setValueAtTime(0, time);
  gainNode.gain.linearRampToValueAtTime(intensity, time + 0.004);
  gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
  gainNode.connect(audioCtx.destination);

  // Sub-bass body (the physical thump)
  const bass = audioCtx.createOscillator();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(60, time);
  bass.frequency.exponentialRampToValueAtTime(30, time + 0.18);
  bass.connect(gainNode);
  bass.start(time);
  bass.stop(time + 0.2);

  // Mid punch (makes it cut through ambient noise)
  const midGain = audioCtx.createGain();
  midGain.gain.setValueAtTime(0, time);
  midGain.gain.linearRampToValueAtTime(intensity * 0.4, time + 0.003);
  midGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
  midGain.connect(audioCtx.destination);

  const mid = audioCtx.createOscillator();
  mid.type = 'sawtooth';
  mid.frequency.setValueAtTime(120, time);
  mid.frequency.exponentialRampToValueAtTime(60, time + 0.09);
  mid.connect(midGain);
  mid.start(time);
  mid.stop(time + 0.1);

  // Second beat (the DUB — slightly quieter, slightly after)
  const dub = time + 0.22;
  const dubGain = audioCtx.createGain();
  dubGain.gain.setValueAtTime(0, dub);
  dubGain.gain.linearRampToValueAtTime(intensity * 0.65, dub + 0.004);
  dubGain.gain.exponentialRampToValueAtTime(0.001, dub + 0.12);
  dubGain.connect(audioCtx.destination);

  const dubOsc = audioCtx.createOscillator();
  dubOsc.type = 'sine';
  dubOsc.frequency.setValueAtTime(80, dub);
  dubOsc.frequency.exponentialRampToValueAtTime(40, dub + 0.12);
  dubOsc.connect(dubGain);
  dubOsc.start(dub);
  dubOsc.stop(dub + 0.14);
}

// ─── Screen Wake Lock — keeps screen on ──────────────────────────────────────
function useWakeLock() {
  const wakeLockRef = useRef(null);

  useEffect(() => {
    const acquire = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        }
      } catch (e) { /* not supported or permission denied — continue anyway */ }
    };
    acquire();
    // Re-acquire on visibility change (wake lock releases when tab goes to background)
    const onVisible = () => { if (document.visibilityState === 'visible') acquire(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      wakeLockRef.current?.release().catch(() => {});
    };
  }, []);
}

// ─── Main Emergency QR Beacon ─────────────────────────────────────────────────
export default function EmergencyBeacon({ qrToken, qrUrl, bpm = 80, photoUrl = null, onDismiss }) {
  const [pulse, setPulse]         = useState(false);   // visual pulse on beat
  const [ringPulse, setRingPulse] = useState(false);   // outer ring pulse
  const audioCtxRef = useRef(null);
  const beatRef     = useRef(null);
  const safeBpm     = Math.max(40, Math.min(250, bpm || 80));
  const intervalMs  = (60 / safeBpm) * 1000;

  useWakeLock();

  // Keep screen at max brightness hint
  useEffect(() => {
    document.documentElement.style.setProperty('--emergency-screen', '1');
    return () => document.documentElement.style.removeProperty('--emergency-screen');
  }, []);

  const beat = useCallback(() => {
    // Visual pulse
    setPulse(true);
    setRingPulse(true);
    setTimeout(() => setPulse(false), 120);
    setTimeout(() => setRingPulse(false), 350);

    // Audio thump
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume();
      createAttentionThump(audioCtxRef.current, audioCtxRef.current.currentTime, 0.85);
    } catch (e) { /* silent — audio must never break the beacon */ }
  }, []);

  useEffect(() => {
    beat(); // immediate first beat
    beatRef.current = setInterval(beat, intervalMs);
    return () => clearInterval(beatRef.current);
  }, [beat, intervalMs]);

  // Full URL for QR code
  const emergencyUrl = qrUrl
    ? (qrUrl.startsWith('http') ? qrUrl : `${window.location.origin}${qrUrl}`)
    : `${window.location.origin}/emergency/${qrToken}`;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#0a0000',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      {/* Top alert strip */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        background: '#dc2626',
        padding: '10px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 10, height: 10, borderRadius: '50%',
            background: pulse ? 'white' : 'rgba(255,255,255,0.4)',
            boxShadow: pulse ? '0 0 12px white' : 'none',
            transition: 'all 0.06s',
          }} />
          <span style={{ color: 'white', fontWeight: 900, fontSize: '0.85rem', letterSpacing: '0.08em' }}>
            MEDICAL EMERGENCY
          </span>
        </div>
        <span style={{ color: 'rgba(255,255,255,0.7)', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.8rem' }}>
          {safeBpm} BPM
        </span>
      </div>

      {/* QR code — the whole point */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0, paddingTop: 52 }}>

        {/* Patient photo — shown large so paramedics immediately know they have the right person */}
        {photoUrl && (
          <div style={{
            marginBottom: 16,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
          }}>
            <div style={{
              width: 90,
              height: 90,
              borderRadius: '50%',
              overflow: 'hidden',
              border: `3px solid ${pulse ? 'rgba(220,38,38,0.9)' : 'rgba(220,38,38,0.5)'}`,
              boxShadow: pulse ? '0 0 20px rgba(220,38,38,0.7)' : '0 0 8px rgba(220,38,38,0.3)',
              transition: 'box-shadow 0.1s, border-color 0.1s',
              flexShrink: 0,
            }}>
              <img
                src={photoUrl}
                alt="Patient"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
          </div>
        )}

        {/* Instruction — clear and large */}
        <p style={{
          color: 'white',
          fontWeight: 900,
          fontSize: 'clamp(0.9rem, 3.5vw, 1.2rem)',
          letterSpacing: '0.06em',
          textAlign: 'center',
          margin: `0 0 ${photoUrl ? '14px' : '18px'}`,
          textTransform: 'uppercase',
          lineHeight: 1.3,
        }}>
          Scan for full medical information
        </p>

        {/* Pulsing outer ring */}
        <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* Outer ring pulses on beat */}
          <div style={{
            position: 'absolute',
            inset: -16,
            borderRadius: 16,
            border: `4px solid rgba(220,38,38,${ringPulse ? '0.9' : '0.25'})`,
            boxShadow: ringPulse ? '0 0 40px rgba(220,38,38,0.7), 0 0 80px rgba(220,38,38,0.3)' : 'none',
            transition: 'all 0.12s ease-out',
          }} />
          {/* Second ring — offset phase */}
          <div style={{
            position: 'absolute',
            inset: -28,
            borderRadius: 22,
            border: `2px solid rgba(220,38,38,${ringPulse ? '0.4' : '0.1'})`,
            transition: 'all 0.2s ease-out',
          }} />

          {/* QR CODE — patient photo embedded in centre */}
          <div style={{
            background: 'white',
            padding: 14,
            borderRadius: 12,
            transform: pulse ? 'scale(1.025)' : 'scale(1)',
            transition: 'transform 0.08s ease-out',
            boxShadow: '0 0 0 2px rgba(220,38,38,0.3)',
          }}>
            <QRCodeSVG
              value={emergencyUrl}
              size={Math.min(window.innerWidth - 100, window.innerHeight - (photoUrl ? 340 : 280), 240)}
              level="H"
              includeMargin={false}
              imageSettings={photoUrl ? {
                src: photoUrl,
                // Photo occupies ~28% of QR — within Level H's 30% correction capacity
                height: Math.round(Math.min(window.innerWidth - 100, 240) * 0.28),
                width:  Math.round(Math.min(window.innerWidth - 100, 240) * 0.28),
                excavate: true,   // clears the QR modules under the photo cleanly
              } : undefined}
            />
          </div>
        </div>

        {/* Secondary instruction */}
        <p style={{
          color: 'rgba(255,255,255,0.5)',
          fontSize: '0.78rem',
          textAlign: 'center',
          margin: '16px 0 0',
          lineHeight: 1.6,
          maxWidth: 280,
        }}>
          Medications · Implants · Cardiac history<br />
          Allergies · Emergency contacts · Baseline vitals
        </p>

        {/* Backup URL — if screen can't be scanned */}
        {qrToken && (
          <div style={{
            marginTop: 14,
            padding: '10px 16px',
            background: 'rgba(255,255,255,0.06)',
            borderRadius: 10,
            border: '1px solid rgba(255,255,255,0.12)',
            maxWidth: 300,
            textAlign: 'center',
          }}>
            <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.68rem', margin: '0 0 4px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              If QR cannot be scanned — open on another device:
            </p>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.72rem', fontFamily: 'monospace', margin: '0 0 6px', wordBreak: 'break-all' }}>
              {window.location.origin}/emergency/{qrToken}
            </p>
            <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.65rem', margin: 0 }}>
              PDF backup: {window.location.origin.replace('3000', '8001')}/api/emergency-pdf/{qrToken}
            </p>
          </div>
        )}
      </div>

      {/* Dismiss — small, out of the way, requires deliberate action */}
      {onDismiss && (
        <button
          onClick={onDismiss}
          style={{
            position: 'absolute',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: 'rgba(255,255,255,0.35)',
            padding: '8px 20px',
            borderRadius: 20,
            fontSize: '0.72rem',
            cursor: 'pointer',
          }}
        >
          Dismiss emergency screen
        </button>
      )}
    </div>
  );
}
