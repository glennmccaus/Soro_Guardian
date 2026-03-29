import React, { useState, useEffect, useCallback } from 'react';
import { Link2, Plus, Trash2, Copy, Check, Eye, EyeOff, RefreshCw, Heart, Users, Shield } from 'lucide-react';
import HeartbeatDisplay from '@/components/heartbeat/HeartbeatDisplay';

const API = process.env.REACT_APP_BACKEND_URL;
const BASE_URL = process.env.REACT_APP_BACKEND_URL?.replace('/api', '').replace('8001', '3000') || window.location.origin;

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: copied ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.08)', border: `1px solid ${copied ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.15)'}`, color: copied ? 'rgb(134,239,172)' : 'rgba(255,255,255,0.6)', fontSize: '0.75rem', cursor: 'pointer' }}
    >
      {copied ? <><Check style={{ width: 12, height: 12 }} /> Copied!</> : <><Copy style={{ width: 12, height: 12 }} /> Copy Link</>}
    </button>
  );
}

function LinkCard({ link, onRevoke }) {
  const viewUrl = `${window.location.origin}/CarerView/${link.token}`;
  return (
    <div style={{ borderRadius: 14, overflow: 'hidden', marginBottom: 12, background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(212,175,55,0.2)' }}>
      <div style={{ padding: '12px 16px', display: 'flex', items: 'start', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ color: 'rgb(212,175,55)', fontWeight: 700, fontSize: '0.95rem', margin: '0 0 2px' }}>{link.label}</p>
          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.72rem', margin: '0 0 8px' }}>
            Views: {link.view_count || 0}
            {link.last_viewed ? ` · Last seen ${new Date(link.last_viewed).toLocaleDateString()}` : ''}
            {link.expires_at ? ` · Expires ${new Date(link.expires_at).toLocaleDateString()}` : ' · Never expires'}
          </p>
          {/* What's shared */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 10 }}>
            {link.share_heartbeat && <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10, background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.3)', color: 'rgb(252,165,165)' }}>❤️ Heartbeat</span>}
            {link.share_vitals && <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10, background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.25)', color: 'rgb(125,211,252)' }}>📊 Vitals</span>}
            {link.share_baseline && <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10, background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.25)', color: 'rgb(253,224,71)' }}>📏 Baseline</span>}
            {link.share_medications && <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10, background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)', color: 'rgb(196,181,253)' }}>💊 Meds</span>}
            {link.share_contacts && <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)', color: 'rgb(134,239,172)' }}>📞 Contacts</span>}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <CopyButton text={viewUrl} />
            <a href={viewUrl} target="_blank" rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 12px', borderRadius: 8, background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.25)', color: 'rgb(125,211,252)', fontSize: '0.75rem', textDecoration: 'none' }}>
              <Eye style={{ width: 12, height: 12 }} /> Preview
            </a>
          </div>
        </div>
        <button onClick={() => onRevoke(link.id)}
          style={{ padding: 6, borderRadius: 8, background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.2)', color: 'rgba(252,165,165,0.6)', cursor: 'pointer', flexShrink: 0 }}
          title="Revoke this link">
          <Trash2 style={{ width: 14, height: 14 }} />
        </button>
      </div>
    </div>
  );
}

export default function FamilyShareManager() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [previewBpm, setPreviewBpm] = useState(68);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [form, setForm] = useState({
    label: '', share_heartbeat: true, share_vitals: true, share_baseline: true,
    share_medications: false, share_contacts: false, expires_days: null,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // Also get latest heart rate for preview
      const [linksRes, vitalsRes] = await Promise.all([
        fetch(`${API}/api/family/links`).then(r => r.json()),
        fetch(`${API}/api/entities/VitalSign?sort=-recorded_at&limit=1`).then(r => r.json()).catch(() => []),
      ]);
      setLinks(Array.isArray(linksRes) ? linksRes : []);
      if (vitalsRes[0]?.heart_rate) setPreviewBpm(parseInt(vitalsRes[0].heart_rate));
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.label.trim()) return;
    await fetch(`${API}/api/family/links`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    });
    setShowForm(false);
    setForm({ label: '', share_heartbeat: true, share_vitals: true, share_baseline: true, share_medications: false, share_contacts: false, expires_days: null });
    load();
  };

  const handleRevoke = async (id) => {
    if (!window.confirm('Revoke this link? The person using it will lose access immediately.')) return;
    await fetch(`${API}/api/family/links/${id}`, { method: 'DELETE' });
    load();
  };

  const Toggle = ({ field, label, description, color = 'rgb(212,175,55)' }) => (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ position: 'relative', width: 36, height: 20, flexShrink: 0, marginTop: 2 }}>
        <input type="checkbox" checked={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.checked }))} style={{ opacity: 0, width: 0, height: 0 }} />
        <div style={{ position: 'absolute', inset: 0, borderRadius: 10, background: form[field] ? color : 'rgba(255,255,255,0.1)', transition: 'background 0.2s', border: `1px solid ${form[field] ? color : 'rgba(255,255,255,0.2)'}` }} />
        <div style={{ position: 'absolute', top: 2, left: form[field] ? 18 : 2, width: 16, height: 16, borderRadius: '50%', background: 'white', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
      </div>
      <div>
        <p style={{ color: 'white', fontWeight: 600, fontSize: '0.85rem', margin: 0 }}>{label}</p>
        {description && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem', margin: '2px 0 0' }}>{description}</p>}
      </div>
    </label>
  );

  return (
    <div style={{ minHeight: '100vh', padding: '24px 16px', background: 'rgb(10,14,39)' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(220,38,38,0.2)', border: '2px solid rgba(220,38,38,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Heart style={{ width: 18, height: 18, color: 'rgb(252,165,165)' }} />
            </div>
            <h1 style={{ color: 'rgb(212,175,55)', fontWeight: 800, fontSize: '1.4rem', margin: 0 }}>Family & Carer Access</h1>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', margin: 0 }}>
            Choose exactly who sees what. Each link shows a live heartbeat and the data you allow — nothing more.
          </p>
        </div>

        {/* HEARTBEAT PREVIEW */}
        <div style={{ borderRadius: 16, overflow: 'hidden', marginBottom: 24, background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(220,38,38,0.2)' }}>
          <div style={{ padding: '10px 16px', background: 'rgba(220,38,38,0.06)', borderBottom: '1px solid rgba(220,38,38,0.12)' }}>
            <p style={{ color: 'rgb(252,165,165)', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
              Preview — This is what your family sees
            </p>
          </div>
          <div style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <HeartbeatDisplay
              bpm={previewBpm}
              size={200}
              showBPM={true}
              audioEnabled={audioEnabled}
              onAudioToggle={() => setAudioEnabled(a => !a)}
              statusColor="green"
              label="Live Heart Rate"
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem' }}>Preview BPM:</span>
              <input type="range" min={30} max={220} value={previewBpm} onChange={e => setPreviewBpm(Number(e.target.value))}
                style={{ width: 120, accentColor: 'rgb(220,38,38)' }} />
              <span style={{ color: 'white', fontWeight: 700, fontFamily: 'monospace', minWidth: 36 }}>{previewBpm}</span>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.72rem', textAlign: 'center', margin: 0 }}>
              The heart inside the glass love heart beats at his actual rate.<br />
              Your daughter sees this and knows you're fine.
            </p>
          </div>
        </div>

        {/* Active links */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
              Active Links ({links.length})
            </p>
            <button onClick={() => setShowForm(s => !s)}
              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', borderRadius: 10, background: 'rgba(212,175,55,0.15)', border: '1px solid rgba(212,175,55,0.4)', color: 'rgb(212,175,55)', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
              <Plus style={{ width: 14, height: 14 }} /> New Link
            </button>
          </div>

          {/* Create form */}
          {showForm && (
            <form onSubmit={handleCreate} style={{ borderRadius: 14, overflow: 'hidden', marginBottom: 16, background: 'rgba(15,23,42,0.95)', border: '1.5px solid rgba(212,175,55,0.3)' }}>
              <div style={{ padding: '12px 16px', background: 'rgba(212,175,55,0.06)', borderBottom: '1px solid rgba(212,175,55,0.15)' }}>
                <p style={{ color: 'rgb(212,175,55)', fontWeight: 700, fontSize: '0.85rem', margin: 0 }}>Create a new family link</p>
              </div>
              <div style={{ padding: 16 }}>
                <input value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} required
                  placeholder="Who is this for? e.g. Emma's View, Ambulance Backup"
                  style={{ width: '100%', borderRadius: 10, padding: '10px 14px', background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(212,175,55,0.25)', color: 'white', fontSize: '0.9rem', marginBottom: 14, boxSizing: 'border-box' }} />

                <p style={{ color: 'rgba(255,255,255,0.5)', fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 4px' }}>What can they see?</p>
                <Toggle field="share_heartbeat" label="Beating heart" description="Live heart animation at his actual BPM" color="rgb(252,165,165)" />
                <Toggle field="share_vitals" label="Live vitals" description="Heart rate, blood pressure, oxygen" color="rgb(125,211,252)" />
                <Toggle field="share_baseline" label="Baseline comparison" description="Shows if readings are outside his personal normal range" color="rgb(253,224,71)" />
                <Toggle field="share_medications" label="Current medications" description="Active medications and dosages" color="rgb(196,181,253)" />
                <Toggle field="share_contacts" label="Emergency contacts" description="Contact numbers for emergencies" color="rgb(134,239,172)" />

                <div style={{ marginTop: 14 }}>
                  <p style={{ color: 'rgba(255,255,255,0.5)', fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 6px' }}>Link expires?</p>
                  <select value={form.expires_days || ''} onChange={e => setForm(f => ({ ...f, expires_days: e.target.value ? Number(e.target.value) : null }))}
                    style={{ borderRadius: 8, padding: '8px 12px', background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.85rem' }}>
                    <option value="">Never expires</option>
                    <option value="1">1 day</option>
                    <option value="7">1 week</option>
                    <option value="30">1 month</option>
                    <option value="365">1 year</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                  <button type="submit" style={{ padding: '9px 20px', borderRadius: 10, background: 'rgba(212,175,55,0.2)', border: '1px solid rgba(212,175,55,0.5)', color: 'rgb(212,175,55)', fontWeight: 700, cursor: 'pointer' }}>
                    Create Link
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} style={{ padding: '9px 16px', borderRadius: 10, background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          {loading ? (
            <div style={{ textAlign: 'center', padding: 24 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', border: '3px solid rgba(212,175,55,0.3)', borderTopColor: 'rgb(212,175,55)', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
            </div>
          ) : links.length === 0 && !showForm ? (
            <div style={{ textAlign: 'center', padding: '28px 16px', borderRadius: 14, background: 'rgba(15,23,42,0.6)', border: '1px dashed rgba(255,255,255,0.1)' }}>
              <Users style={{ width: 32, height: 32, color: 'rgba(255,255,255,0.2)', margin: '0 auto 10px' }} />
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem', margin: 0 }}>No family links yet</p>
              <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.78rem', margin: '4px 0 0' }}>Create one and share it with your daughter, carer, or anyone you choose</p>
            </div>
          ) : (
            links.map(link => <LinkCard key={link.id} link={link} onRevoke={handleRevoke} />)
          )}
        </div>

        {/* Privacy note */}
        <div style={{ borderRadius: 12, padding: '12px 16px', background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.2)' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Shield style={{ width: 16, height: 16, color: 'rgb(147,197,253)', flexShrink: 0, marginTop: 1 }} />
            <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.78rem', margin: 0, lineHeight: 1.5 }}>
              <span style={{ color: 'rgb(147,197,253)', fontWeight: 600 }}>Your privacy.</span> Each link only shows what you allow. You can revoke any link instantly — access stops immediately. No one can see your data without a link from you.
            </p>
          </div>
        </div>

      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
