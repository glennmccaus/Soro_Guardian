import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import HeartbeatDisplay from '@/components/heartbeat/HeartbeatDisplay';
import { Phone, Clock, Activity, RefreshCw, Info } from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

function VitalRow({ label, value, unit, baseline_min, baseline_max, highlight }) {
  if (!value) return null;
  const num = parseFloat(value);
  let status = 'normal';
  if (baseline_min && baseline_max) {
    if (num < baseline_min || num > baseline_max) status = num < baseline_min - 20 || num > baseline_max + 40 ? 'critical' : 'elevated';
  }
  const colors = { normal: 'rgb(134,239,172)', elevated: 'rgb(253,224,71)', critical: 'rgb(252,165,165)' };
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.9rem' }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{ color: colors[status], fontWeight: 700, fontSize: '1.1rem', fontFamily: 'monospace' }}>{value}</span>
        {unit && <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.75rem' }}>{unit}</span>}
        {baseline_min && baseline_max && (
          <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.7rem', marginLeft: 4 }}>
            (normal {baseline_min}–{baseline_max})
          </span>
        )}
      </div>
    </div>
  );
}

export default function CarerView() {
  const { token } = useParams();
  const [data, setData] = useState(null);  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  const load = useCallback(async () => {
    if (!token) { setError('No access token in URL'); setLoading(false); return; }
    try {
      const res = await fetch(`${API}/api/family/view/${token}`);
      if (res.status === 404) throw new Error('This link has been revoked or does not exist.');
      if (res.status === 410) throw new Error('This link has expired.');
      if (!res.ok) throw new Error('Could not load data.');
      const d = await res.json();
      setData(d);
      setLastRefresh(new Date());
      setError(null);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    load();
    const iv = setInterval(load, 30000); // refresh every 30s
    return () => clearInterval(iv);
  }, [load]);

  const bpm = data?.heart_rate ? parseInt(data.heart_rate) : null;
  const status = data?.status || { level: 'unknown', message: 'Waiting for data', color: 'gray' };
  const statusColor = status.color === 'green' ? 'green' : status.color === 'yellow' ? 'yellow' : status.color === 'red' ? 'red' : 'gray';

  const statusConfig = {
    green:   { bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.3)',  text: 'rgb(134,239,172)', headline: 'Everything looks fine' },
    yellow:  { bg: 'rgba(234,179,8,0.1)',   border: 'rgba(234,179,8,0.35)', text: 'rgb(253,224,71)',  headline: 'Something to keep an eye on' },
    red:     { bg: 'rgba(220,38,38,0.12)',  border: 'rgba(220,38,38,0.45)', text: 'rgb(252,165,165)', headline: 'Something is happening' },
    blue:    { bg: 'rgba(37,99,235,0.1)',   border: 'rgba(37,99,235,0.35)', text: 'rgb(147,197,253)', headline: 'At the hospital' },
    hospital:{ bg: 'rgba(37,99,235,0.1)',   border: 'rgba(37,99,235,0.35)', text: 'rgb(147,197,253)', headline: 'At the hospital' },
    gray:    { bg: 'rgba(100,116,139,0.1)', border: 'rgba(100,116,139,0.3)',text: 'rgb(148,163,184)', headline: 'Waiting for data' },
  }[statusColor] || {};

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgb(10,14,39)' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', border: '4px solid rgba(212,175,55,0.3)', borderTopColor: 'rgb(212,175,55)', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem' }}>Connecting...</p>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgb(10,14,39)', padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 360 }}>
        <div style={{ fontSize: '3rem', marginBottom: 16 }}>💔</div>
        <p style={{ color: 'rgb(252,165,165)', fontWeight: 700, marginBottom: 8 }}>Link unavailable</p>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem' }}>{error}</p>
      </div>
    </div>
  );

  const vitals = data?.vitals || {};
  const baseline = data?.baseline || {};

  return (
    <div style={{ minHeight: '100vh', background: 'rgb(10,14,39)', padding: '24px 20px 40px', maxWidth: 420, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <h1 style={{ color: 'rgb(212,175,55)', fontWeight: 800, fontSize: '1.4rem', marginBottom: 4 }}>
          SORO Guardian
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem' }}>
          {data?.label || 'Family View'}
        </p>
      </div>

      {/* STATUS BANNER */}
      <div style={{ borderRadius: 16, padding: '14px 18px', marginBottom: 28, background: statusConfig.bg, border: `1.5px solid ${statusConfig.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 12, height: 12, borderRadius: '50%', flexShrink: 0,
            background: statusConfig.text,
            boxShadow: `0 0 10px ${statusConfig.text}`,
            animation: statusColor === 'red' ? 'sos-pulse 1.5s infinite' : 'none',
          }} />
          <div>
            <p style={{ color: statusConfig.text, fontWeight: 700, fontSize: '1rem', margin: 0 }}>{statusConfig.headline}</p>
            <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.78rem', margin: 0 }}>{status.message}</p>
          </div>
        </div>
      </div>

      {/* EMERGENCY OVERRIDE — vitals off, message shown */}
      {data?.emergency_active && !data?.hospital_arrived && (
        <div style={{ borderRadius: 16, overflow: 'hidden', marginBottom: 24 }}>
          {/* Emergency state */}
          <div style={{ padding: 20, background: 'rgba(220,38,38,0.1)', border: '2px solid rgba(220,38,38,0.4)', borderRadius: 16, textAlign: 'center', marginBottom: 12 }}>
            <div style={{ fontSize: '3rem', marginBottom: 12 }}>🚑</div>
            <p style={{ color: 'rgb(252,165,165)', fontWeight: 700, fontSize: '1.1rem', marginBottom: 8 }}>SORO has been in touch</p>
            <p style={{ color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, margin: 0 }}>{data.emergency_message}</p>
          </div>

          {/* GPS location — moving dot */}
          {data?.location?.lat && data?.location?.lng && (
            <div style={{ borderRadius: 14, padding: 16, background: 'rgba(37,99,235,0.1)', border: '1.5px solid rgba(37,99,235,0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'rgb(96,165,250)', boxShadow: '0 0 8px rgba(96,165,250,0.8)', animation: 'sos-pulse 2s infinite' }} />
                <span style={{ color: 'rgb(147,197,253)', fontWeight: 700, fontSize: '0.85rem' }}>
                  {data.location.nearest_hospital
                    ? `Heading toward ${data.location.nearest_hospital}${data.location.distance_m ? ` — ${(data.location.distance_m / 1000).toFixed(1)}km away` : ''}`
                    : 'Location being tracked'}
                </span>
              </div>
              <a
                href={`https://www.google.com/maps?q=${data.location.lat},${data.location.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'block', width: '100%', padding: '10px 0', borderRadius: 10, background: 'rgba(37,99,235,0.2)', border: '1px solid rgba(37,99,235,0.4)', color: 'rgb(147,197,253)', fontWeight: 700, fontSize: '0.9rem', textAlign: 'center', textDecoration: 'none' }}
              >
                📍 See Current Location on Map
              </a>
              {data.last_updated && (
                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.72rem', marginTop: 6, textAlign: 'center' }}>
                  Last updated {new Date(data.last_updated).toLocaleTimeString()}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* HOSPITAL ARRIVAL — the message that lets family breathe */}
      {data?.hospital_arrived && (
        <div style={{ borderRadius: 16, padding: 24, marginBottom: 24, background: 'rgba(37,99,235,0.1)', border: '2px solid rgba(37,99,235,0.4)', textAlign: 'center' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 12 }}>🏥</div>
          <p style={{ color: 'rgb(147,197,253)', fontWeight: 900, fontSize: '1.3rem', marginBottom: 12, lineHeight: 1.3 }}>
            {data.hospital_name ? `At ${data.hospital_name}` : 'At Hospital'}
          </p>
          <p style={{ color: 'rgba(255,255,255,0.85)', lineHeight: 1.8, fontSize: '1.05rem', margin: '0 0 16px', whiteSpace: 'pre-line' }}>
            {data.emergency_message}
          </p>
          {data.arrival_time && (
            <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.78rem' }}>
              Arrived {new Date(data.arrival_time).toLocaleTimeString()}
            </p>
          )}
          {data?.location?.lat && data?.location?.lng && (
            <a
              href={`https://www.google.com/maps?q=${data.location.lat},${data.location.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-block', marginTop: 12, padding: '8px 18px', borderRadius: 10, background: 'rgba(37,99,235,0.2)', border: '1px solid rgba(37,99,235,0.4)', color: 'rgb(147,197,253)', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600 }}
            >
              📍 View on Map
            </a>
          )}
        </div>
      )}

      {/* THE HEARTBEAT */}
      {data?.share_heartbeat && (
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 28 }}>
          <HeartbeatDisplay
            bpm={bpm || 72}
            size={240}
            showBPM={true}
            audioEnabled={audioEnabled}
            onAudioToggle={() => setAudioEnabled(a => !a)}
            statusColor={statusColor}
          />
        </div>
      )}

      {/* VITALS */}
      {data?.vitals && Object.keys(vitals).length > 0 && (
        <div style={{ borderRadius: 14, overflow: 'hidden', marginBottom: 20, background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(212,175,55,0.15)' }}>
          <div style={{ padding: '10px 16px', background: 'rgba(212,175,55,0.06)', borderBottom: '1px solid rgba(212,175,55,0.1)' }}>
            <p style={{ color: 'rgb(212,175,55)', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
              Latest Readings
            </p>
          </div>
          <div style={{ padding: '0 16px' }}>
            <VitalRow label="Heart Rate" value={vitals.heart_rate} unit="BPM"
              baseline_min={baseline.normal_hr_min} baseline_max={baseline.normal_hr_max} />
            <VitalRow label="Blood Pressure" value={vitals.blood_pressure_systolic ? `${vitals.blood_pressure_systolic}/${vitals.blood_pressure_diastolic}` : null} unit="mmHg"
              baseline_min={baseline.normal_bp_systolic ? baseline.normal_bp_systolic - 20 : null} baseline_max={baseline.normal_bp_systolic ? baseline.normal_bp_systolic + 20 : null} />
            <VitalRow label="Oxygen (SpO₂)" value={vitals.oxygen_saturation || vitals.spo2} unit="%"
              baseline_min={baseline.normal_spo2 ? 95 : null} baseline_max={100} />
            <VitalRow label="Temperature" value={vitals.temperature} unit="°C" />
          </div>
          {vitals.recorded_at && (
            <div style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock style={{ width: 12, height: 12, color: 'rgba(255,255,255,0.3)' }} />
              <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.72rem' }}>
                Recorded {new Date(vitals.recorded_at).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* MEDICATIONS */}
      {data?.medications?.length > 0 && (
        <div style={{ borderRadius: 14, overflow: 'hidden', marginBottom: 20, background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(139,92,246,0.2)' }}>
          <div style={{ padding: '10px 16px', background: 'rgba(139,92,246,0.08)', borderBottom: '1px solid rgba(139,92,246,0.15)' }}>
            <p style={{ color: 'rgb(196,181,253)', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>Current Medications</p>
          </div>
          <div style={{ padding: '8px 0' }}>
            {data.medications.map((m, i) => (
              <div key={i} style={{ padding: '8px 16px', borderBottom: i < data.medications.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                <p style={{ color: 'white', fontWeight: 600, fontSize: '0.9rem', margin: 0 }}>{m.name}</p>
                {m.dosage && <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.78rem', margin: 0 }}>{m.dosage} — {m.frequency}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EMERGENCY CONTACTS */}
      {data?.contacts?.length > 0 && (
        <div style={{ borderRadius: 14, overflow: 'hidden', marginBottom: 20, background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(220,38,38,0.2)' }}>
          <div style={{ padding: '10px 16px', background: 'rgba(220,38,38,0.06)', borderBottom: '1px solid rgba(220,38,38,0.12)' }}>
            <p style={{ color: 'rgb(252,165,165)', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>Emergency Contacts</p>
          </div>
          <div style={{ padding: '4px 0' }}>
            {data.contacts.map((c, i) => (
              <div key={i} style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <p style={{ color: 'white', fontWeight: 600, margin: 0 }}>{c.name}</p>
                  <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem', margin: 0 }}>{c.relationship}</p>
                </div>
                {c.phone && (
                  <a href={`tel:${c.phone}`} style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgb(134,239,172)', textDecoration: 'none', fontWeight: 600, fontSize: '0.85rem' }}>
                    <Phone style={{ width: 14, height: 14 }} />{c.phone}
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Last updated */}
      <div style={{ textAlign: 'center', marginTop: 16 }}>
        <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.72rem' }}>
          {lastRefresh ? `Updated ${lastRefresh.toLocaleTimeString()}` : 'Loading...'}
          {' · '}Auto-refreshes every 30s
        </p>
        <button onClick={load} style={{ marginTop: 8, background: 'none', border: 'none', color: 'rgba(255,255,255,0.25)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, margin: '8px auto 0', fontSize: '0.75rem' }}>
          <RefreshCw style={{ width: 12, height: 12 }} /> Refresh now
        </button>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes sos-pulse {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 currentColor; }
          50% { transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
}
