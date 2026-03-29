import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import {
  Shield,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MapPin,
  Navigation,
  Hospital,
  Ambulance,
  Heart,
  Activity,
  Clock,
  Phone,
  User,
  Bot,
  Cpu,
  Lock,
  Unlock,
  Send,
  RefreshCw,
  Eye,
  EyeOff,
  Zap,
  Radio,
  AlertOctagon,
  ChevronRight,
  ChevronDown,
  Save,
  Edit3,
  Loader2,
  Car,
  Users,
  Target,
  Siren,
  Power,
  PowerOff,
  MessageSquare,
  Brain,
  Database
} from 'lucide-react';

// ─── AGENT DEFINITIONS ────────────────────────────────────────────────────────
const AGENTS = {
  soro: {
    id: 'soro',
    name: 'SORO',
    role: 'Health Companion',
    description: 'The face, voice and heart of the system. Monitors health, coordinates care, speaks for those who cannot speak.',
    color: 'rgb(212, 175, 55)',
    glowColor: 'rgba(212, 175, 55, 0.6)',
    icon: Heart,
    emoji: '❤️',
    active: true
  },
  jayda: {
    id: 'jayda',
    name: 'Jayda',
    role: 'Infrastructure Guardian',
    description: 'Maintains the codebase with care and precision. Explains every change in plain English, tests before deploying, never acts without permission.',
    color: 'rgb(139, 92, 246)',
    glowColor: 'rgba(139, 92, 246, 0.6)',
    icon: Cpu,
    emoji: '⚡',
    active: false
  },
  koda: {
    id: 'koda',
    name: 'Koda',
    role: 'Security & Backup',
    description: 'Protects everything. Manages backups, security, and makes sure nothing is ever truly lost.',
    color: 'rgb(20, 184, 166)',
    glowColor: 'rgba(20, 184, 166, 0.6)',
    icon: Shield,
    emoji: '🛡️',
    active: false
  }
};

// ─── EMERGENCY SEVERITY COLOURS ───────────────────────────────────────────────
const severityConfig = {
  critical: { label: 'CRITICAL', color: 'rgb(220, 38, 38)', border: 'border-red-500', badge: 'bg-red-600' },
  high:     { label: 'HIGH',     color: 'rgb(251, 146, 60)', border: 'border-orange-500', badge: 'bg-orange-600' },
  medium:   { label: 'MEDIUM',   color: 'rgb(234, 179, 8)',  border: 'border-yellow-500', badge: 'bg-yellow-600' },
  low:      { label: 'LOW',      color: 'rgb(34, 197, 94)',  border: 'border-green-500', badge: 'bg-green-600' }
};

// ─── HELPER: time since ───────────────────────────────────────────────────────
function timeSince(dateStr) {
  const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}

// ─── COMPONENT: Agent Card ────────────────────────────────────────────────────
function AgentCard({ agent, selected, onClick }) {
  const Icon = agent.icon;
  return (
    <button
      onClick={onClick}
      className="w-full text-left p-4 rounded-xl border-2 transition-all duration-300"
      style={{
        background: selected
          ? `linear-gradient(135deg, rgba(15,23,42,0.98) 0%, rgba(30,41,59,0.98) 100%)`
          : 'rgba(15,23,42,0.6)',
        borderColor: selected ? agent.color : 'rgba(212,175,55,0.15)',
        boxShadow: selected ? `0 0 20px ${agent.glowColor}` : 'none'
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: `rgba(15,23,42,0.9)`,
            border: `2px solid ${agent.color}`,
            boxShadow: agent.active ? `0 0 12px ${agent.glowColor}` : 'none'
          }}
        >
          <Icon className="w-5 h-5" style={{ color: agent.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm" style={{ color: agent.color }}>{agent.name}</span>
            <span
              className="text-xs px-2 py-0.5 rounded-full"
              style={{
                background: agent.active ? 'rgba(34,197,94,0.2)' : 'rgba(100,116,139,0.3)',
                color: agent.active ? 'rgb(34,197,94)' : 'rgb(148,163,184)',
                border: `1px solid ${agent.active ? 'rgba(34,197,94,0.4)' : 'rgba(100,116,139,0.3)'}`
              }}
            >
              {agent.active ? '● Online' : '◌ Standby'}
            </span>
          </div>
          <p className="text-xs text-gray-400 truncate">{agent.role}</p>
        </div>
      </div>
    </button>
  );
}

// ─── COMPONENT: Override Modal ────────────────────────────────────────────────
function HumanOverrideModal({ override, onConfirm, onStop }) {
  if (!override) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.92)' }}>
      <div
        className="w-full max-w-lg rounded-2xl border-2 p-6"
        style={{
          background: 'linear-gradient(135deg, rgb(15,23,42) 0%, rgb(30,41,59) 100%)',
          borderColor: 'rgb(220,38,38)',
          boxShadow: '0 0 40px rgba(220,38,38,0.5)'
        }}
      >
        {/* Flashing header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-red-600 flex items-center justify-center animate-pulse">
            <AlertOctagon className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-red-400">⚠️ HUMAN APPROVAL REQUIRED</h2>
            <p className="text-sm text-gray-400">{override.agent} wants to take action</p>
          </div>
        </div>

        {/* What the agent wants to do */}
        <div className="mb-4 p-4 rounded-xl" style={{ background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)' }}>
          <p className="text-sm text-gray-300 mb-2 font-semibold">Proposed Action:</p>
          <p className="text-white font-bold">{override.action}</p>
        </div>

        {/* Why */}
        <div className="mb-4 p-4 rounded-xl" style={{ background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(212,175,55,0.2)' }}>
          <p className="text-sm text-gray-300 mb-2 font-semibold">Reason:</p>
          <p className="text-white">{override.reason}</p>
        </div>

        {/* Patient involved */}
        {override.patient && (
          <div className="mb-6 p-4 rounded-xl" style={{ background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(212,175,55,0.2)' }}>
            <p className="text-sm text-gray-300 mb-2 font-semibold">Patient:</p>
            <p className="text-white font-bold">{override.patient}</p>
            {override.patientDetails && <p className="text-gray-300 text-sm mt-1">{override.patientDetails}</p>}
          </div>
        )}

        {/* Confirm / Stop */}
        <div className="flex gap-4">
          <button
            onClick={onStop}
            className="flex-1 py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all"
            style={{
              background: 'rgb(10,14,39)',
              border: '2px solid rgba(220,38,38,0.6)',
              boxShadow: '0 0 15px rgba(220,38,38,0.3)'
            }}
          >
            <XCircle className="w-5 h-5 text-red-400" />
            <span className="text-red-400">STOP</span>
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all"
            style={{
              background: 'rgb(10,14,39)',
              border: '2px solid rgba(34,197,94,0.6)',
              boxShadow: '0 0 15px rgba(34,197,94,0.3)'
            }}
          >
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            <span className="text-green-400">CONFIRM</span>
          </button>
        </div>

        <p className="text-center text-xs text-gray-500 mt-4">
          This decision is logged in the audit trail regardless of choice.
        </p>
      </div>
    </div>
  );
}

// ─── COMPONENT: Emergency Card (list) ────────────────────────────────────────
function EmergencyCard({ emergency, selected, onClick }) {
  const severity = severityConfig[emergency.severity] || severityConfig.medium;
  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${selected ? severity.border : 'border-[rgba(212,175,55,0.15)]'}`}
      style={{
        background: selected
          ? 'linear-gradient(135deg, rgba(15,23,42,0.98) 0%, rgba(30,41,59,0.98) 100%)'
          : 'rgba(15,23,42,0.6)',
        boxShadow: selected ? `0 0 20px ${severity.color}40` : 'none'
      }}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-2 py-1 rounded-full text-white ${severity.badge}`}>
            {severity.label}
          </span>
          {selected && <ChevronRight className="w-4 h-4 text-yellow-400" />}
        </div>
        <span className="text-xs text-gray-400 flex-shrink-0">{timeSince(emergency.timestamp)}</span>
      </div>
      <p className="font-bold text-white text-sm mb-1">{emergency.patient_name || 'Unknown Patient'}</p>
      <p className="text-xs text-gray-300 mb-2">{emergency.event_type?.replace(/_/g, ' ').toUpperCase() || 'ALERT'}</p>
      <div className="flex items-center gap-3">
        {emergency.heart_rate && (
          <span className="text-xs flex items-center gap-1" style={{ color: 'rgb(212,175,55)' }}>
            <Heart className="w-3 h-3" />{emergency.heart_rate} bpm
          </span>
        )}
        {emergency.location && (
          <span className="text-xs flex items-center gap-1 text-gray-400">
            <MapPin className="w-3 h-3" />GPS
          </span>
        )}
        {!emergency.responded && (
          <span className="text-xs text-red-400 animate-pulse font-bold">● NEEDS RESPONSE</span>
        )}
      </div>
      {emergency.drive_time_mins != null && (
        <div className="mt-2 flex items-center gap-1 text-xs text-orange-400">
          <Car className="w-3 h-3" />
          {emergency.drive_time_mins} min to nearest hospital
        </div>
      )}
    </button>
  );
}

// ─── COMPONENT: Map Panel ─────────────────────────────────────────────────────
function MapPanel({ emergency }) {
  if (!emergency) return (
    <div className="flex items-center justify-center h-48 rounded-xl" style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(212,175,55,0.15)' }}>
      <div className="text-center">
        <MapPin className="w-8 h-8 text-gray-600 mx-auto mb-2" />
        <p className="text-gray-500 text-sm">Select an emergency to see location</p>
      </div>
    </div>
  );

  const loc = emergency.location;
  const hasCoords = loc && loc.includes(',');
  const [lat, lng] = hasCoords ? loc.split(',').map(s => s.trim()) : [null, null];

  if (!lat || !lng) return (
    <div className="flex items-center justify-center h-48 rounded-xl" style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(212,175,55,0.15)' }}>
      <div className="text-center">
        <MapPin className="w-8 h-8 text-orange-400 mx-auto mb-2" />
        <p className="text-gray-400 text-sm">Location not available for this emergency</p>
      </div>
    </div>
  );

  const mapUrl = `https://www.google.com/maps/embed/v1/place?key=AIzaSyD-placeholder&q=${lat},${lng}&zoom=14`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(212,175,55,0.3)' }}>
      {/* Map header */}
      <div className="p-3 flex items-center justify-between" style={{ background: 'rgba(15,23,42,0.9)' }}>
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4" style={{ color: 'rgb(212,175,55)' }} />
          <span className="text-sm font-semibold" style={{ color: 'rgb(212,175,55)' }}>
            Patient Location
          </span>
        </div>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs px-3 py-1 rounded-lg flex items-center gap-1"
          style={{ background: 'rgba(37,99,235,0.3)', color: 'rgb(147,197,253)', border: '1px solid rgba(37,99,235,0.4)' }}
        >
          <Navigation className="w-3 h-3" />
          Directions
        </a>
      </div>

      {/* Embedded map */}
      <div className="relative h-48" style={{ background: 'rgba(15,23,42,0.8)' }}>
        <iframe
          title="Patient Location"
          width="100%"
          height="100%"
          frameBorder="0"
          style={{ border: 0, filter: 'invert(0.85) hue-rotate(180deg)' }}
          src={`https://maps.google.com/maps?q=${lat},${lng}&z=14&output=embed`}
          allowFullScreen
        />
      </div>

      {/* Hospital info */}
      <div className="p-3 flex items-center justify-between" style={{ background: 'rgba(15,23,42,0.9)' }}>
        <div className="flex items-center gap-2">
          <Hospital className="w-4 h-4 text-green-400" />
          <span className="text-xs text-gray-300">
            {emergency.nearest_hospital || 'Calculating nearest hospital...'}
          </span>
        </div>
        {emergency.drive_time_mins != null && (
          <div className="flex items-center gap-1 text-xs font-bold text-orange-400">
            <Car className="w-3 h-3" />
            {emergency.drive_time_mins} min
          </div>
        )}
      </div>
    </div>
  );
}

// ─── COMPONENT: Agent Chat / Training Panel ───────────────────────────────────
function AgentPanel({ agent, messages, onSendMessage, inputMessage, setInputMessage, isSending, persona, onSavePersona, editingPersona, setEditingPersona }) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col gap-4">
      {/* Agent info */}
      <div
        className="p-4 rounded-xl"
        style={{
          background: 'linear-gradient(135deg, rgba(15,23,42,0.98) 0%, rgba(30,41,59,0.98) 100%)',
          border: `2px solid ${agent.color}`,
          boxShadow: `0 0 20px ${agent.glowColor}`
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(15,23,42,0.9)', border: `2px solid ${agent.color}` }}
          >
            <span className="text-2xl">{agent.emoji}</span>
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-lg" style={{ color: agent.color }}>{agent.name}</h3>
            <p className="text-sm text-gray-300 mb-1">{agent.role}</p>
            <p className="text-xs text-gray-400">{agent.description}</p>
          </div>
          <div
            className="text-xs px-3 py-1 rounded-full font-bold"
            style={{
              background: agent.active ? 'rgba(34,197,94,0.15)' : 'rgba(100,116,139,0.2)',
              color: agent.active ? 'rgb(34,197,94)' : 'rgb(148,163,184)',
              border: `1px solid ${agent.active ? 'rgba(34,197,94,0.4)' : 'rgba(100,116,139,0.3)'}`
            }}
          >
            {agent.active ? '● ONLINE' : '◌ STANDBY'}
          </div>
        </div>

        {!agent.active && (
          <div className="mt-3 p-3 rounded-lg" style={{ background: 'rgba(100,116,139,0.15)', border: '1px solid rgba(100,116,139,0.3)' }}>
            <p className="text-xs text-gray-400">
              ⏳ <strong style={{ color: 'rgb(148,163,184)' }}>{agent.name}</strong> is in standby mode.
              You can write their persona and training below — it will be saved and ready when the system comes fully online.
            </p>
          </div>
        )}
      </div>

      {/* Persona Editor */}
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(212,175,55,0.2)' }}>
        <div
          className="p-3 flex items-center justify-between cursor-pointer"
          style={{ background: 'rgba(15,23,42,0.9)' }}
          onClick={() => setEditingPersona(!editingPersona)}
        >
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4" style={{ color: 'rgb(212,175,55)' }} />
            <span className="text-sm font-semibold" style={{ color: 'rgb(212,175,55)' }}>
              Persona & Training
            </span>
          </div>
          {editingPersona ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
        </div>
        {editingPersona && (
          <div className="p-4" style={{ background: 'rgba(15,23,42,0.7)' }}>
            <textarea
              value={persona}
              onChange={e => onSavePersona(e.target.value)}
              rows={6}
              className="w-full text-sm rounded-lg p-3 resize-none"
              style={{
                background: 'rgba(15,23,42,0.9)',
                border: `1px solid ${agent.color}40`,
                color: 'white'
              }}
              placeholder={`Describe who ${agent.name} is, what they do, how they behave, what their rules are...`}
            />
            <p className="text-xs text-gray-500 mt-2">
              💾 Persona is saved automatically as you type. It persists in the database.
            </p>
          </div>
        )}
      </div>

      {/* Chat / Training Messages */}
      <div
        className="rounded-xl overflow-hidden flex flex-col"
        style={{ border: '1px solid rgba(212,175,55,0.15)', minHeight: '280px' }}
      >
        <div className="p-3 flex items-center gap-2" style={{ background: 'rgba(15,23,42,0.9)' }}>
          <MessageSquare className="w-4 h-4" style={{ color: agent.color }} />
          <span className="text-sm font-semibold" style={{ color: agent.color }}>
            {agent.active ? 'Live Chat' : 'Training Mode'}
          </span>
          {!agent.active && (
            <span className="text-xs text-gray-500 ml-auto">Messages saved for when agent comes online</span>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ background: 'rgba(10,14,39,0.8)', maxHeight: '240px' }}>
          {messages.length === 0 && (
            <div className="text-center py-8">
              <span className="text-3xl">{agent.emoji}</span>
              <p className="text-gray-500 text-sm mt-2">
                {agent.active
                  ? `${agent.name} is ready. Say hello.`
                  : `Start training ${agent.name}. Everything you write is saved.`}
              </p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'agent' && (
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-sm"
                  style={{ background: 'rgba(15,23,42,0.9)', border: `1px solid ${agent.color}` }}
                >
                  {agent.emoji}
                </div>
              )}
              <div
                className="max-w-[80%] rounded-2xl p-3 text-sm"
                style={{
                  background: msg.role === 'user'
                    ? 'rgba(37,99,235,0.3)'
                    : 'rgba(30,41,59,0.8)',
                  border: msg.role === 'user'
                    ? '1px solid rgba(37,99,235,0.4)'
                    : `1px solid ${agent.color}30`,
                  color: 'white'
                }}
              >
                {msg.content}
                <div className="text-xs text-gray-500 mt-1">{msg.timestamp}</div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 flex gap-2" style={{ background: 'rgba(15,23,42,0.9)', borderTop: '1px solid rgba(212,175,55,0.1)' }}>
          <Input
            value={inputMessage}
            onChange={e => setInputMessage(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && !isSending && onSendMessage()}
            placeholder={agent.active ? `Message ${agent.name}...` : `Train ${agent.name}...`}
            className="flex-1"
            style={{ background: 'rgba(15,23,42,0.9)', borderColor: `${agent.color}40`, color: 'white' }}
            disabled={isSending}
          />
          <button
            onClick={onSendMessage}
            disabled={!inputMessage.trim() || isSending}
            className="px-4 py-2 rounded-lg flex items-center gap-1 transition-all"
            style={{
              background: inputMessage.trim() ? 'rgba(37,99,235,0.3)' : 'rgba(30,41,59,0.5)',
              border: `1px solid ${inputMessage.trim() ? 'rgba(37,99,235,0.5)' : 'rgba(100,116,139,0.3)'}`,
              color: inputMessage.trim() ? 'white' : 'rgb(100,116,139)'
            }}
          >
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function CommandCentre() {
  // Agent state
  const [selectedAgent, setSelectedAgent] = useState('soro');
  const [agentMessages, setAgentMessages] = useState({ soro: [], jayda: [], koda: [] });
  const [agentPersonas, setAgentPersonas] = useState({ soro: '', jayda: '', koda: '' });
  const [agentInputs, setAgentInputs] = useState({ soro: '', jayda: '', koda: '' });
  const [isSending, setIsSending] = useState(false);
  const [editingPersona, setEditingPersona] = useState(false);

  // Emergency state
  const [emergencies, setEmergencies] = useState([]);
  const [selectedEmergency, setSelectedEmergency] = useState(null);
  const [emergenciesLoading, setEmergenciesLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Human override state
  const [pendingOverride, setPendingOverride] = useState(null);
  const [overrideLog, setOverrideLog] = useState([]);

  // System
  const [isLandscape, setIsLandscape] = useState(false);
  const [activeTab, setActiveTab] = useState('emergencies'); // for portrait: 'emergencies' | 'agents'
  const personaSaveTimer = useRef(null);

  // ── Detect orientation ─────────────────────────────────────────────────────
  useEffect(() => {
    const check = () => setIsLandscape(window.innerWidth > window.innerHeight && window.innerWidth > 600);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // ── Load emergencies ───────────────────────────────────────────────────────
  const loadEmergencies = async () => {
    try {
      const events = await base44.entities.BlackBoxEvent.list('-timestamp', 50);
      // Sort by drive_time_mins descending (furthest from hospital = highest priority)
      const sorted = [...events].sort((a, b) => {
        const aTime = a.drive_time_mins ?? 0;
        const bTime = b.drive_time_mins ?? 0;
        return bTime - aTime;
      });
      setEmergencies(sorted);
    } catch (err) {
      console.error('Error loading emergencies:', err);
    }
    setEmergenciesLoading(false);
  };

  useEffect(() => {
    loadEmergencies();
    const interval = autoRefresh ? setInterval(loadEmergencies, 5000) : null;
    return () => interval && clearInterval(interval);
  }, [autoRefresh]);

  // ── Load agent personas from DB ────────────────────────────────────────────
  useEffect(() => {
    const loadPersonas = async () => {
      try {
        const personas = await base44.entities.AgentPersona.list();
        const mapped = { soro: '', jayda: '', koda: '' };
        personas.forEach(p => {
          if (mapped.hasOwnProperty(p.agent_id)) mapped[p.agent_id] = p.persona_text || '';
        });
        setAgentPersonas(mapped);
      } catch (err) {
        console.log('AgentPersona entity not yet created - will be available after setup');
      }
    };
    loadPersonas();
  }, []);

  // ── Load conversation memory from DB ──────────────────────────────────────
  useEffect(() => {
    const loadMemory = async () => {
      try {
        const memories = await base44.entities.ConversationMemory.list('-timestamp', 100);
        const mapped = { soro: [], jayda: [], koda: [] };
        memories.forEach(m => {
          if (mapped.hasOwnProperty(m.agent_id)) {
            mapped[m.agent_id].push({
              role: m.role,
              content: m.content,
              timestamp: new Date(m.timestamp).toLocaleTimeString()
            });
          }
        });
        setAgentMessages(mapped);
      } catch (err) {
        console.log('ConversationMemory entity not yet created - will be available after setup');
      }
    };
    loadMemory();
  }, []);

  // ── Save persona (debounced) ───────────────────────────────────────────────
  const handlePersonaChange = (text) => {
    setAgentPersonas(prev => ({ ...prev, [selectedAgent]: text }));
    if (personaSaveTimer.current) clearTimeout(personaSaveTimer.current);
    personaSaveTimer.current = setTimeout(async () => {
      try {
        const existing = await base44.entities.AgentPersona.filter({ agent_id: selectedAgent });
        if (existing.length > 0) {
          await base44.entities.AgentPersona.update(existing[0].id, { persona_text: text, updated_at: new Date().toISOString() });
        } else {
          await base44.entities.AgentPersona.create({ agent_id: selectedAgent, persona_text: text, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
        }
      } catch (err) {
        console.log('Persona save pending - entity creation required');
      }
    }, 800);
  };

  // ── Send message to agent ──────────────────────────────────────────────────
  const handleSendMessage = async () => {
    const input = agentInputs[selectedAgent];
    if (!input.trim() || isSending) return;

    const agent = AGENTS[selectedAgent];
    const userMsg = { role: 'user', content: input, timestamp: new Date().toLocaleTimeString() };

    setAgentMessages(prev => ({ ...prev, [selectedAgent]: [...prev[selectedAgent], userMsg] }));
    setAgentInputs(prev => ({ ...prev, [selectedAgent]: '' }));
    setIsSending(true);

    // Save to ConversationMemory
    try {
      await base44.entities.ConversationMemory.create({
        agent_id: selectedAgent,
        role: 'user',
        content: input,
        priority: 'normal',
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      console.log('ConversationMemory save pending');
    }

    // If agent is active (SORO), call the LLM
    if (agent.active) {
      try {
        const history = agentMessages[selectedAgent].map(m => ({ role: m.role === 'agent' ? 'assistant' : 'user', content: m.content }));
        const { data } = await base44.functions.invoke('geminiHealthAssistant', {
          message: input,
          conversationHistory: history
        });

        const agentMsg = { role: 'agent', content: data.response || 'No response', timestamp: new Date().toLocaleTimeString() };
        setAgentMessages(prev => ({ ...prev, [selectedAgent]: [...prev[selectedAgent], agentMsg] }));

        try {
          await base44.entities.ConversationMemory.create({
            agent_id: selectedAgent,
            role: 'assistant',
            content: data.response || '',
            priority: 'normal',
            timestamp: new Date().toISOString()
          });
        } catch (err) {
          console.log('ConversationMemory save pending');
        }
      } catch (err) {
        const errMsg = { role: 'agent', content: 'Connection unavailable — message saved for when I come back online.', timestamp: new Date().toLocaleTimeString() };
        setAgentMessages(prev => ({ ...prev, [selectedAgent]: [...prev[selectedAgent], errMsg] }));
      }
    } else {
      // Standby agent - save training message, confirm receipt
      const standbyMsg = {
        role: 'agent',
        content: `Training received and saved. I'll carry this with me when I come online. — ${agent.name}`,
        timestamp: new Date().toLocaleTimeString()
      };
      setAgentMessages(prev => ({ ...prev, [selectedAgent]: [...prev[selectedAgent], standbyMsg] }));
    }

    setIsSending(false);
  };

  // ── Human override handlers ────────────────────────────────────────────────
  const handleOverrideConfirm = async () => {
    if (!pendingOverride) return;
    const entry = { ...pendingOverride, decision: 'CONFIRMED', decided_at: new Date().toISOString() };
    try {
      await base44.entities.HumanOverrideLog.create(entry);
    } catch (err) { console.log('HumanOverrideLog pending'); }
    setOverrideLog(prev => [entry, ...prev]);
    setPendingOverride(null);
  };

  const handleOverrideStop = async () => {
    if (!pendingOverride) return;
    const entry = { ...pendingOverride, decision: 'STOPPED', decided_at: new Date().toISOString() };
    try {
      await base44.entities.HumanOverrideLog.create(entry);
    } catch (err) { console.log('HumanOverrideLog pending'); }
    setOverrideLog(prev => [entry, ...prev]);
    setPendingOverride(null);
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  const currentAgent = AGENTS[selectedAgent];

  // PANEL: Emergency List
  const EmergencyListPanel = (
    <div className="flex flex-col gap-3 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Siren className="w-5 h-5 text-red-400" />
          <h2 className="font-bold" style={{ color: 'rgb(212,175,55)' }}>Active Emergencies</h2>
          {emergencies.length > 0 && (
            <span className="text-xs px-2 py-1 rounded-full bg-red-600 text-white font-bold animate-pulse">
              {emergencies.filter(e => !e.responded).length}
            </span>
          )}
        </div>
        <button
          onClick={() => { setAutoRefresh(!autoRefresh); loadEmergencies(); }}
          className="p-2 rounded-lg transition-all"
          style={{ background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(212,175,55,0.2)' }}
          title={autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF'}
        >
          <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'text-green-400 animate-spin' : 'text-gray-400'}`} style={{ animationDuration: '3s' }} />
        </button>
      </div>

      {/* Sort note */}
      <p className="text-xs text-gray-500 flex items-center gap-1">
        <Car className="w-3 h-3" />
        Sorted by distance to hospital — furthest first
      </p>

      {/* List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {emergenciesLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-yellow-400" />
          </div>
        ) : emergencies.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto mb-3" />
            <p className="text-green-400 font-semibold">All Clear</p>
            <p className="text-gray-500 text-sm mt-1">No active emergencies</p>
          </div>
        ) : (
          emergencies.map(emergency => (
            <EmergencyCard
              key={emergency.id}
              emergency={emergency}
              selected={selectedEmergency?.id === emergency.id}
              onClick={() => setSelectedEmergency(selectedEmergency?.id === emergency.id ? null : emergency)}
            />
          ))
        )}
      </div>
    </div>
  );

  // PANEL: Emergency Detail + Map
  const EmergencyDetailPanel = (
    <div className="flex flex-col gap-4 h-full">
      {!selectedEmergency ? (
        <div className="flex flex-col items-center justify-center h-full py-16">
          <Target className="w-12 h-12 text-gray-600 mb-4" />
          <p className="text-gray-500 text-sm">Select an emergency from the list</p>
          <p className="text-gray-600 text-xs mt-1">to see full details and location</p>
        </div>
      ) : (
        <>
          {/* Detail header */}
          <div className="flex items-center justify-between">
            <h2 className="font-bold" style={{ color: 'rgb(212,175,55)' }}>Emergency Detail</h2>
            <button onClick={() => setSelectedEmergency(null)} className="text-xs text-gray-400 hover:text-white">✕ Close</button>
          </div>

          {/* Patient info */}
          <div className="p-4 rounded-xl" style={{ background: 'linear-gradient(135deg, rgba(15,23,42,0.98) 0%, rgba(30,41,59,0.98) 100%)', border: '1px solid rgba(212,175,55,0.3)' }}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-900 flex items-center justify-center">
                  <User className="w-5 h-5 text-blue-300" />
                </div>
                <div>
                  <p className="font-bold text-white">{selectedEmergency.patient_name || 'Unknown Patient'}</p>
                  <p className="text-xs text-gray-400">{selectedEmergency.event_type?.replace(/_/g, ' ') || 'Emergency Event'}</p>
                </div>
              </div>
              <span className={`text-xs font-bold px-2 py-1 rounded-full text-white ${severityConfig[selectedEmergency.severity]?.badge || 'bg-gray-600'}`}>
                {severityConfig[selectedEmergency.severity]?.label || 'UNKNOWN'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              {selectedEmergency.heart_rate && (
                <div className="p-2 rounded-lg" style={{ background: 'rgba(30,41,59,0.8)' }}>
                  <p className="text-gray-400 mb-1">Heart Rate</p>
                  <p className="font-bold text-white flex items-center gap-1">
                    <Heart className="w-3 h-3 text-red-400" />
                    {selectedEmergency.heart_rate} bpm
                  </p>
                </div>
              )}
              {selectedEmergency.oxygen_saturation && (
                <div className="p-2 rounded-lg" style={{ background: 'rgba(30,41,59,0.8)' }}>
                  <p className="text-gray-400 mb-1">SpO2</p>
                  <p className="font-bold text-white">{selectedEmergency.oxygen_saturation}%</p>
                </div>
              )}
              <div className="p-2 rounded-lg" style={{ background: 'rgba(30,41,59,0.8)' }}>
                <p className="text-gray-400 mb-1">Time</p>
                <p className="font-bold text-white">{timeSince(selectedEmergency.timestamp)}</p>
              </div>
              <div className="p-2 rounded-lg" style={{ background: 'rgba(30,41,59,0.8)' }}>
                <p className="text-gray-400 mb-1">Status</p>
                <p className={`font-bold ${selectedEmergency.responded ? 'text-green-400' : 'text-red-400'}`}>
                  {selectedEmergency.responded ? '✓ Responded' : '● Needs Response'}
                </p>
              </div>
            </div>

            {selectedEmergency.notes && (
              <div className="mt-3 p-2 rounded-lg text-xs" style={{ background: 'rgba(30,41,59,0.8)' }}>
                <p className="text-gray-400 mb-1">Notes</p>
                <p className="text-white">{selectedEmergency.notes}</p>
              </div>
            )}
          </div>

          {/* Human Override Buttons */}
          <div className="p-4 rounded-xl" style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)' }}>
            <p className="text-xs text-gray-400 mb-3 flex items-center gap-1">
              <Shield className="w-3 h-3" />
              Human Override — You are always in control
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setPendingOverride({
                  agent: 'SORO',
                  action: 'Call 000 for ' + (selectedEmergency.patient_name || 'this patient'),
                  reason: selectedEmergency.notes || 'Emergency event detected',
                  patient: selectedEmergency.patient_name,
                  patientDetails: `${selectedEmergency.event_type?.replace(/_/g, ' ')} — ${timeSince(selectedEmergency.timestamp)}`,
                  timestamp: new Date().toISOString()
                })}
                className="py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
                style={{ background: 'rgba(220,38,38,0.2)', border: '2px solid rgba(220,38,38,0.5)', color: 'rgb(252,165,165)' }}
              >
                <Phone className="w-4 h-4" />
                Call 000
              </button>
              <button
                onClick={async () => {
                  try {
                    await base44.entities.BlackBoxEvent.update(selectedEmergency.id, { responded: true, responded_at: new Date().toISOString() });
                    loadEmergencies();
                    setSelectedEmergency(null);
                  } catch (err) { console.error(err); }
                }}
                className="py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
                style={{ background: 'rgba(34,197,94,0.15)', border: '2px solid rgba(34,197,94,0.4)', color: 'rgb(134,239,172)' }}
              >
                <CheckCircle2 className="w-4 h-4" />
                Mark Handled
              </button>
            </div>
          </div>

          {/* Map */}
          <MapPanel emergency={selectedEmergency} />
        </>
      )}
    </div>
  );

  // PANEL: Agent Selector + Panel
  const AgentSelectorPanel = (
    <div className="flex flex-col gap-4 h-full">
      {/* Agent selector */}
      <div>
        <h2 className="font-bold mb-3" style={{ color: 'rgb(212,175,55)' }}>Dream Team</h2>
        <div className="space-y-2">
          {Object.values(AGENTS).map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              selected={selectedAgent === agent.id}
              onClick={() => setSelectedAgent(agent.id)}
            />
          ))}
        </div>
      </div>

      {/* Selected agent panel */}
      <div className="flex-1 overflow-y-auto">
        <AgentPanel
          agent={currentAgent}
          messages={agentMessages[selectedAgent]}
          onSendMessage={handleSendMessage}
          inputMessage={agentInputs[selectedAgent]}
          setInputMessage={val => setAgentInputs(prev => ({ ...prev, [selectedAgent]: val }))}
          isSending={isSending}
          persona={agentPersonas[selectedAgent]}
          onSavePersona={handlePersonaChange}
          editingPersona={editingPersona}
          setEditingPersona={setEditingPersona}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen p-4" style={{ background: 'rgb(10,14,39)' }}>

      {/* Human Override Modal - always on top */}
      <HumanOverrideModal
        override={pendingOverride}
        onConfirm={handleOverrideConfirm}
        onStop={handleOverrideStop}
      />

      {/* Page Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" style={{ color: 'rgb(212,175,55)' }}>
            ⚡ Command Centre
          </h1>
          <p className="text-sm text-gray-400 mt-1">SORO Guardian — Admin Control Room</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" style={{ boxShadow: '0 0 8px rgba(34,197,94,0.8)' }} />
          <span className="text-xs text-green-400">System Active</span>
        </div>
      </div>

      {/* Override Log (if any) */}
      {overrideLog.length > 0 && (
        <div className="mb-4 p-3 rounded-xl" style={{ background: 'rgba(15,23,42,0.9)', border: '1px solid rgba(212,175,55,0.2)' }}>
          <p className="text-xs font-bold mb-2" style={{ color: 'rgb(212,175,55)' }}>Recent Override Decisions</p>
          <div className="space-y-1">
            {overrideLog.slice(0, 3).map((log, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <span className="text-gray-300">{log.action}</span>
                <span className={`font-bold ${log.decision === 'CONFIRMED' ? 'text-green-400' : 'text-red-400'}`}>
                  {log.decision}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LANDSCAPE / DESKTOP: 3-column layout */}
      {isLandscape ? (
        <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr 1fr', height: 'calc(100vh - 160px)' }}>
          {/* Col 1: Emergency List */}
          <div className="overflow-y-auto p-4 rounded-2xl" style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(212,175,55,0.2)' }}>
            {EmergencyListPanel}
          </div>
          {/* Col 2: Emergency Detail + Map */}
          <div className="overflow-y-auto p-4 rounded-2xl" style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(212,175,55,0.2)' }}>
            {EmergencyDetailPanel}
          </div>
          {/* Col 3: Agents */}
          <div className="overflow-y-auto p-4 rounded-2xl" style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(212,175,55,0.2)' }}>
            {AgentSelectorPanel}
          </div>
        </div>
      ) : (
        /* PORTRAIT / MOBILE: Tabbed layout */
        <div>
          {/* Tab switcher */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setActiveTab('emergencies')}
              className="flex-1 py-3 rounded-xl font-bold text-sm transition-all"
              style={{
                background: activeTab === 'emergencies' ? 'rgba(220,38,38,0.2)' : 'rgba(15,23,42,0.6)',
                border: `2px solid ${activeTab === 'emergencies' ? 'rgba(220,38,38,0.5)' : 'rgba(212,175,55,0.15)'}`,
                color: activeTab === 'emergencies' ? 'rgb(252,165,165)' : 'rgb(156,163,175)'
              }}
            >
              🚨 Emergencies
            </button>
            <button
              onClick={() => setActiveTab('agents')}
              className="flex-1 py-3 rounded-xl font-bold text-sm transition-all"
              style={{
                background: activeTab === 'agents' ? 'rgba(212,175,55,0.15)' : 'rgba(15,23,42,0.6)',
                border: `2px solid ${activeTab === 'agents' ? 'rgba(212,175,55,0.4)' : 'rgba(212,175,55,0.15)'}`,
                color: activeTab === 'agents' ? 'rgb(212,175,55)' : 'rgb(156,163,175)'
              }}
            >
              ⚡ Dream Team
            </button>
          </div>

          <div className="p-4 rounded-2xl" style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(212,175,55,0.2)' }}>
            {activeTab === 'emergencies' ? (
              <div className="space-y-4">
                {EmergencyListPanel}
                {selectedEmergency && (
                  <div className="border-t-2 pt-4" style={{ borderColor: 'rgba(212,175,55,0.2)' }}>
                    {EmergencyDetailPanel}
                  </div>
                )}
              </div>
            ) : (
              AgentSelectorPanel
            )}
          </div>
        </div>
      )}
    </div>
  );
}

