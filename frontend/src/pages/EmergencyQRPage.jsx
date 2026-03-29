import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, Phone, Heart, Pill, Activity, Clock, Shield, User, Zap, FileText, Ambulance } from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

// ── Shared helpers ─────────────────────────────────────────────────────────────
function Row({ label, value, big, critical }) {
  if (!value && value !== 0) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '9px 0', borderBottom: '1px solid #f0f0f0', gap: 8 }}>
      <span style={{ color: '#555', fontSize: big ? '1rem' : '0.9rem', minWidth: 150, flexShrink: 0 }}>{label}</span>
      <span style={{ color: critical ? '#dc2626' : '#111', fontWeight: critical ? 900 : 700, fontSize: big ? '1.15rem' : '0.95rem', textAlign: 'right' }}>{value}</span>
    </div>
  );
}

function SectionCard({ title, color, icon: Icon, children }) {
  return (
    <div style={{ marginBottom: 16, borderRadius: 12, overflow: 'hidden', border: `3px solid ${color}` }}>
      <div style={{ background: color, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
        {Icon && <Icon style={{ width: 20, height: 20, color: 'white' }} />}
        <span style={{ color: 'white', fontWeight: 900, fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{title}</span>
      </div>
      <div style={{ background: 'white', padding: 16 }}>{children}</div>
    </div>
  );
}

// ── HOSPITAL ADMISSION VIEW ───────────────────────────────────────────────────
function HospitalView({ data, token, timeLeft }) {
  const { patient, emergency_contacts, treating_doctors, timestamp_id, created_at } = data;
  const primaryNOK     = (emergency_contacts || []).find(c => c.is_primary) || (emergency_contacts || [])[0];
  const allNOK         = emergency_contacts || [];
  const primaryDoctor  = (treating_doctors || []).find(d => d.name) || null;
  const gp             = (treating_doctors || []).find(d => (d.specialty || '').toLowerCase().includes('gp') || (d.specialty || '').toLowerCase().includes('general')) || null;

  return (
    <div style={{ padding: '16px 16px 40px' }}>

      {/* HEADER */}
      <div style={{ background: '#1d4ed8', padding: '16px 20px', margin: '-16px -16px 16px', position: 'sticky', top: 0, zIndex: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <FileText style={{ width: 24, height: 24, color: 'white', flexShrink: 0 }} />
          <div>
            <p style={{ color: 'white', fontWeight: 900, fontSize: '1rem', margin: 0 }}>HOSPITAL ADMISSION — SORO Guardian</p>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.72rem', margin: 0 }}>
              {timestamp_id} · {created_at ? new Date(created_at).toLocaleString() : ''}
            </p>
          </div>
        </div>
        {timeLeft && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(0,0,0,0.2)', padding: '3px 8px', borderRadius: 5 }}>
              <Clock style={{ width: 12, height: 12, color: 'rgba(255,255,255,0.8)' }} />
              <span style={{ color: 'white', fontSize: '0.75rem', fontFamily: 'monospace', fontWeight: 700 }}>
                Expires in {timeLeft}
              </span>
            </div>
            <a href={`${API}/api/emergency-pdf-admission/${token}`} target="_blank" rel="noopener noreferrer"
              style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.3)', color: 'white', padding: '3px 10px', borderRadius: 5, fontSize: '0.75rem', fontWeight: 700, textDecoration: 'none' }}>
              📄 PDF
            </a>
          </div>
        )}
      </div>

      {/* PATIENT PHOTO */}
      {patient?.photo_url && (
        <div style={{ marginBottom: 16, borderRadius: 12, overflow: 'hidden', border: '3px solid #1d4ed8' }}>
          <img src={patient.photo_url} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block' }} />
          {patient?.full_name && (
            <div style={{ background: '#1d4ed8', padding: '10px 16px' }}>
              <p style={{ color: 'white', fontWeight: 900, fontSize: '1.4rem', margin: 0 }}>{patient.full_name}</p>
            </div>
          )}
        </div>
      )}

      {/* PATIENT DETAILS */}
      <SectionCard title="Patient Details" color="#1d4ed8" icon={User}>
        {!patient?.photo_url && patient?.full_name && (
          <p style={{ color: '#dc2626', fontWeight: 900, fontSize: '1.5rem', margin: '0 0 10px' }}>{patient.full_name}</p>
        )}
        <Row label="Date of Birth"  value={patient?.date_of_birth} big />
        <Row label="Address"        value={patient?.address} />
        <Row label="Phone"          value={patient?.phone} />
        <Row label="Blood Type"     value={patient?.blood_type} />
      </SectionCard>

      {/* CARDS */}
      <SectionCard title="Medicare & Insurance" color="#059669" icon={FileText}>
        <Row label="Medicare Number"       value={patient?.medicare} big />
        <Row label="Pension / Healthcare"  value={patient?.pension_card} />
        <Row label="Private Health"        value={patient?.private_health_insurer} />
        <Row label="Private Health No."    value={patient?.private_health_number} />
      </SectionCard>

      {/* NEXT OF KIN */}
      {allNOK.length > 0 && (
        <SectionCard title="Next of Kin" color="#7c3aed" icon={Phone}>
          {allNOK.map((c, i) => (
            <div key={i} style={{ paddingBottom: i < allNOK.length - 1 ? 12 : 0, marginBottom: i < allNOK.length - 1 ? 12 : 0, borderBottom: i < allNOK.length - 1 ? '1px solid #f0f0f0' : 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ color: '#111', fontWeight: 900, fontSize: '1.1rem', margin: '0 0 2px' }}>
                    {c.name} {c.is_primary ? <span style={{ color: '#7c3aed', fontSize: '0.8rem' }}>(PRIMARY)</span> : null}
                  </p>
                  <p style={{ color: '#555', fontSize: '0.9rem', margin: 0 }}>{c.relationship}</p>
                </div>
                <a href={`tel:${c.phone}`} style={{ color: '#1d4ed8', fontWeight: 900, fontSize: '1rem', textDecoration: 'none' }}>{c.phone}</a>
              </div>
            </div>
          ))}
        </SectionCard>
      )}

      {/* DOCTORS */}
      {(treating_doctors || []).filter(d => d.name).length > 0 && (
        <SectionCard title="Treating Doctors" color="#0369a1" icon={User}>
          {(treating_doctors || []).filter(d => d.name).map((d, i) => (
            <div key={i} style={{ paddingBottom: i < treating_doctors.length - 1 ? 10 : 0, marginBottom: i < treating_doctors.length - 1 ? 10 : 0, borderBottom: i < treating_doctors.length - 1 ? '1px solid #f0f0f0' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ color: '#111', fontWeight: 700, fontSize: '1rem', margin: '0 0 2px' }}>{d.name}</p>
                <p style={{ color: '#555', fontSize: '0.85rem', margin: 0 }}>{d.specialty}</p>
              </div>
              {d.phone && <a href={`tel:${d.phone}`} style={{ color: '#1d4ed8', fontWeight: 700, textDecoration: 'none' }}>{d.phone}</a>}
            </div>
          ))}
        </SectionCard>
      )}

      {/* MYGOV HEALTH — Full Medical History */}
      <div style={{ marginBottom: 16, borderRadius: 12, overflow: 'hidden', border: '3px solid #15803d' }}>
        <div style={{ background: '#15803d', padding: '10px 16px' }}>
          <p style={{ color: 'white', fontWeight: 900, fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>
            Full Medical History — MyGov Health Record
          </p>
        </div>
        <div style={{ background: '#f0fdf4', padding: 16 }}>
          <div style={{ background: 'white', border: '2px solid #15803d', borderRadius: 8, padding: '12px 16px', marginBottom: 14 }}>
            <p style={{ color: '#166534', fontWeight: 900, fontSize: '1rem', margin: '0 0 8px' }}>To access full medical history:</p>
            <ol style={{ margin: 0, paddingLeft: 20, color: '#1f2937', lineHeight: 1.9, fontSize: '0.95rem' }}>
              <li>Use patient's <strong>RIGHT FOREFINGER</strong> to unlock phone</li>
              <li>Open <strong>myGov</strong> app or visit <strong>my.gov.au</strong></li>
              <li>Navigate to <strong>My Health Record</strong></li>
              <li>Full medical history, medications, imaging and pathology available</li>
            </ol>
          </div>

          {/* CONSENT STATEMENT */}
          <div style={{ background: '#fefce8', border: '2px solid #a16207', borderRadius: 8, padding: '14px 16px' }}>
            <p style={{ color: '#78350f', fontWeight: 900, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 10px' }}>
              Pre-Authorised Consent
            </p>
            <p style={{ color: '#1c1917', lineHeight: 1.7, fontSize: '0.95rem', margin: '0 0 14px' }}>
              I, <strong>{patient?.full_name || '________________________________'}</strong>, give permission to medical staff and paramedics to access my MyGov Health files in the event of unconsciousness or incapacity.
            </p>
            <div style={{ borderTop: '1px solid #d97706', paddingTop: 10 }}>
              <p style={{ color: '#78350f', fontSize: '0.85rem', margin: '0 0 4px', fontWeight: 700 }}>Signed:</p>
              {patient?.consent_signature ? (
                <img src={patient.consent_signature} alt="Signature" style={{ maxHeight: 48, maxWidth: 200 }} />
              ) : (
                <p style={{ color: '#111', fontWeight: 700, fontSize: '1.1rem', borderBottom: '1px solid #111', display: 'inline-block', minWidth: 160, margin: 0 }}>
                  {patient?.full_name || ''}
                </p>
              )}
              {patient?.consent_date && (
                <p style={{ color: '#555', fontSize: '0.8rem', margin: '6px 0 0' }}>Consented: {patient.consent_date}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div style={{ background: '#1f2937', borderRadius: 10, padding: '10px 14px', textAlign: 'center' }}>
        <p style={{ color: '#6b7280', fontSize: '0.72rem', margin: 0 }}>
          {timestamp_id} · Expires in {timeLeft} · SORO Guardian Hospital Admission Record
        </p>
      </div>
    </div>
  );
}

// ── PARAMEDIC VIEW ────────────────────────────────────────────────────────────
function ParamedicView({ data, token, timeLeft }) {
  const { patient, current_vitals: cv, personal_baseline: pb, cardiac_history: ch,
          medical_conditions, allergies, implanted_devices, medications,
          emergency_contacts, treating_doctors, paramedic_notes, defibrillator_info,
          timestamp_id, created_at } = data;

  const criticalMeds = (medications || []).filter(m => m.is_critical);
  const otherMeds    = (medications || []).filter(m => !m.is_critical);

  return (
    <div style={{ padding: '0 0 40px' }}>

      {/* BANNER */}
      <div style={{ background: '#dc2626', padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <AlertTriangle style={{ width: 26, height: 26, color: 'white', flexShrink: 0 }} />
          <div>
            <p style={{ color: 'white', fontWeight: 900, fontSize: '1rem', margin: 0 }}>PARAMEDIC — SORO Guardian</p>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.72rem', margin: 0 }}>
              {timestamp_id} · {created_at ? new Date(created_at).toLocaleString() : ''}
            </p>
          </div>
        </div>
        {timeLeft && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(0,0,0,0.25)', padding: '3px 8px', borderRadius: 5 }}>
              <Clock style={{ width: 12, height: 12, color: 'rgba(255,255,255,0.8)' }} />
              <span style={{ color: 'white', fontSize: '0.75rem', fontFamily: 'monospace', fontWeight: 700 }}>Expires in {timeLeft} — deleted for privacy</span>
            </div>
            <a href={`${API}/api/emergency-pdf/${token}`} target="_blank" rel="noopener noreferrer"
              style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.3)', color: 'white', padding: '3px 10px', borderRadius: 5, fontSize: '0.75rem', fontWeight: 700, textDecoration: 'none' }}>
              📄 Backup PDF
            </a>
          </div>
        )}
      </div>

      <div style={{ padding: '16px 16px 0' }}>
        {/* Patient photo */}
        {patient?.photo_url && (
          <div style={{ marginBottom: 16, borderRadius: 12, overflow: 'hidden', border: '4px solid #dc2626' }}>
            <img src={patient.photo_url} alt="" style={{ width: '100%', maxHeight: 260, objectFit: 'cover', display: 'block' }} />
            {patient?.full_name && (
              <div style={{ background: '#dc2626', padding: '10px 16px' }}>
                <p style={{ color: 'white', fontWeight: 900, fontSize: '1.5rem', margin: 0 }}>{patient.full_name}</p>
              </div>
            )}
          </div>
        )}

        {/* Identity block (no photo case) */}
        {!patient?.photo_url && (
          <div style={{ border: '4px solid #dc2626', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
            <div style={{ background: 'linear-gradient(135deg,#dc2626,#991b1b)', padding: '16px 20px' }}>
              <h1 style={{ color: 'white', fontSize: '1.8rem', fontWeight: 900, margin: '0 0 8px' }}>
                {patient?.full_name || 'Profile not yet populated'}
              </h1>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {patient?.date_of_birth && <div style={{ background: 'rgba(0,0,0,0.25)', padding: '6px 10px', borderRadius: 6 }}><p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', margin: 0 }}>DATE OF BIRTH</p><p style={{ color: 'white', fontWeight: 700, margin: 0 }}>{patient.date_of_birth}</p></div>}
                {patient?.blood_type && <div style={{ background: 'rgba(0,0,0,0.25)', padding: '6px 10px', borderRadius: 6 }}><p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', margin: 0 }}>BLOOD TYPE</p><p style={{ color: 'white', fontWeight: 900, fontSize: '1.2rem', margin: 0 }}>{patient.blood_type}</p></div>}
              </div>
            </div>
          </div>
        )}

        {/* Allergies */}
        {(allergies || []).length > 0 && (
          <div style={{ background: '#fef2f2', border: '4px solid #dc2626', borderRadius: 12, padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <AlertTriangle style={{ width: 22, height: 22, color: '#dc2626' }} />
              <span style={{ color: '#dc2626', fontWeight: 900, fontSize: '1rem', textTransform: 'uppercase' }}>Allergies</span>
            </div>
            {allergies.map((a, i) => <p key={i} style={{ color: '#7f1d1d', fontWeight: 700, fontSize: '1.05rem', margin: '4px 0' }}>⚠ {a}</p>)}
          </div>
        )}

        {/* Implants */}
        {(defibrillator_info?.has_device || (implanted_devices || []).length > 0) && (
          <SectionCard title="⚡ Implants & Devices — Read Before Defibrillating" color="#7e22ce" icon={Zap}>
            {defibrillator_info?.has_device && (
              <div style={{ background: '#faf5ff', border: '2px solid #a855f7', borderRadius: 8, padding: 12, marginBottom: 8 }}>
                <p style={{ color: '#7e22ce', fontWeight: 900, fontSize: '1rem', margin: '0 0 4px' }}>
                  ⚡ {defibrillator_info.device_type || 'ICD / Pacemaker-Defibrillator'}
                </p>
                <Row label="Manufacturer" value={defibrillator_info.manufacturer} />
                <Row label="Model"        value={defibrillator_info.model} />
                <Row label="Implanted"    value={defibrillator_info.implant_date ? new Date(defibrillator_info.implant_date).toLocaleDateString() : null} />
              </div>
            )}
            {(implanted_devices || []).map((d, i) => <p key={i} style={{ color: '#374151', margin: '4px 0', fontWeight: 600 }}>• {d}</p>)}
          </SectionCard>
        )}

        {/* Vitals vs baseline */}
        {(cv || pb) && (
          <SectionCard title="Current Vitals vs Personal Baseline" color="#1d4ed8" icon={Activity}>
            <p style={{ color: '#3b82f6', fontWeight: 700, fontSize: '0.85rem', margin: '0 0 10px', padding: '6px 10px', background: '#eff6ff', borderRadius: 6 }}>
              These numbers must be read against THIS patient's personal normal — not population averages.
            </p>
            {cv?.heart_rate           && <Row label="Heart Rate now"    value={`${cv.heart_rate} BPM${pb?.usual_hr ? `  (usual: ${pb.usual_hr})` : ''}`} big />}
            {cv?.blood_pressure_systolic && <Row label="Blood Pressure"  value={`${cv.blood_pressure_systolic}/${cv.blood_pressure_diastolic} mmHg${pb?.usual_bp_systolic ? `  (usual: ${pb.usual_bp_systolic})` : ''}`} big />}
            {cv?.oxygen_saturation    && <Row label="Oxygen (SpO₂)"     value={`${cv.oxygen_saturation}%${pb?.usual_spo2 ? `  (usual: ${pb.usual_spo2})` : ''}`} big critical={cv.oxygen_saturation < 90} />}
            {cv?.recorded_at && <p style={{ color: '#6b7280', fontSize: '0.78rem', margin: '8px 0 0' }}>Recorded {new Date(cv.recorded_at).toLocaleTimeString()}</p>}
          </SectionCard>
        )}

        {/* Cardiac history */}
        {ch && (
          <SectionCard title="Cardiac History" color="#dc2626" icon={Heart}>
            <Row label="Heart Attacks" value={ch.heart_attacks > 0 ? `${ch.heart_attacks}` : null} big critical />
            <Row label="Stents"        value={ch.stents > 0 ? `${ch.stents}` : null} big />
            <Row label="VT Episodes"   value={ch.vt_episodes} />
            <Row label="Last Episode"  value={ch.last_episode_date ? new Date(ch.last_episode_date).toLocaleDateString() : null} />
            <Row label="Defib fired today" value={ch.defibrillator_fires_today ? 'YES' : null} critical />
          </SectionCard>
        )}

        {/* Medical conditions */}
        {(medical_conditions || []).length > 0 && (
          <SectionCard title="Medical Conditions" color="#0369a1" icon={Activity}>
            {medical_conditions.map((c, i) => <p key={i} style={{ color: '#0c4a6e', fontWeight: 600, margin: '4px 0' }}>• {c}</p>)}
          </SectionCard>
        )}

        {/* Critical meds */}
        {criticalMeds.length > 0 && (
          <SectionCard title="Critical Medications" color="#ea580c" icon={Pill}>
            {criticalMeds.map((m, i) => (
              <div key={i} style={{ padding: '10px 0', borderBottom: i < criticalMeds.length - 1 ? '1px solid #fed7aa' : 'none' }}>
                <p style={{ color: '#9a3412', fontWeight: 900, fontSize: '1.05rem', margin: 0 }}>{m.name}</p>
                {m.dosage && <p style={{ color: '#7c2d12', fontSize: '0.9rem', margin: '2px 0 0' }}>{m.dosage}</p>}
              </div>
            ))}
          </SectionCard>
        )}

        {/* Other meds */}
        {otherMeds.length > 0 && (
          <SectionCard title="All Other Medications" color="#2563eb" icon={Pill}>
            {otherMeds.map((m, i) => (
              <div key={i} style={{ padding: '6px 0', borderBottom: i < otherMeds.length - 1 ? '1px solid #dbeafe' : 'none' }}>
                <p style={{ color: '#1e3a8a', fontWeight: 700, fontSize: '0.95rem', margin: 0 }}>{m.name}</p>
                {m.dosage && <p style={{ color: '#374151', fontSize: '0.85rem', margin: '1px 0 0' }}>{m.dosage} — {m.frequency}</p>}
              </div>
            ))}
          </SectionCard>
        )}

        {/* Paramedic notes */}
        {paramedic_notes && (
          <div style={{ background: '#fefce8', border: '3px solid #eab308', borderRadius: 12, padding: 16, marginBottom: 16 }}>
            <p style={{ color: '#713f12', fontWeight: 900, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Notes from Patient</p>
            <p style={{ color: '#1c1917', lineHeight: 1.6, fontSize: '1rem', margin: 0 }}>{paramedic_notes}</p>
          </div>
        )}

        {/* Emergency contacts */}
        {(emergency_contacts || []).length > 0 && (
          <SectionCard title="Emergency Contacts" color="#059669" icon={Phone}>
            {emergency_contacts.map((c, i) => (
              <div key={i} style={{ padding: '8px 0', borderBottom: i < emergency_contacts.length - 1 ? '1px solid #d1fae5' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ color: '#065f46', fontWeight: 700, fontSize: '1rem', margin: 0 }}>{c.name} {c.is_primary ? '★' : ''}</p>
                  <p style={{ color: '#6b7280', fontSize: '0.85rem', margin: 0 }}>{c.relationship}</p>
                </div>
                <a href={`tel:${c.phone}`} style={{ color: '#2563eb', fontWeight: 700, fontSize: '1rem', textDecoration: 'none' }}>{c.phone}</a>
              </div>
            ))}
          </SectionCard>
        )}

        <div style={{ background: '#1f2937', borderRadius: 12, padding: 16, textAlign: 'center' }}>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.72rem', margin: 0, lineHeight: 1.5 }}>
            Record ID: {timestamp_id} · Expires in {timeLeft} · deleted for privacy<br />
            SORO Guardian — Paramedic Emergency Record
          </p>
        </div>
      </div>
    </div>
  );
}

// ── MAIN PAGE ──────────────────────────────────────────────────────────────────
export default function EmergencyQRPage() {
  const { token } = useParams();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const [view, setView]       = useState('paramedic'); // 'paramedic' | 'hospital'

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API}/api/emergency-qr/${token}`);
        if (res.status === 410 || res.status === 404) { setExpired(true); setLoading(false); return; }
        if (!res.ok) { setExpired(true); setLoading(false); return; }
        setData(await res.json());
      } catch (e) { setExpired(true); }
      setLoading(false);
    };
    load();
  }, [token]);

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
        <p style={{ color: '#9ca3af', lineHeight: 1.5 }}>This emergency record has expired and been permanently deleted for patient privacy.<br /><br />Emergency records automatically delete after 2 hours.</p>
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>

      {/* VIEW TOGGLE — Paramedic vs Hospital */}
      <div style={{ display: 'flex', background: '#111827', borderBottom: '2px solid #374151', position: 'sticky', top: 0, zIndex: 20 }}>
        <button
          onClick={() => setView('paramedic')}
          style={{
            flex: 1, padding: '14px 8px', border: 'none', cursor: 'pointer', fontWeight: 900,
            fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.06em',
            background: view === 'paramedic' ? '#dc2626' : 'transparent',
            color: view === 'paramedic' ? 'white' : '#6b7280',
            borderBottom: view === 'paramedic' ? '3px solid white' : '3px solid transparent',
            transition: 'all 0.2s',
          }}
        >
          🚑  Paramedic
        </button>
        <button
          onClick={() => setView('hospital')}
          style={{
            flex: 1, padding: '14px 8px', border: 'none', cursor: 'pointer', fontWeight: 900,
            fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.06em',
            background: view === 'hospital' ? '#1d4ed8' : 'transparent',
            color: view === 'hospital' ? 'white' : '#6b7280',
            borderBottom: view === 'hospital' ? '3px solid white' : '3px solid transparent',
            transition: 'all 0.2s',
          }}
        >
          🏥  Hospital Admission
        </button>
      </div>

      {view === 'paramedic'
        ? <ParamedicView  data={data} token={token} timeLeft={timeLeft} />
        : <HospitalView   data={data} token={token} timeLeft={timeLeft} />
      }

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
