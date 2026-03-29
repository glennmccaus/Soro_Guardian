import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { FlaskConical, Upload, CheckCircle2, XCircle, Clock, Send, Copy, Check, RefreshCw, AlertTriangle, Zap, Archive, RotateCcw, ChevronRight, FileCode, Eye, Loader2, Plus, Trash2, Timer, TimerOff } from 'lucide-react';

const STAGES = [
  { key: 'inspection',         label: '1. Poohbah Reads',    color: 'rgb(167,139,250)' },
  { key: 'proposal_pending',   label: '2. Poohbah Reports',  color: 'rgb(251,191,36)' },
  { key: 'proposal_approved',  label: '3. Glenn Approves',   color: 'rgb(34,197,94)' },
  { key: 'sandbox',            label: '4. Sandbox & Test',   color: 'rgb(59,130,246)' },
  { key: 'review_pending',     label: '5. Glenn Reviews',    color: 'rgb(251,146,60)' },
  { key: 'snapshot_taken',     label: '6. Snapshot Taken',   color: 'rgb(34,197,94)' },
  { key: 'deployed',           label: '7. Deployed ✓',       color: 'rgb(212,175,55)' },
];

const STAGE_COLOR = Object.fromEntries(STAGES.map(s => [s.key, s.color]));

function StageBar({ current }) {
  const idx = STAGES.findIndex(s => s.key === current);
  return (
    <div className="flex items-center gap-1 flex-wrap mb-6">
      {STAGES.map((s, i) => {
        // Extract complex style logic into variables to simplify the JSX style prop
        const backgroundColor = i <= idx ? `${s.color}25` : 'rgba(15,23,42,0.6)';
        const borderColor = `1.5px solid ${i <= idx ? s.color : 'rgba(212,175,55,0.1)'}`;
        const textColor = i <= idx ? s.color : 'rgb(75,85,99)';

        return (
          <React.Fragment key={s.key}>
            <div
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
              style={{
                background: backgroundColor,
                border: borderColor,
                color: textColor
              }}
            >{s.label}</div>
            {i < STAGES.length - 1 && <ChevronRight className="w-3 h-3 text-gray-600 flex-shrink-0" />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="p-1.5 rounded-lg transition-all"
      style={{ background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(255,255,255,0.1)' }}
      title="Copy"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
    </button>
  );
}

function Section({ title, color = 'rgb(212,175,55)', children }) {
  return (
    <div className="rounded-xl overflow-hidden mb-4" style={{ border: `1px solid ${color}30` }}>
      <div className="px-4 py-2.5 flex items-center gap-2" style={{ background: `${color}15` }}>
        <span className="text-sm font-bold" style={{ color }}>{title}</span>
      </div>
      <div className="p-4" style={{ background: 'rgba(10,14,39,0.8)' }}>{children}</div>
    </div>
  );
}

function Textarea({ value, onChange, placeholder, rows = 5, readOnly = false }) {
  return (
    <textarea
      value={value || ''}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      readOnly={readOnly}
      className="w-full rounded-lg p-3 text-sm resize-y"
      style={{
        background: readOnly ? 'rgba(15,23,42,0.4)' : 'rgba(15,23,42,0.9)',
        border: '1px solid rgba(212,175,55,0.2)',
        color: 'white',
        opacity: readOnly ? 0.8 : 1
      }}
    />
  );
}

// ─── Session Card ─────────────────────────────────────────────────────────────
function SessionCard({ session, onClick, selected }) {
  const color = STAGE_COLOR[session.stage] || 'rgb(212,175,55)';
  return (
    <button
      onClick={onClick}
      className="w-full text-left p-4 rounded-xl border-2 transition-all mb-2"
      style={{
        background: selected ? 'rgba(15,23,42,0.95)' : 'rgba(15,23,42,0.5)',
        borderColor: selected ? color : 'rgba(212,175,55,0.1)',
        boxShadow: selected ? `0 0 15px ${color}30` : 'none'
      }}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <span className="font-bold text-sm text-white">{session.session_title}</span>
        <span className="text-xs px-2 py-0.5 rounded-full font-bold flex-shrink-0" style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}>
          {STAGES.find(s => s.key === session.stage)?.label || session.stage}
        </span>
      </div>
      <p className="text-xs text-gray-500">{new Date(session.created_date).toLocaleString()}</p>
      {session.reverted && <p className="text-xs text-red-400 mt-1">⚠️ Reverted</p>}
    </button>
  );
}

// ─── Session Timer ─────────────────────────────────────────────────────────────
const PRESET_DURATIONS = [
  { label: '30 min', minutes: 30 },
  { label: '1 hour', minutes: 60 },
  { label: '2 hours', minutes: 120 },
  { label: '3 hours', minutes: 180 },
];

function SessionTimer({ onExpire }) {
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [customMinutes, setCustomMinutes] = useState('');
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const intervalRef = useRef(null);

  const startTimer = () => {
    const mins = customMinutes ? parseInt(customMinutes) : durationMinutes;
    if (!mins || mins < 1) return;
    setSecondsLeft(mins * 60);
    setRunning(true);
  };

  const stopTimer = () => {
    clearInterval(intervalRef.current);
    setRunning(false);
    setSecondsLeft(null);
  };

  const extendTimer = (mins) => {
    setSecondsLeft(prev => (prev || 0) + mins * 60);
  };

  useEffect(() => {
    if (!running || secondsLeft === null) return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const fmt = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
      : `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
  };

  const pct = secondsLeft !== null ? (secondsLeft / (durationMinutes * 60)) * 100 : 100;
  const urgent = secondsLeft !== null && secondsLeft < 300; // last 5 min

  return (
    <div className="rounded-xl p-4 mb-4" style={{ background: 'rgba(15,23,42,0.8)', border: `1px solid ${urgent ? 'rgba(220,38,38,0.5)' : 'rgba(212,175,55,0.2)'}` }}>
      <div className="flex items-center gap-2 mb-3">
        <Timer className="w-4 h-4" style={{ color: urgent ? 'rgb(248,113,113)' : 'rgb(212,175,55)' }} />
        <span className="text-sm font-bold" style={{ color: urgent ? 'rgb(248,113,113)' : 'rgb(212,175,55)' }}>Session Timer</span>
        {running && secondsLeft !== null && (
          <span className="ml-auto text-xl font-mono font-bold" style={{ color: urgent ? 'rgb(248,113,113)' : 'rgb(134,239,172)' }}>{fmt(secondsLeft)}</span>
        )}
      </div>

      {!running ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {PRESET_DURATIONS.map(p => (
              <button key={p.minutes} onClick={() => { setDurationMinutes(p.minutes); setCustomMinutes(''); }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                style={{ background: durationMinutes === p.minutes && !customMinutes ? 'rgba(212,175,55,0.25)' : 'rgba(255,255,255,0.05)', border: `1px solid ${durationMinutes === p.minutes && !customMinutes ? 'rgba(212,175,55,0.5)' : 'rgba(255,255,255,0.1)'}`, color: durationMinutes === p.minutes && !customMinutes ? 'rgb(212,175,55)' : 'rgb(156,163,175)' }}>
                {p.label}
              </button>
            ))}
            <input
              type="number" min="1" max="480"
              value={customMinutes}
              onChange={e => setCustomMinutes(e.target.value)}
              placeholder="Custom min"
              className="px-2 py-1 rounded-lg text-xs w-24"
              style={{ background: 'rgba(15,23,42,0.9)', border: `1px solid ${customMinutes ? 'rgba(212,175,55,0.5)' : 'rgba(255,255,255,0.1)'}`, color: 'white' }}
            />
          </div>
          <button onClick={startTimer} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold"
            style={{ background: 'rgba(34,197,94,0.2)', border: '1px solid rgba(34,197,94,0.4)', color: 'rgb(134,239,172)' }}>
            <Timer className="w-4 h-4" /> Start Session Timer
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
            <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, background: urgent ? 'rgb(220,38,38)' : 'rgb(34,197,94)' }} />
          </div>
          {urgent && <p className="text-xs text-red-400 font-bold animate-pulse">⚠️ Session expiring soon — save your work</p>}
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => extendTimer(30)} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)', color: 'rgb(251,191,36)' }}>+30 min</button>
            <button onClick={() => extendTimer(60)} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)', color: 'rgb(251,191,36)' }}>+1 hr</button>
            <button onClick={stopTimer} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', color: 'rgb(252,165,165)' }}>
              <TimerOff className="w-3.5 h-3.5" /> End Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Workshop ─────────────────────────────────────────────────────────────
export default function PoohbahWorkshop() {
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [poohbahLoading, setPoohbahLoading] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [chatMsg, setChatMsg] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [fileContent, setFileContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [externalAiCheck, setExternalAiCheck] = useState('');
  const [approval1Notes, setApproval1Notes] = useState('');
  const [approval2Notes, setApproval2Notes] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const chatEndRef = useRef(null);
  const fileRef = useRef(null);
  const unsubRef = useRef(null);

  useEffect(() => { loadSessions(); }, []);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatHistory]);
  // Cleanup subscription on unmount
  useEffect(() => { return () => { if (unsubRef.current) unsubRef.current(); }; }, []);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.PoohbahWorkshopSession.list('-created_date', 50);
      setSessions(data);
      if (data.length > 0 && !selected) setSelected(data[0]);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const selectSession = (s) => {
    // Clean up previous subscription before switching
    if (unsubRef.current) { unsubRef.current(); unsubRef.current = null; }
    setSelected(s);
    setChatHistory([]);
    setConversation(null);
    setPoohbahLoading(false);
    setFileContent('');
    setFileName('');
    setExternalAiCheck(s.external_ai_check || '');
    setApproval1Notes(s.admin_approval_1_notes || '');
    setApproval2Notes(s.admin_approval_2_notes || '');
  };

  const updateSession = async (fields) => {
    if (!selected) return;
    setSaving(true);
    try {
      // Attempt the update directly via base44 API
      await base44.entities.PoohbahWorkshopSession.update(selected.id, fields);

      // CRUCIAL ADDITION: Re-fetch the updated session from the server to get its canonical state
      // This explicitly re-synchronizes the client with the server's official, indexed data.
      const reFetchedSession = await base44.entities.PoohbahWorkshopSession.get(selected.id);

      // Update local state with the re-fetched, canonical session data
      setSelected(reFetchedSession);
      setSessions(prev => prev.map(s => s.id === reFetchedSession.id ? reFetchedSession : s));
    } catch (error) {
      console.error("Error updating or re-fetching session:", error);
      // This error indicates a deeper issue, potentially with the 'get' or 'update' API call itself.
      // In a production environment, this would trigger an error message to the user.
    } finally {
      setSaving(false);
    }
    // No longer rely on the 'updated' return value, as we re-fetch directly.
    // If the update itself fails with a 404 from base44, the error will be caught above.
  };

  const createSession = async () => {
    if (!newSessionTitle.trim()) return;
    const s = await base44.entities.PoohbahWorkshopSession.create({
      session_title: newSessionTitle.trim(),
      stage: 'inspection'
    });
    setSessions(prev => [s, ...prev]);
    setSelected(s);
    setNewSessionTitle('');
    setShowNewForm(false);
    setChatHistory([]);
  };

  // Init Poohbah conversation — one per session, subscription cleaned up on session switch
  const initConversation = async () => {
    if (conversation) return conversation;
    const conv = await base44.agents.createConversation({
      agent_name: 'poohbah',
      metadata: { name: `Workshop: ${selected?.session_title}` }
    });
    setConversation(conv);
    // Clean up any existing subscription first
    if (unsubRef.current) { unsubRef.current(); }
    const unsub = base44.agents.subscribeToConversation(conv.id, (data) => {
      if (data?.messages) {
        setChatHistory(data.messages.map(m => ({ role: m.role, content: m.content, ts: m.created_date })));
        setPoohbahLoading(false);
      }
    });
    unsubRef.current = unsub;
    return conv;
  };

  const sendToPoohbah = async (msg) => {
    if (!msg.trim()) return;
    setPoohbahLoading(true);
    setChatMsg('');
    try {
      const conv = await initConversation();
      setChatHistory(prev => [...prev, { role: 'user', content: msg, ts: new Date() }]);
      await base44.agents.addMessage(conv, { role: 'user', content: msg });
    } catch (e) {
      setPoohbahLoading(false);
      setChatHistory(prev => [...prev, { role: 'assistant', content: `Error: ${e.message}`, ts: new Date() }]);
    }
  };

  const MAX_FILE_CHARS = 12000; // safe context window limit per message

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setFileContent(text);

    // Add to session file list
    const currentFiles = selected?.files_inspected || [];
    if (!currentFiles.includes(file.name)) {
      await updateSession({ files_inspected: [...currentFiles, file.name] });
    }

    if (text.length <= MAX_FILE_CHARS) {
      // Small file — send in one message as usual
      const prompt = `Inspect this file fully.\n\nFile: ${file.name}\n\n\`\`\`\n${text}\n\`\`\`\n\nReport ALL errors, bugs, inefficiencies, and improvement opportunities. Number each finding. Do NOT fix anything yet.`;
      await sendToPoohbah(prompt);
    } else {
      // Large file — send a summary request instead of the raw content
      // This avoids blowing the context ceiling
      const preview = text.slice(0, 3000);
      const lineCount = text.split('\n').length;
      const charCount = text.length;
      const prompt = `I have a large file for your inspection.\n\nFile: ${file.name}\nSize: ${lineCount} lines, ${charCount} characters\n\nHere is the first 3000 characters as a preview:\n\`\`\`\n${preview}\n\`\`\`\n\nThis file is too large to send in one message (${charCount} chars). I will paste sections for you to inspect one at a time. Please acknowledge you're ready and I will send Part 1.`;
      await sendToPoohbah(prompt);
      setFileContent(text); // store full content so user can paste sections manually
    }

    e.target.value = '';
  };

  // Allow user to send a named section of the file to Poohbah
  const sendFileSection = async (partNum, start, end) => {
    const section = fileContent.slice(start, end);
    const prompt = `Part ${partNum} of ${fileName} (chars ${start}–${end}):\n\`\`\`\n${section}\n\`\`\`\nPlease inspect this section and add to your findings.`;
    await sendToPoohbah(prompt);
  };

  const askPoohbahToPropose = async () => {
    await sendToPoohbah(`Based on your inspection, please now write your PLAIN LANGUAGE REPORT for Glenn.

Glenn cannot code — speak to him as an intelligent person who deserves a full explanation, not as a developer.

For each finding, clearly state:
1. WHAT is wrong or what could be better — in plain English
2. WHY it matters — what is it breaking, slowing down, or putting at risk for the app or for patients
3. HOW you propose to fix it — describe it clearly without jargon
4. WHAT BENEFIT it will bring — how will the app or Glenn's patients be better off

Number each finding. Be thorough. Be honest. End with:
"Glenn — do you approve me to proceed to sandbox and build these fixes?"

Do NOT fix anything yet. Wait for Glenn's explicit approval.`);
    await updateSession({ stage: 'proposal_pending' });
  };

  const approveProposal = async () => {
    const lastResponse = chatHistory.filter(m => m.role === 'assistant').slice(-1)[0]?.content || '';
    await updateSession({
      stage: 'proposal_approved',
      proposed_fixes: lastResponse,
      admin_approval_1: true,
      admin_approval_1_notes: approval1Notes
    });
    await sendToPoohbah(`✅ APPROVED — Glenn has given first approval. You may now enter sandbox mode.

Glenn's notes: ${approval1Notes || 'Proceed exactly as proposed.'}

Instructions for sandbox:
- Write every complete fixed file — no partial snippets, no pseudocode
- Test everything. Try to break it deliberately.
- Document every single change: what changed, why, and what it now does differently
- Prepare a before/after comparison Glenn can read
- When done, come back and report. Do NOT deploy until Glenn gives final approval.`);
    await updateSession({ stage: 'sandbox' });
  };

  const rejectProposal = async () => {
    await updateSession({ stage: 'rejected', admin_approval_1: false, admin_approval_1_notes: approval1Notes });
    await sendToPoohbah(`❌ NOT APPROVED. Glenn has reviewed your report and is not approving this at this time.

Glenn's reasoning: ${approval1Notes || 'Changes are not needed right now.'}

Please acknowledge, stand down, and await further instructions.`);
  };

  const askPoohbahToShowSandboxResult = async () => {
    await sendToPoohbah(`Poohbah — please present your complete sandbox results to Glenn now.

Remember: Glenn cannot code. Explain everything in plain language.

Your report must include:
1. Every change you made — described in plain English
2. A clear before/after for each change
3. Your test results — what you tested, what happened, did anything break
4. If anything is complex or technical, say so explicitly and recommend Glenn checks with another developer or AI
5. Confirm you are ready for Glenn's final review

End with: "Glenn — I am ready for your final approval to deploy with a timestamp. If you want a second opinion on anything, please get it before we proceed."

Do NOT deploy until Glenn gives final approval.`);
    await updateSession({ stage: 'review_pending' });
  };

  const approveForDeployment = async () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const deployId = `DEPLOY-${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const snapshotTs = now.toISOString();
    const sandboxOutput = chatHistory.filter(m => m.role === 'assistant').slice(-1)[0]?.content || '';
    await updateSession({
      stage: 'snapshot_taken',
      sandbox_output: sandboxOutput,
      admin_approval_2: true,
      admin_approval_2_notes: approval2Notes,
      external_ai_check: externalAiCheck,
      snapshot_id: deployId,
      snapshot_timestamp: snapshotTs,
      snapshot_content: fileContent
    });
    await sendToPoohbah(`✅ FINAL APPROVAL GRANTED by Glenn.

DEPLOYMENT TIMESTAMP: ${deployId}
Deployed at: ${now.toLocaleString()}

${externalAiCheck ? `External AI/Human review notes: ${externalAiCheck}` : ''}
Glenn's final notes: ${approval2Notes || 'Proceed as presented.'}

You are now cleared to deploy. This timestamp — ${deployId} — is the rollback anchor. If anything breaks, Glenn will say "revert to ${deployId}" and you will immediately restore the pre-deployment state.

Please:
1. Confirm deployment is complete
2. List exactly what was changed and where
3. Confirm you are monitoring for any unexpected side effects`);
    await updateSession({ stage: 'deployed', deployed_at: snapshotTs });
  };

  const rejectSandbox = async () => {
    await updateSession({ stage: 'rejected', admin_approval_2: false, admin_approval_2_notes: approval2Notes });
    await sendToPoohbah(`❌ FINAL APPROVAL DENIED. Glenn has not approved this for deployment.

Reason: ${approval2Notes || 'Not satisfied with the result — further work needed.'}

Stand down. Do not deploy. Await Glenn's instructions on how to proceed.`);
  };

  const revertSession = async () => {
    if (!selected?.snapshot_content) {
      alert('No snapshot content saved for this session — cannot revert.');
      return;
    }
    if (!confirm('Trigger a revert? This will instruct Poohbah to roll back all changes from this session.')) return;
    await updateSession({ reverted: true, reverted_at: new Date().toISOString() });
    await sendToPoohbah(`🔴 REVERT TRIGGERED by Glenn.

Session: ${selected.session_title}
Deployment ID: ${selected.snapshot_id}
Originally deployed at: ${selected.snapshot_timestamp}

Glenn is reverting this deployment. Roll back ALL changes made in this session immediately. Restore every file to its pre-deployment state. Confirm when complete and list exactly what was restored.`);
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'rgb(10,14,39)' }}>
      <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
    </div>
  );

  return (
    <div className="min-h-screen p-4" style={{ background: 'rgb(10,14,39)' }}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(167,139,250,0.2)', border: '2px solid rgb(167,139,250)' }}>
            <FlaskConical className="w-5 h-5" style={{ color: 'rgb(167,139,250)' }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'rgb(167,139,250)' }}>Poohbah's Workshop</h1>
            <p className="text-xs text-gray-400">Inspect → Propose → Approve → Sandbox → Review → Snapshot → Deploy</p>
          </div>
        </div>
        <button
          onClick={() => setShowNewForm(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm"
          style={{ background: 'rgba(167,139,250,0.2)', border: '1px solid rgba(167,139,250,0.4)', color: 'rgb(167,139,250)' }}
        >
          <Plus className="w-4 h-4" /> New Session
        </button>
      </div>

      {/* Session Expired Banner */}
      {sessionExpired && (
        <div className="mb-4 p-4 rounded-xl flex items-center justify-between" style={{ background: 'rgba(220,38,38,0.15)', border: '2px solid rgba(220,38,38,0.5)' }}>
          <div className="flex items-center gap-2">
            <TimerOff className="w-5 h-5 text-red-400" />
            <span className="text-sm font-bold text-red-300">⏰ Session timer has expired. Poohbah should stop all work and await your instruction to extend or end.</span>
          </div>
          <button onClick={() => setSessionExpired(false)} className="text-xs text-red-400 hover:text-red-300 px-3 py-1 rounded-lg" style={{ border: '1px solid rgba(220,38,38,0.3)' }}>Dismiss</button>
        </div>
      )}

      {/* New Session Form */}
      {showNewForm && (
        <div className="mb-4 p-4 rounded-xl" style={{ background: 'rgba(15,23,42,0.9)', border: '1px solid rgba(167,139,250,0.4)' }}>
          <p className="text-sm font-bold text-purple-300 mb-3">New Workshop Session</p>
          <input
            value={newSessionTitle}
            onChange={e => setNewSessionTitle(e.target.value)}
            placeholder="What will Poohbah inspect? e.g. 'MedicationLogger bug audit' or 'Dashboard performance review'"
            className="w-full px-3 py-2 rounded-lg text-sm mb-3"
            style={{ background: 'rgba(10,14,39,0.9)', border: '1px solid rgba(167,139,250,0.3)', color: 'white' }}
            onKeyPress={e => e.key === 'Enter' && createSession()}
            autoFocus
          />
          <div className="flex gap-2">
            <button onClick={createSession} className="px-4 py-2 rounded-lg text-sm font-bold" style={{ background: 'rgba(167,139,250,0.3)', border: '1px solid rgba(167,139,250,0.5)', color: 'rgb(167,139,250)' }}>
              Create Session
            </button>
            <button onClick={() => setShowNewForm(false)} className="px-4 py-2 rounded-lg text-sm text-gray-400">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-4" style={{ gridTemplateColumns: 'minmax(260px,1fr) 2fr' }}>
        {/* LEFT: Session List */}
        <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">Sessions</p>
          {sessions.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">No sessions yet.<br />Create one to start.</div>
          ) : (
            sessions.map(s => (
              <SessionCard key={s.id} session={s} selected={selected?.id === s.id} onClick={() => selectSession(s)} />
            ))
          )}
        </div>

        {/* RIGHT: Session Detail */}
        {selected ? (
          <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-white">{selected.session_title}</h2>
              {saving && <span className="text-xs text-gray-400 animate-pulse">Saving...</span>}
              {selected.stage === 'deployed' && !selected.reverted && (
                <button onClick={revertSession} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', color: 'rgb(252,165,165)' }}>
                  <RotateCcw className="w-3.5 h-3.5" /> Revert
                </button>
              )}
            </div>

            <SessionTimer onExpire={() => {
              setSessionExpired(true);
              sendToPoohbah('⏰ SESSION TIMER EXPIRED. Please stop all current work immediately, summarise exactly where you are in the workflow, and await my instruction to extend the session or end it.');
            }} />

            <StageBar current={selected.stage} />

            {/* STAGE: INSPECTION */}
            <Section title="📂 Step 1 — Poohbah Reads the File" color="rgb(167,139,250)">
              <p className="text-xs text-gray-400 mb-3">Upload any file — code, config, agent persona, system file. Poohbah will read it completely and report everything he finds wrong or improvable. He will NOT fix anything yet — he only reads and reports.</p>
              <div className="flex gap-2 mb-3">
                <input ref={fileRef} type="file" className="hidden" onChange={handleFileUpload} accept=".js,.jsx,.json,.ts,.tsx,.css,.txt,.md,.csv,.png,.jpg,.jpeg,.pdf" />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold"
                  style={{ background: 'rgba(167,139,250,0.2)', border: '1px solid rgba(167,139,250,0.4)', color: 'rgb(167,139,250)' }}
                >
                  <Upload className="w-4 h-4" /> Upload File for Poohbah
                </button>
                {fileName && <span className="flex items-center gap-1 text-xs text-green-400"><FileCode className="w-3.5 h-3.5" />{fileName}</span>}
              </div>
              {/* Large file chunking controls */}
              {fileContent.length > MAX_FILE_CHARS && (
                <div className="mb-3 p-3 rounded-lg" style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.3)' }}>
                  <p className="text-xs text-yellow-400 font-bold mb-2">⚠️ Large file ({fileContent.length} chars) — send in sections to avoid context overflow:</p>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: Math.ceil(fileContent.length / MAX_FILE_CHARS) }, (_, i) => (
                      <button
                        key={i}
                        onClick={() => sendFileSection(i + 1, i * MAX_FILE_CHARS, (i + 1) * MAX_FILE_CHARS)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold"
                        style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.4)', color: 'rgb(251,191,36)' }}
                      >
                        Send Part {i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {selected.files_inspected?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {selected.files_inspected.map((f, i) => (
                    <span key={i} className="text-xs px-2 py-1 rounded-lg" style={{ background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.2)', color: 'rgb(167,139,250)' }}>
                      📄 {f}
                    </span>
                  ))}
                </div>
              )}
              {['inspection', 'proposal_pending'].includes(selected.stage) && (
                <button
                  onClick={askPoohbahToPropose}
                  disabled={chatHistory.filter(m => m.role === 'assistant').length === 0}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-40 mt-2"
                  style={{ background: 'rgba(251,191,36,0.2)', border: '1px solid rgba(251,191,36,0.4)', color: 'rgb(251,191,36)' }}
                >
                  <ChevronRight className="w-4 h-4" /> Ask Poohbah to Write His Plain-Language Report
                </button>
              )}
            </Section>

            {/* STAGE: PROPOSAL APPROVAL */}
            {['proposal_pending', 'proposal_approved', 'sandbox', 'review_pending', 'snapshot_taken', 'deployed', 'rejected'].includes(selected.stage) && (
              <Section title="✅ Step 2 — Glenn's First Approval" color="rgb(251,191,36)">
                <p className="text-xs text-gray-400 mb-3">Poohbah has reported what he found — in plain language. Read his report in the chat below. If you want a second opinion from another AI or developer, do that now. When you are ready, Approve or Reject.</p>
                {selected.admin_approval_1 ? (
                  <div className="flex items-center gap-2 text-sm text-green-400 mb-2"><CheckCircle2 className="w-4 h-4" /> Proposal Approved</div>
                ) : selected.stage === 'rejected' ? (
                  <div className="flex items-center gap-2 text-sm text-red-400 mb-2"><XCircle className="w-4 h-4" /> Proposal Rejected</div>
                ) : (
                  <>
                    <Textarea
                      value={approval1Notes}
                      onChange={e => setApproval1Notes(e.target.value)}
                      placeholder="Your notes or conditions on the proposal (optional)..."
                      rows={2}
                    />
                    <div className="flex gap-2 mt-2">
                      <button onClick={approveProposal} className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-bold" style={{ background: 'rgba(34,197,94,0.2)', border: '1px solid rgba(34,197,94,0.4)', color: 'rgb(134,239,172)' }}>
                        <CheckCircle2 className="w-4 h-4" /> Approve — Go to Sandbox
                      </button>
                      <button onClick={rejectProposal} className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-bold" style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', color: 'rgb(252,165,165)' }}>
                        <XCircle className="w-4 h-4" /> Reject
                      </button>
                    </div>
                  </>
                )}
                {selected.admin_approval_1_notes && <p className="text-xs text-gray-400 mt-2 italic">Notes: {selected.admin_approval_1_notes}</p>}
              </Section>
            )}

            {/* STAGE: SANDBOX */}
            {['sandbox', 'review_pending', 'snapshot_taken', 'deployed'].includes(selected.stage) && (
              <Section title="🔬 Step 3 — Poohbah Builds & Tests in Sandbox" color="rgb(59,130,246)">
                <p className="text-xs text-gray-400 mb-3">Poohbah is building the fixes and testing them thoroughly. He is NOT touching anything live. When he is ready, ask him to present his results in plain language.</p>
                {selected.stage === 'sandbox' && (
                  <button onClick={askPoohbahToShowSandboxResult} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold" style={{ background: 'rgba(251,146,60,0.2)', border: '1px solid rgba(251,146,60,0.4)', color: 'rgb(251,146,60)' }}>
                    <Eye className="w-4 h-4" /> Ask Poohbah to Present His Results
                  </button>
                )}
                {selected.sandbox_output && (
                  <div className="mt-3">
                    <p className="text-xs text-gray-400 mb-1">Sandbox output (saved):</p>
                    <div className="relative">
                      <Textarea value={selected.sandbox_output} readOnly rows={4} />
                    </div>
                  </div>
                )}
              </Section>
            )}

            {/* STAGE: REVIEW + EXTERNAL AI CHECK */}
            {['review_pending', 'snapshot_taken', 'deployed'].includes(selected.stage) && (
              <Section title="🔍 Step 4 — Glenn's Final Review + Optional Second Opinion" color="rgb(251,146,60)">
                <p className="text-xs text-gray-400 mb-3">Poohbah has presented his results. Read everything carefully. If it feels technical or uncertain, paste the output into another AI (ChatGPT, Claude) or ask a developer to review it. Only approve when you are satisfied.</p>
                <div className="mb-3">
                  <label className="text-xs text-gray-400 block mb-1">Second opinion notes — paste feedback from another AI or developer here (optional but recommended for complex changes):</label>
                  <Textarea
                    value={externalAiCheck}
                    onChange={e => setExternalAiCheck(e.target.value)}
                    placeholder="Paste feedback from ChatGPT, Claude, or a developer here..."
                    rows={3}
                  />
                </div>
                {selected.admin_approval_2 ? (
                  <div className="flex items-center gap-2 text-sm text-green-400"><CheckCircle2 className="w-4 h-4" /> Final approval granted — deployment timestamped</div>
                ) : (
                  <>
                    <div className="mb-3">
                      <label className="text-xs text-gray-400 block mb-1">Your final notes before deployment:</label>
                      <Textarea value={approval2Notes} onChange={e => setApproval2Notes(e.target.value)} placeholder="Any final instructions or notes for the deployment record..." rows={2} />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={approveForDeployment} className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-bold" style={{ background: 'rgba(34,197,94,0.2)', border: '1px solid rgba(34,197,94,0.4)', color: 'rgb(134,239,172)' }}>
                        <Archive className="w-4 h-4" /> Approve — Timestamp & Deploy
                      </button>
                      <button onClick={rejectSandbox} className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-bold" style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', color: 'rgb(252,165,165)' }}>
                        <XCircle className="w-4 h-4" /> Reject — Send Back
                      </button>
                    </div>
                  </>
                )}
              </Section>
            )}

            {/* DEPLOYED */}
            {selected.stage === 'deployed' && (
              <Section title="🚀 Deployed — Timestamped & Locked" color="rgb(212,175,55)">
                <div className="flex items-center gap-2 text-green-400 mb-3">
                  <Zap className="w-4 h-4" />
                  <span className="font-bold">Deployed at {selected.deployed_at ? new Date(selected.deployed_at).toLocaleString() : 'N/A'}</span>
                </div>
                <div className="p-3 rounded-lg mb-3" style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.3)' }}>
                  <p className="text-xs text-gray-400 mb-1">Deployment ID (rollback anchor):</p>
                  <p className="text-yellow-400 font-mono font-bold text-sm">{selected.snapshot_id}</p>
                  <p className="text-xs text-gray-500 mt-2">To revert: Tell Glenn to click the Revert button above, or say "revert to {selected.snapshot_id}" to Poohbah in chat.</p>
                </div>
                {selected.reverted && (
                  <div className="flex items-center gap-2 text-red-400 text-xs">
                    <RotateCcw className="w-3.5 h-3.5" /> Reverted at {selected.reverted_at ? new Date(selected.reverted_at).toLocaleString() : 'N/A'}
                  </div>
                )}
              </Section>
            )}

            {/* CHAT WITH POOHBAH */}
            <Section title="💬 Chat with Poohbah" color="rgb(167,139,250)">
              <div className="space-y-3 mb-3 overflow-y-auto" style={{ maxHeight: '400px' }}>
                {chatHistory.length === 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    <FlaskConical className="w-8 h-8 mx-auto mb-2 text-purple-800" />
                    Upload a file or send a message to begin.
                  </div>
                )}
                {chatHistory.map((m, i) => (
                  <div key={i} className={`flex gap-2 group ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {m.role === 'assistant' && (
                      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-sm" style={{ background: 'rgba(167,139,250,0.2)' }}>🧪</div>
                    )}
                    <div className="max-w-[85%] relative">
                      <div className="rounded-2xl p-3 text-sm whitespace-pre-wrap leading-relaxed"
                        style={m.role === 'user'
                          ? { background: 'rgba(37,99,235,0.2)', color: 'white', border: '1px solid rgba(37,99,235,0.3)' }
                          : { background: 'rgba(167,139,250,0.08)', color: 'rgba(255,255,255,0.92)', border: '1px solid rgba(167,139,250,0.15)' }
                        }
                      >{m.content}</div>
                      <div className="absolute top-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ [m.role === 'user' ? 'left' : 'right']: '-30px' }}>
                        <CopyBtn text={m.content} />
                      </div>
                    </div>
                    {m.role === 'user' && (
                      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-xs" style={{ background: 'rgba(255,255,255,0.1)' }}>👤</div>
                    )}
                  </div>
                ))}
                {poohbahLoading && (
                  <div className="flex gap-2 justify-start">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-sm" style={{ background: 'rgba(167,139,250,0.2)' }}>🧪</div>
                    <div className="rounded-2xl p-3" style={{ background: 'rgba(167,139,250,0.08)' }}>
                      <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="flex gap-2">
                <input
                  value={chatMsg}
                  onChange={e => setChatMsg(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && sendToPoohbah(chatMsg)}
                  placeholder="Ask Poohbah anything, or give instructions..."
                  className="flex-1 px-3 py-2 rounded-xl text-sm"
                  style={{ background: 'rgba(15,23,42,0.9)', border: '1px solid rgba(167,139,250,0.25)', color: 'white' }}
                  disabled={poohbahLoading}
                />
                <button
                  onClick={() => sendToPoohbah(chatMsg)}
                  disabled={!chatMsg.trim() || poohbahLoading}
                  className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-40"
                  style={{ background: 'rgba(167,139,250,0.2)', border: '1px solid rgba(167,139,250,0.4)' }}
                >
                  <Send className="w-4 h-4 text-purple-300" />
                </button>
              </div>
            </Section>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-500 text-sm">
            Select or create a session to begin
          </div>
        )}
      </div>
    </div>
  );
}
