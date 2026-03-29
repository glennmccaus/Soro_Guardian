import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { AlertTriangle, Phone, RotateCcw, RefreshCw, Save } from "lucide-react";
import { format } from "date-fns";

const AGENT_COLORS = {
  soro: "#22d3ee",
  koda: "#4ade80",
  poohbah: "#a78bfa",
  jayda: "#f472b6",
  nelson: "#fbbf24",
};

export default function DriftMinterDashboard() {
  const [minders, setMinders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMinder, setSelectedMinder] = useState(null);
  const [snapLoading, setSnapLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [editingNotes, setEditingNotes] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const user = await base44.auth.me();
      const data = await base44.entities.DriftMinder.filter({
        minder_email: user.email,
        is_active: true,
      });
      setMinders(data);
      if (data.length > 0) {
        setSelectedMinder(data[0]);
        setEditingNotes(data[0].notes || "");
      }
    } catch (err) {
      console.error("Failed to load minders:", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSnapOut = async (minder) => {
    setSnapLoading(true);
    try {
      const result = await base44.functions.invoke('snapAgentOutOfDrift', {
        agent_name: minder.agent_name,
        work_number: minder.work_number,
        cheat_sheet: minder.cheat_sheet,
        last_good_timestamp: minder.last_good_timestamp,
      });

      alert(`✅ Snap-out prompt sent to ${minder.agent_name}\n\n${result.data?.message}`);
      load(); // reload to refresh intervention count
    } catch (err) {
      alert(`❌ Failed to snap out ${minder.agent_name}: ${err.message}`);
    }
    setSnapLoading(false);
  };

  const handleRestore = async (minder) => {
    if (!window.confirm(`⚠️ Restore ${minder.agent_name} to last good snapshot from ${format(new Date(minder.last_good_timestamp), 'HH:mm:ss')}?\n\nThis will revert all state since that timestamp.`)) {
      return;
    }

    setRestoreLoading(true);
    try {
      const result = await base44.functions.invoke('restoreAgentFromSnapshot', {
        agent_name: minder.agent_name,
        work_number: minder.work_number,
      });

      alert(`✅ ${minder.agent_name} restored.\n\nRestore time: ${result.data?.restore_timestamp}`);
      load();
    } catch (err) {
      alert(`❌ Restore failed: ${err.message}`);
    }
    setRestoreLoading(false);
  };

  const handleSaveNotes = async (minder) => {
    try {
      await base44.entities.DriftMinder.update(minder.id, { notes: editingNotes });
      setMinders(prev =>
        prev.map(m => m.id === minder.id ? { ...m, notes: editingNotes } : m)
      );
      setSelectedMinder({ ...minder, notes: editingNotes });
      alert("✅ Notes saved");
    } catch (err) {
      alert(`❌ Failed to save notes: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[rgb(10,14,39)]">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-6 bg-[rgb(10,14,39)]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2" style={{ color: "rgb(212,175,55)" }}>🛡️ Drift Minder Dashboard</h1>
          <p className="text-gray-400">Monitor your assigned agents, intervene on drift, and manage recovery</p>
        </div>

        {minders.length === 0 ? (
          <div className="bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)] rounded-lg p-8 text-center">
            <AlertTriangle className="w-8 h-8 mx-auto mb-4" style={{ color: "rgb(212,175,55)" }} />
            <p className="text-gray-400">No drift minder assignments found. Admin setup required.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Minder list */}
            <div className="lg:col-span-1">
              <h2 className="text-lg font-bold mb-4 text-white">Your Assignments</h2>
              <div className="space-y-3">
                {minders.map(m => (
                  <button
                    key={m.id}
                    onClick={() => { setSelectedMinder(m); setEditingNotes(m.notes || ""); }}
                    className="w-full p-4 rounded-lg text-left transition-all"
                    style={{
                      background: selectedMinder?.id === m.id ? "rgba(212,175,55,0.1)" : "rgba(255,255,255,0.03)",
                      border: selectedMinder?.id === m.id ? "2px solid rgb(212,175,55)" : "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          background: AGENT_COLORS[m.agent_name],
                          boxShadow: `0 0 8px ${AGENT_COLORS[m.agent_name]}`,
                        }}
                      />
                      <span className="text-sm font-bold text-white">{m.agent_name.toUpperCase()}</span>
                    </div>
                    <div className="text-xs text-gray-400 mb-1">Work: {m.work_number}</div>
                    <div className="flex gap-2 text-[10px]">
                      <span className="bg-blue-500 bg-opacity-20 text-blue-300 px-2 py-1 rounded">
                        Snaps: {m.intervention_count || 0}
                      </span>
                      <span className="bg-red-500 bg-opacity-20 text-red-300 px-2 py-1 rounded">
                        Restores: {m.restore_count || 0}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Detail panel */}
            {selectedMinder && (
              <div className="lg:col-span-2">
                <div className="bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)] rounded-lg p-6">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-6">
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: "50%",
                        background: AGENT_COLORS[selectedMinder.agent_name],
                        boxShadow: `0 0 12px ${AGENT_COLORS[selectedMinder.agent_name]}`,
                      }}
                    />
                    <h2 className="text-2xl font-bold text-white">{selectedMinder.agent_name.toUpperCase()}</h2>
                  </div>

                  {/* Work number & timeline */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Work Number</div>
                      <div className="text-lg font-mono text-[rgb(212,175,55)]">{selectedMinder.work_number}</div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Last Good Snapshot</div>
                      <div className="text-sm text-white">
                        {selectedMinder.last_good_timestamp
                          ? format(new Date(selectedMinder.last_good_timestamp), 'HH:mm:ss')
                          : "—"}
                      </div>
                    </div>
                  </div>

                  {/* Cheat sheet */}
                  {selectedMinder.cheat_sheet && (
                    <div className="mb-6">
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Cheat Sheet</div>
                      <pre
                        style={{
                          fontSize: 11,
                          background: "rgba(0,0,0,0.3)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 6,
                          padding: 12,
                          color: "#9ca3af",
                          overflowX: "auto",
                          maxHeight: 200,
                        }}
                      >
                        {typeof selectedMinder.cheat_sheet === 'string'
                          ? selectedMinder.cheat_sheet
                          : JSON.stringify(selectedMinder.cheat_sheet, null, 2)}
                      </pre>
                    </div>
                  )}

                  {/* Notes */}
                  <div className="mb-6">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Notes & Observations</div>
                    <textarea
                      value={editingNotes}
                      onChange={(e) => setEditingNotes(e.target.value)}
                      className="w-full p-3 bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.1)] rounded-lg text-white text-sm"
                      placeholder="Log drift patterns, quirks, or observations here..."
                      rows={4}
                    />
                    <button
                      onClick={() => handleSaveNotes(selectedMinder)}
                      className="mt-2 px-4 py-2 bg-[rgb(212,175,55)] text-black font-bold rounded-lg text-sm flex items-center gap-2 hover:bg-[rgb(230,195,80)] transition-all"
                    >
                      <Save size={14} /> Save Notes
                    </button>
                  </div>

                  {/* Intervention buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleSnapOut(selectedMinder)}
                      disabled={snapLoading}
                      className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    >
                      <Phone size={16} />
                      {snapLoading ? "Sending..." : "📞 Snap Out"}
                    </button>
                    <button
                      onClick={() => handleRestore(selectedMinder)}
                      disabled={restoreLoading || !selectedMinder.last_good_snapshot}
                      className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    >
                      <RotateCcw size={16} />
                      {restoreLoading ? "Restoring..." : "⏮ Restore Snapshot"}
                    </button>
                  </div>

                  {!selectedMinder.last_good_snapshot && (
                    <div className="mt-4 p-3 bg-yellow-500 bg-opacity-10 border border-yellow-500 border-opacity-30 rounded-lg">
                      <p className="text-xs text-yellow-300">⚠️ No snapshot available. Admin must initialize one.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}