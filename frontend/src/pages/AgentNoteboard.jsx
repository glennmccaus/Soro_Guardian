import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, Trash2, Eye, RefreshCw, Plus, X, ChevronDown, ChevronUp } from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

const PRIORITY_CONFIG = {
  red:    { label: 'URGENT',     bg: 'rgba(220,38,38,0.12)',    border: 'rgba(220,38,38,0.5)',    text: 'rgb(252,165,165)',   badge: 'rgb(220,38,38)',    dot: '🔴' },
  yellow: { label: 'IMPORTANT',  bg: 'rgba(251,191,36,0.10)',   border: 'rgba(251,191,36,0.45)',  text: 'rgb(253,224,71)',    badge: 'rgb(234,179,8)',    dot: '🟡' },
  green:  { label: 'FYI',        bg: 'rgba(34,197,94,0.08)',    border: 'rgba(34,197,94,0.35)',   text: 'rgb(134,239,172)',   badge: 'rgb(34,197,94)',    dot: '🟢' },
};

const AGENT_COLORS = {
  poohbah: 'rgb(167,139,250)',
  soro:    'rgb(212,175,55)',
  nelson:  'rgb(56,189,248)',
  jayda:   'rgb(244,114,182)',
  koda:    'rgb(74,222,128)',
};

const AGENT_ICONS = {
  poohbah: '🧪', soro: '💛', nelson: '🩺', jayda: '💙', koda: '🏃',
};

const CATEGORY_LABELS = {
  error: 'Bug / Error',
  security: 'Security',
  performance: 'Performance',
  improvement: 'Improvement',
  observation: 'Observation',
  agent_drift: 'Agent Drift',
  data_integrity: 'Data',
};

function NoteCard({ note, onAcknowledge, onAction, onDismiss, onDelete }) {
  const [expanded, setExpanded] = useState(note.priority === 'red');
  const p = PRIORITY_CONFIG[note.priority] || PRIORITY_CONFIG.green;
  const agentColor = AGENT_COLORS[note.agent_name] || 'rgb(212,175,55)';

  return (
    <div
      data-testid={`note-card-${note.id}`}
      className="rounded-xl overflow-hidden mb-3 transition-all"
      style={{ background: p.bg, border: `1.5px solid ${p.border}` }}
    >
      {/* Header */}
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => setExpanded(e => !e)}
      >
        {/* Priority dot */}
        <div
          className="w-3 h-3 rounded-full flex-shrink-0 mt-1"
          style={{ background: p.badge, boxShadow: `0 0 8px ${p.badge}` }}
        />

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: `${p.badge}20`, color: p.text, border: `1px solid ${p.border}` }}>
              {p.label}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${agentColor}15`, color: agentColor, border: `1px solid ${agentColor}30` }}>
              {AGENT_ICONS[note.agent_name] || '🤖'} {note.agent_name?.toUpperCase()}
            </span>
            {note.category && (
              <span className="text-xs text-gray-500">{CATEGORY_LABELS[note.category] || note.category}</span>
            )}
            {note.status !== 'new' && (
              <span className="text-xs text-gray-600 italic">{note.status}</span>
            )}
          </div>
          <p className="font-semibold text-sm text-white">{note.title}</p>
          <p className="text-xs text-gray-500 mt-0.5">{new Date(note.created_date).toLocaleString()}</p>
        </div>

        {expanded ? <ChevronUp className="w-4 h-4 text-gray-500 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0" />}
      </div>

      {/* Expanded body */}
      {expanded && (
        <div className="px-4 pb-4 border-t" style={{ borderColor: p.border }}>
          <div className="mt-3 mb-3">
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wide mb-1">What & Why</p>
            <p className="text-sm text-white leading-relaxed whitespace-pre-wrap">{note.explanation}</p>
          </div>
          {note.benefit && (
            <div className="mb-3 p-3 rounded-lg" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
              <p className="text-xs text-green-400 font-bold uppercase tracking-wide mb-1">Benefit of fixing</p>
              <p className="text-sm text-white leading-relaxed">{note.benefit}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 flex-wrap mt-3">
            {note.status === 'new' && (
              <button
                data-testid={`acknowledge-${note.id}`}
                onClick={() => onAcknowledge(note.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.4)', color: 'rgb(253,224,71)' }}
              >
                <Eye className="w-3.5 h-3.5" /> Seen it
              </button>
            )}
            {(note.status === 'new' || note.status === 'acknowledged') && (
              <button
                data-testid={`action-${note.id}`}
                onClick={() => onAction(note.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.4)', color: 'rgb(134,239,172)' }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Done / Actioned
              </button>
            )}
            <button
              onClick={() => onDismiss(note.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
              style={{ background: 'rgba(100,116,139,0.15)', border: '1px solid rgba(100,116,139,0.3)', color: 'rgb(148,163,184)' }}
            >
              <X className="w-3.5 h-3.5" /> Dismiss
            </button>
            <button
              onClick={() => onDelete(note.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ml-auto"
              style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)', color: 'rgb(252,165,165)' }}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AddNoteForm({ onSave, onClose }) {
  const [form, setForm] = useState({ agent_name: 'poohbah', priority: 'yellow', category: 'improvement', title: '', explanation: '', benefit: '' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.explanation.trim()) return;
    try {
      await fetch(`${API}/api/agents/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      onSave();
    } catch (err) { console.error(err); }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl p-4 mb-4" style={{ background: 'rgba(15,23,42,0.95)', border: '1.5px solid rgba(212,175,55,0.3)' }}>
      <p className="text-sm font-bold text-yellow-400 mb-3">Add a note to the board</p>
      <div className="grid grid-cols-3 gap-2 mb-3">
        <select value={form.priority} onChange={e => set('priority', e.target.value)} className="rounded-lg px-2 py-1.5 text-xs" style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(212,175,55,0.3)', color: 'white' }}>
          <option value="red">🔴 Urgent (Red)</option>
          <option value="yellow">🟡 Important (Yellow)</option>
          <option value="green">🟢 FYI (Green)</option>
        </select>
        <select value={form.agent_name} onChange={e => set('agent_name', e.target.value)} className="rounded-lg px-2 py-1.5 text-xs" style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(212,175,55,0.3)', color: 'white' }}>
          <option value="poohbah">🧪 Poohbah</option>
          <option value="soro">💛 SORO</option>
          <option value="nelson">🩺 Nelson</option>
          <option value="jayda">💙 Jayda</option>
          <option value="koda">🏃 Koda</option>
          <option value="system">⚙️ System</option>
        </select>
        <select value={form.category} onChange={e => set('category', e.target.value)} className="rounded-lg px-2 py-1.5 text-xs" style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(212,175,55,0.3)', color: 'white' }}>
          <option value="error">Bug / Error</option>
          <option value="improvement">Improvement</option>
          <option value="security">Security</option>
          <option value="performance">Performance</option>
          <option value="observation">Observation</option>
          <option value="data_integrity">Data</option>
        </select>
      </div>
      <input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Short title — what is it?" required className="w-full rounded-lg px-3 py-2 text-sm mb-2" style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(212,175,55,0.2)', color: 'white' }} />
      <textarea value={form.explanation} onChange={e => set('explanation', e.target.value)} placeholder="Explain in plain language — what is wrong or what could be better, and why it matters" required rows={3} className="w-full rounded-lg px-3 py-2 text-sm mb-2 resize-none" style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(212,175,55,0.2)', color: 'white' }} />
      <textarea value={form.benefit} onChange={e => set('benefit', e.target.value)} placeholder="Benefit of fixing — what will be better once this is addressed? (optional)" rows={2} className="w-full rounded-lg px-3 py-2 text-sm mb-3 resize-none" style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(212,175,55,0.2)', color: 'white' }} />
      <div className="flex gap-2">
        <button type="submit" className="px-4 py-2 rounded-lg text-sm font-bold" style={{ background: 'rgba(212,175,55,0.2)', border: '1px solid rgba(212,175,55,0.5)', color: 'rgb(212,175,55)' }}>Save to Board</button>
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-gray-400">Cancel</button>
      </div>
    </form>
  );
}

export default function AgentNoteboard() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('new'); // new | acknowledged | actioned | dismissed | all
  const [showAddForm, setShowAddForm] = useState(false);
  const [counts, setCounts] = useState({ red: 0, yellow: 0, green: 0, total: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = filter === 'all' ? '' : `?status=${filter}`;
      const [notesRes, countsRes] = await Promise.all([
        fetch(`${API}/api/agents/notes${q}`).then(r => r.json()),
        fetch(`${API}/api/agents/notes/counts`).then(r => r.json()),
      ]);
      setNotes(Array.isArray(notesRes) ? notesRes : []);
      setCounts(countsRes);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (id, status) => {
    await fetch(`${API}/api/agents/notes/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    load();
  };

  const deleteNote = async (id) => {
    if (!window.confirm('Delete this note?')) return;
    await fetch(`${API}/api/agents/notes/${id}`, { method: 'DELETE' });
    load();
  };

  const redNotes    = notes.filter(n => n.priority === 'red');
  const yellowNotes = notes.filter(n => n.priority === 'yellow');
  const greenNotes  = notes.filter(n => n.priority === 'green');

  return (
    <div className="min-h-screen p-4" style={{ background: 'rgb(10,14,39)' }}>
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'rgb(212,175,55)' }}>Agent Noteboard</h1>
          <p className="text-sm text-gray-400 mt-1">Concerns, improvements, and observations from all agents — sorted by urgency</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Live counts */}
          {counts.red > 0 && <span data-testid="badge-red" className="px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: 'rgba(220,38,38,0.2)', border: '1px solid rgba(220,38,38,0.5)', color: 'rgb(252,165,165)' }}>🔴 {counts.red} Urgent</span>}
          {counts.yellow > 0 && <span data-testid="badge-yellow" className="px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.4)', color: 'rgb(253,224,71)' }}>🟡 {counts.yellow} Important</span>}
          {counts.green > 0 && <span data-testid="badge-green" className="px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.35)', color: 'rgb(134,239,172)' }}>🟢 {counts.green} FYI</span>}
          <button onClick={load} className="p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
          <button data-testid="add-note-btn" onClick={() => setShowAddForm(s => !s)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold" style={{ background: 'rgba(212,175,55,0.15)', border: '1px solid rgba(212,175,55,0.4)', color: 'rgb(212,175,55)' }}>
            <Plus className="w-4 h-4" /> Add Note
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {[['new','New'], ['acknowledged','Seen'], ['actioned','Done'], ['dismissed','Dismissed'], ['all','All']].map(([val, label]) => (
          <button key={val} onClick={() => setFilter(val)} className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all" style={{
            background: filter === val ? 'rgba(212,175,55,0.2)' : 'rgba(255,255,255,0.05)',
            border: `1px solid ${filter === val ? 'rgba(212,175,55,0.5)' : 'rgba(255,255,255,0.1)'}`,
            color: filter === val ? 'rgb(212,175,55)' : 'rgb(156,163,175)',
          }}>{label}{val === 'new' && counts.total > 0 ? ` (${counts.total})` : ''}</button>
        ))}
      </div>

      {showAddForm && <AddNoteForm onSave={() => { setShowAddForm(false); load(); }} onClose={() => setShowAddForm(false)} />}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 rounded-full border-4 border-yellow-400 border-t-transparent animate-spin" />
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <AlertTriangle className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No notes with status "{filter}"</p>
          <p className="text-xs mt-1">Agents will write here when they find something worth flagging.</p>
        </div>
      ) : (
        <div>
          {redNotes.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full" style={{ background: 'rgb(220,38,38)', boxShadow: '0 0 10px rgba(220,38,38,0.8)' }} />
                <h2 className="text-sm font-bold text-red-400 uppercase tracking-wide">Urgent — Needs Attention Now</h2>
              </div>
              {redNotes.map(n => <NoteCard key={n.id} note={n} onAcknowledge={id => updateStatus(id, 'acknowledged')} onAction={id => updateStatus(id, 'actioned')} onDismiss={id => updateStatus(id, 'dismissed')} onDelete={deleteNote} />)}
            </div>
          )}
          {yellowNotes.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full" style={{ background: 'rgb(234,179,8)', boxShadow: '0 0 8px rgba(234,179,8,0.6)' }} />
                <h2 className="text-sm font-bold text-yellow-400 uppercase tracking-wide">Important — Address Soon</h2>
              </div>
              {yellowNotes.map(n => <NoteCard key={n.id} note={n} onAcknowledge={id => updateStatus(id, 'acknowledged')} onAction={id => updateStatus(id, 'actioned')} onDismiss={id => updateStatus(id, 'dismissed')} onDelete={deleteNote} />)}
            </div>
          )}
          {greenNotes.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full" style={{ background: 'rgb(34,197,94)' }} />
                <h2 className="text-sm font-bold text-green-400 uppercase tracking-wide">FYI — When You Have Time</h2>
              </div>
              {greenNotes.map(n => <NoteCard key={n.id} note={n} onAcknowledge={id => updateStatus(id, 'acknowledged')} onAction={id => updateStatus(id, 'actioned')} onDismiss={id => updateStatus(id, 'dismissed')} onDelete={deleteNote} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
