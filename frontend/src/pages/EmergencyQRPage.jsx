import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, Phone, Heart, Pill, Activity, Clock, Shield, User, Zap } from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

// ── Paramedic section card ───────────────────────────────────────────────────
function Section({ title, color, icon: Icon, children }) {
  return (
    <div style={{ marginBottom: 16, borderRadius: 12, overflow: 'hidden', border: `3px solid ${color}` }}>
      <div style={{ background: color, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon style={{ width: 22, height: 22, color: 'white' }} />
        <span style={{ color: 'white', fontWeight: 900, fontSize: '1rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{title}</span>
      </div>
      <div style={{ background: 'white', padding: 16 }}>{children}</div>
    </div>
  );
}

function Row({ label, value, big, critical }) {
  if (!value && value !== 0) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid #f0f0f0', gap: 8 }}>
      <span style={{ color: '#666', fontSize: big ? '1rem' : '0.9rem', minWidth: 140 }}>{label}</span>
      <span style={{ color: critical ? '#dc2626' : '#111', fontWeight: critical ? 900 : 700, fontSize: big ? '1.2rem' : '0.95rem', textAlign: 'right' }}>{value}</span>
    </div>
  );
}

export default function EmergencyQRPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API}/api/emergency-qr/${token}`);
        if (res.status === 410) { setExpired(true); setLoading(false); return; }
        if (res.status === 404) { setExpired(true); setLoading(false); return; }
        const d = await res.json();
        setData(d);
      } catch (e) { setExpired(true); }
      setLoading(false);
    };
    load();
  }, [token]);

  // Countdown to expiry
  useEffect(() => {
    if (!data?.expires_at) return;
    const calc = () => {
      const diff = Math.max(0, Math.floor((new Date(data.expires_at) - Date.now()) / 1000));
      const h = Math.floor(diff / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = diff % 60;
      setTimeLeft(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`);
    };
    calc();
    const iv = setInterval(calc, 1000);
    return () => clearInterval(iv);
  }, [data?.expires_at]);

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#7f1d1d' }}>
      <div style={{ textAlign: 'center', color: 'white' }}>
        <Activity style={{ width: 48, height: 48, margin: '0 auto 12px', animation: 'spin 1s linear infinite' }} />
        <p style={{ fontSize: '1.2rem' }}>Loading emergency information...</p>
      </div>
    </div>
  );

  if (expired || !data) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1f2937', padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 360 }}>
        <Shield style={{ width: 64, height: 64, color: '#9ca3af', margin: '0 auto 16px' }} />
        <h1 style={{ color: 'white', fontSize: '1.4rem', fontWeight: 900, marginBottom: 8 }}>Access Expired</h1>
        <p style={{ color: '#9ca3af', lineHeight: 1.5 }}>This emergency QR code has expired and been deleted for patient privacy.<br /><br />All emergency QR codes automatically expire after 2 hours.</p>
      </div>
    </div>
  );

  const { patient, current_vitals: cv, personal_baseline: pb, cardiac_history: ch,
          medical_conditions, allergies, implanted_devices, medications,
          emergency_contacts, treating_doctors, paramedic_notes, defibrillator_info,
          timestamp_id, created_at } = data;

  const primaryContact = (emergency_contacts || []).find(c => c.is_primary) || (emergency_contacts || [])[0];
  const criticalMeds = (medications || []).filter(m => m.is_critical);
  const otherMeds = (medications || []).filter(m => !m.is_critical);

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 0 40px', fontFamily: 'system-ui, sans-serif' }}>

      {/* TOP BANNER — PARAMEDIC HEADER */}
      <div style={{ background: '#dc2626', padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <AlertTriangle style={{ width: 28, height: 28, color: 'white', flexShrink: 0 }} />
          <div>
            <p style={{ color: 'white', fontWeight: 900, fontSize: '1.1rem', margin: 0 }}>SORO GUARDIAN — EMERGENCY RECORD</p>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.78rem', margin: 0 }}>
              Record ID: {timestamp_id} · Generated: {created_at ? new Date(created_at).toLocaleString() : ''}
            </p>
          </div>
        </div>
        {timeLeft && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(0,0,0,0.25)', padding: '4px 10px', borderRadius: 6 }}>
              <Clock style={{ width: 14, height: 14, color: 'rgba(255,255,255,0.8)' }} />
              <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.8rem', fontFamily: 'monospace', fontWeight: 700 }}>
                Expires in {timeLeft} — then deleted for privacy
              </span>
            </div>
            {/* Backup PDF — same token, same expiry, generated server-side, no file left on device */}
            <a
              href={`${process.env.REACT_APP_BACKEND_URL}/api/emergency-pdf/${token}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.3)',
                color: 'white', padding: '4px 10px', borderRadius: 6,
                fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none',
              }}
            >
              📄 Backup PDF
            </a>
          </div>
        )}
      </div>

      <div style={{ padding: '16px 16px 0' }}>

        {/* PATIENT PHOTO — full width, first thing paramedics see */}
        {patient?.photo_url && (
          <div style={{ marginBottom: 16, borderRadius: 12, overflow: 'hidden', border: '4px solid #dc2626' }}>
            <img
              src={patient.photo_url}
              alt={patient.full_name || 'Patient'}
              style={{ width: '100%', maxHeight: 260, objectFit: 'cover', display: 'block' }}
            />
            {patient?.full_name && (
              <div style={{ background: '#dc2626', padding: '10px 16px' }}>
                <p style={{ color: 'white', fontWeight: 900, fontSize: '1.5rem', margin: 0 }}>{patient.full_name}</p>
              </div>
            )}
          </div>
        )}

        {/* PATIENT IDENTITY */}
        <div style={{ border: '4px solid #dc2626', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
          <div style={{ background: 'linear-gradient(135deg, #dc2626, #991b1b)', padding: '16px 20px', display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            {!patient?.photo_url && (
              <div style={{ width: 90, height: 90, borderRadius: 8, background: 'rgba(0,0,0,0.3)', border: '3px solid white', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '2rem' }}>👤</span>
              </div>
            )}
            <div style={{ flex: 1 }}>
              <h1 style={{ color: 'white', fontSize: patient?.photo_url ? '1.4rem' : '2rem', fontWeight: 900, margin: '0 0 6px', lineHeight: 1 }}>
                {patient?.full_name || 'Profile not yet populated'}
              </h1>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
                {patient?.date_of_birth && <div style={{ background: 'rgba(0,0,0,0.25)', padding: '6px 10px', borderRadius: 6 }}><p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', margin: 0 }}>DATE OF BIRTH</p><p style={{ color: 'white', fontWeight: 700, fontSize: '1rem', margin: 0 }}>{patient.date_of_birth}</p></div>}
                {patient?.blood_type && <div style={{ background: 'rgba(0,0,0,0.25)', padding: '6px 10px', borderRadius: 6 }}><p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', margin: 0 }}>BLOOD TYPE</p><p style={{ color: 'white', fontWeight: 900, fontSize: '1.2rem', margin: 0 }}>{patient.blood_type}</p></div>}
                {patient?.medicare && <div style={{ background: 'rgba(0,0,0,0.25)', padding: '6px 10px', borderRadius: 6 }}><p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', margin: 0 }}>MEDICARE</p><p style={{ color: 'white', fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>{patient.medicare}</p></div>}
                {patient?.phone && <div style={{ background: 'rgba(0,0,0,0.25)', padding: '6px 10px', borderRadius: 6 }}><p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', margin: 0 }}>PHONE</p><a href={`tel:${patient.phone}`} style={{ color: 'white', fontWeight: 700, fontSize: '0.9rem', display: 'block' }}>{patient.phone}</a></div>}
              </div>
            </div>
          </div>
          {patient?.address && (
            <div style={{ background: 'white', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, borderTop: '2px solid #dc2626' }}>
              <span style={{ color: '#666', fontSize: '0.85rem' }}>Address:</span>
              <span style={{ color: '#111', fontWeight: 700, fontSize: '1rem' }}>{patient.address}</span>
            </div>
          )}
        </div>

        {/* CURRENT VITALS vs PERSONAL BASELINE — the critical context */}
        {(cv || pb) && (
          <Section title="Current Vitals vs His Personal Baseline" color="#7c3aed" icon={Activity}>
            <p style={{ color: '#7c3aed', fontWeight: 700, fontSize: '0.85rem', marginBottom: 12, padding: '8px 12px', background: '#f5f3ff', borderRadius: 6, lineHeight: 1.4 }}>
              These numbers must be read against HIS baseline — not population averages. His cardiac history means his normal is different.
            </p>
            {cv && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ color: '#374151', fontWeight: 900, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>RIGHT NOW</p>
                <Row label="Heart Rate" value={cv.heart_rate ? `${cv.heart_rate} BPM` : null} big critical={cv.heart_rate > 130} />
                <Row label="Blood Pressure" value={cv.blood_pressure_systolic ? `${cv.blood_pressure_systolic}/${cv.blood_pressure_diastolic} mmHg` : null} big critical={cv.blood_pressure_systolic < 90} />
                <Row label="Oxygen (SpO₂)" value={cv.oxygen_saturation ? `${cv.oxygen_saturation}%` : null} big critical={cv.oxygen_saturation < 92} />
                <Row label="Recorded at" value={cv.recorded_at ? new Date(cv.recorded_at).toLocaleTimeString() : null} />
              </div>
            )}
            {pb && Object.keys(pb).length > 0 && (
              <div style={{ background: '#f0fdf4', borderRadius: 8, padding: 12, border: '2px solid #86efac' }}>
                <p style={{ color: '#166534', fontWeight: 900, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>HIS USUAL BASELINE</p>
                {pb.usual_hr && <Row label="Usual Heart Rate" value={pb.usual_hr} />}
                {pb.usual_bp_systolic && <Row label="Usual Systolic BP" value={pb.usual_bp_systolic} />}
                {pb.usual_spo2 && <Row label="Usual SpO₂" value={pb.usual_spo2} />}
              </div>
            )}
          </Section>
        )}

        {/* ALLERGIES — always first */}
        {allergies?.length > 0 && (
          <div style={{ background: '#fef2f2', border: '4px solid #dc2626', borderRadius: 12, padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <AlertTriangle style={{ width: 24, height: 24, color: '#dc2626' }} />
              <span style={{ color: '#dc2626', fontWeight: 900, fontSize: '1.1rem', textTransform: 'uppercase' }}>ALLERGIES</span>
            </div>
            {allergies.map((a, i) => <p key={i} style={{ color: '#7f1d1d', fontWeight: 700, fontSize: '1.1rem', margin: '4px 0' }}>⚠️ {a}</p>)}
          </div>
        )}

        {/* IMPLANTS & DEVICES */}
        {(defibrillator_info || implanted_devices?.length > 0) && (
          <Section title="Implants & Devices — Read Before Defibrillating" color="#7e22ce" icon={Zap}>
            {defibrillator_info?.has_device && (
              <div style={{ background: '#faf5ff', border: '2px solid #a855f7', borderRadius: 8, padding: 12, marginBottom: 8 }}>
                <p style={{ color: '#7e22ce', fontWeight: 900, fontSize: '1rem', marginBottom: 4 }}>⚡ {defibrillator_info.device_type || 'ICD/Pacemaker-Defibrillator'}</p>
                {defibrillator_info.manufacturer && <Row label="Manufacturer" value={defibrillator_info.manufacturer} />}
                {defibrillator_info.model && <Row label="Model" value={defibrillator_info.model} />}
                {defibrillator_info.implant_date && <Row label="Implanted" value={new Date(defibrillator_info.implant_date).toLocaleDateString()} />}
                {defibrillator_info.last_checked && <Row label="Last Checked" value={new Date(defibrillator_info.last_checked).toLocaleDateString()} />}
              </div>
            )}
            {implanted_devices?.filter(d => !d.includes?.('pacemaker') && !d.includes?.('defibrillator')).map((d, i) => (
              <p key={i} style={{ color: '#374151', margin: '4px 0', fontWeight: 600 }}>• {d}</p>
            ))}
          </Section>
        )}

        {/* CARDIAC HISTORY */}
        {ch && (
          <Section title="Cardiac History" color="#dc2626" icon={Heart}>
            {ch.heart_attacks > 0 && <Row label="Heart Attacks" value={`${ch.heart_attacks}`} big critical />}
            {ch.stents > 0 && <Row label="Stents Fitted" value={`${ch.stents}`} big />}
            {ch.vt_episodes && <Row label="VT Episodes" value={ch.vt_episodes} />}
            {ch.last_episode_date && <Row label="Last Episode" value={new Date(ch.last_episode_date).toLocaleDateString()} />}
            {ch.defibrillator_fires_today && <Row label="Defibrillator fired today" value="YES" critical />}
            {ch.defibrillator_fires_count && <Row label="Times fired this event" value={`${ch.defibrillator_fires_count}`} critical />}
          </Section>
        )}

        {/* CRITICAL MEDICATIONS */}
        {criticalMeds.length > 0 && (
          <Section title="Critical Medications" color="#ea580c" icon={Pill}>
            {criticalMeds.map((m, i) => (
              <div key={i} style={{ padding: '10px 0', borderBottom: i < criticalMeds.length - 1 ? '1px solid #f97316' : 'none' }}>
                <p style={{ color: '#9a3412', fontWeight: 900, fontSize: '1.1rem', margin: 0 }}>{m.name}</p>
                {m.dosage && <p style={{ color: '#7c2d12', fontSize: '0.95rem', margin: '2px 0 0', fontWeight: 600 }}>{m.dosage}</p>}
                {m.last_taken && <p style={{ color: '#78716c', fontSize: '0.8rem', margin: '2px 0 0' }}>Last taken: {m.last_taken}</p>}
              </div>
            ))}
          </Section>
        )}

        {/* OTHER MEDICATIONS */}
        {otherMeds.length > 0 && (
          <Section title="All Other Medications" color="#2563eb" icon={Pill}>
            {otherMeds.map((m, i) => (
              <div key={i} style={{ padding: '6px 0', borderBottom: i < otherMeds.length - 1 ? '1px solid #dbeafe' : 'none' }}>
                <p style={{ color: '#1e3a8a', fontWeight: 700, fontSize: '0.95rem', margin: 0 }}>{m.name}</p>
                {m.dosage && <p style={{ color: '#374151', fontSize: '0.85rem', margin: '1px 0 0' }}>{m.dosage} — {m.frequency}</p>}
              </div>
            ))}
          </Section>
        )}

        {/* MEDICAL CONDITIONS */}
        {medical_conditions?.length > 0 && (
          <Section title="Medical Conditions" color="#0369a1" icon={Activity}>
            {medical_conditions.map((c, i) => <p key={i} style={{ color: '#0c4a6e', fontWeight: 600, margin: '4px 0' }}>• {c}</p>)}
          </Section>
        )}

        {/* PARAMEDIC NOTES */}
        {paramedic_notes && (
          <div style={{ background: '#fefce8', border: '3px solid #eab308', borderRadius: 12, padding: 16, marginBottom: 16 }}>
            <p style={{ color: '#713f12', fontWeight: 900, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Notes from Patient</p>
            <p style={{ color: '#1c1917', lineHeight: 1.6, fontSize: '1rem' }}>{paramedic_notes}</p>
          </div>
        )}

        {/* EMERGENCY CONTACTS */}
        {emergency_contacts?.length > 0 && (
          <Section title="Emergency Contacts" color="#059669" icon={Phone}>
            {emergency_contacts.map((c, i) => (
              <div key={i} style={{ padding: '8px 0', borderBottom: i < emergency_contacts.length - 1 ? '1px solid #d1fae5' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ color: '#065f46', fontWeight: 700, fontSize: '1rem', margin: 0 }}>{c.name} {c.is_primary ? '★' : ''}</p>
                  <p style={{ color: '#6b7280', fontSize: '0.85rem', margin: 0 }}>{c.relationship}</p>
                </div>
                <a href={`tel:${c.phone}`} style={{ color: '#2563eb', fontWeight: 700, fontSize: '1rem', textDecoration: 'none' }}>{c.phone}</a>
              </div>
            ))}
          </Section>
        )}

        {/* TREATING DOCTORS */}
        {treating_doctors?.filter(d => d.name).length > 0 && (
          <Section title="Treating Doctors" color="#6b7280" icon={User}>
            {treating_doctors.filter(d => d.name).map((d, i) => (
              <div key={i} style={{ padding: '6px 0', borderBottom: i < treating_doctors.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
                <p style={{ color: '#111', fontWeight: 700, margin: 0 }}>{d.name}</p>
                {d.specialty && <p style={{ color: '#6b7280', fontSize: '0.85rem', margin: '1px 0 0' }}>{d.specialty}</p>}
                {d.phone && <a href={`tel:${d.phone}`} style={{ color: '#2563eb', fontSize: '0.85rem' }}>{d.phone}</a>}
              </div>
            ))}
          </Section>
        )}

        {/* FOOTER */}
        <div style={{ background: '#1f2937', borderRadius: 12, padding: 16, textAlign: 'center' }}>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.78rem', lineHeight: 1.5, margin: 0 }}>
            Record ID: {timestamp_id}<br />
            Generated: {created_at ? new Date(created_at).toLocaleString() : ''}<br />
            <span style={{ color: 'rgba(255,255,255,0.4)' }}>This record is protected under emergency medical access. It will automatically delete at expiry for patient privacy.</span>
          </p>
        </div>

      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
