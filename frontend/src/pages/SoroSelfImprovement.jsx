import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Brain, Play, CheckCircle, XCircle, FlaskConical, AlertTriangle, Zap, RefreshCw, ChevronDown, ChevronUp, Eye } from "lucide-react";
import { format } from "date-fns";

const SEVERITY_COLORS = {
    critical: "bg-red-500/20 text-red-300 border-red-500/40",
    high: "bg-orange-500/20 text-orange-300 border-orange-500/40",
    medium: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
    low: "bg-blue-500/20 text-blue-300 border-blue-500/40"
};

const CATEGORY_ICONS = {
    data_quality: "🗂️",
    safety: "🛡️",
    agent_behaviour: "🤖",
    performance: "⚡",
    missing_data: "❓"
};

function ImprovementCard({ improvement, onApprove, onReject, onApplyFix }) {
    const [expanded, setExpanded] = useState(false);
    const [applying, setApplying] = useState(false);

    const handleApplyFix = async () => {
        setApplying(true);
        await onApplyFix(improvement.id);
        setApplying(false);
    };

    return (
        <Card className="mb-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1">
                        <span className="text-2xl mt-1">{CATEGORY_ICONS[improvement.category] || "🔧"}</span>
                        <div>
                            <CardTitle className="text-base" style={{ color: 'rgb(212,175,55)' }}>
                                {improvement.title}
                            </CardTitle>
                            <div className="flex gap-2 mt-1 flex-wrap">
                                <Badge className={`text-xs ${SEVERITY_COLORS[improvement.severity]}`}>
                                    {improvement.severity?.toUpperCase()}
                                </Badge>
                                <Badge className="text-xs bg-white/10 text-white/60">
                                    {improvement.category?.replace('_', ' ')}
                                </Badge>
                                {improvement.sandbox_passed && (
                                    <Badge className="text-xs bg-green-500/20 text-green-300 border-green-500/40">
                                        ✅ Sandbox Passed
                                    </Badge>
                                )}
                                {improvement.auto_fixable && (
                                    <Badge className="text-xs bg-purple-500/20 text-purple-300 border-purple-500/40">
                                        ⚡ Auto-fixable
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {improvement.status === 'pending_review' && (
                            <>
                                <Button size="sm" onClick={() => onApprove(improvement.id)}
                                    style={{ background: 'rgba(34,197,94,0.2)', border: '1px solid rgba(34,197,94,0.4)', color: 'rgb(134,239,172)', fontSize: '0.75rem', minHeight: '36px' }}>
                                    ✅ Approve
                                </Button>
                                <Button size="sm" onClick={() => onReject(improvement.id)}
                                    style={{ background: 'rgba(220,38,38,0.2)', border: '1px solid rgba(220,38,38,0.4)', color: 'rgb(252,165,165)', fontSize: '0.75rem', minHeight: '36px' }}>
                                    ❌ Reject
                                </Button>
                            </>
                        )}
                        {improvement.status === 'approved' && improvement.auto_fixable && (
                            <Button size="sm" onClick={handleApplyFix} disabled={applying}
                                style={{ background: 'rgba(139,92,246,0.3)', border: '1px solid rgba(139,92,246,0.5)', color: 'rgb(196,181,253)', fontSize: '0.75rem', minHeight: '36px' }}>
                                {applying ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                                {applying ? 'Applying...' : 'Apply Fix'}
                            </Button>
                        )}
                        {improvement.status === 'applied' && <Badge className="bg-green-500/20 text-green-300">Applied ✓</Badge>}
                        {improvement.status === 'rejected' && <Badge className="bg-red-500/20 text-red-300">Rejected</Badge>}
                        <button onClick={() => setExpanded(!expanded)} className="p-1 rounded-lg hover:bg-white/10">
                            {expanded ? <ChevronUp className="w-4 h-4 text-white/50" /> : <ChevronDown className="w-4 h-4 text-white/50" />}
                        </button>
                    </div>
                </div>
            </CardHeader>

            {expanded && (
                <CardContent className="pt-0 space-y-3">
                    <div className="p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <p className="text-xs text-white/50 font-bold uppercase mb-1">🔍 Problem Found</p>
                        <p className="text-sm text-white/80">{improvement.problem_description}</p>
                    </div>

                    <div className="p-3 rounded-xl" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
                        <p className="text-xs text-blue-300 font-bold uppercase mb-1">🔧 Proposed Fix</p>
                        <p className="text-sm text-white/80">{improvement.proposed_fix}</p>
                    </div>

                    {improvement.sandbox_result && (
                        <div className="p-3 rounded-xl" style={{ background: improvement.sandbox_passed ? 'rgba(34,197,94,0.06)' : 'rgba(220,38,38,0.06)', border: `1px solid ${improvement.sandbox_passed ? 'rgba(34,197,94,0.2)' : 'rgba(220,38,38,0.2)'}` }}>
                            <p className="text-xs font-bold uppercase mb-1" style={{ color: improvement.sandbox_passed ? 'rgb(134,239,172)' : 'rgb(252,165,165)' }}>
                                🧪 Sandbox Result
                            </p>
                            <p className="text-sm text-white/70 whitespace-pre-line">{improvement.sandbox_result}</p>
                        </div>
                    )}

                    {improvement.demonstration_data?.demonstration && (
                        <div className="p-3 rounded-xl" style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.2)' }}>
                            <p className="text-xs text-yellow-300 font-bold uppercase mb-1">👁️ Demonstration</p>
                            <p className="text-sm text-white/80">{improvement.demonstration_data.demonstration}</p>
                        </div>
                    )}

                    {improvement.created_date && (
                        <p className="text-xs text-white/30 text-right">
                            Found: {format(new Date(improvement.created_date), 'dd MMM yyyy HH:mm')}
                        </p>
                    )}
                </CardContent>
            )}
        </Card>
    );
}

export default function SoroSelfImprovement() {
    const [improvements, setImprovements] = useState([]);
    const [isRunning, setIsRunning] = useState(false);
    const [lastRunResult, setLastRunResult] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState('pending_review');

    useEffect(() => {
        loadImprovements();
    }, []);

    const loadImprovements = async () => {
        setIsLoading(true);
        const data = await base44.entities.SoroImprovement.list('-created_date', 50);
        setImprovements(data);
        setIsLoading(false);
    };

    const runAudit = async () => {
        setIsRunning(true);
        setLastRunResult(null);
        try {
            const res = await base44.functions.invoke('soroSelfAudit', {});
            setLastRunResult(res.data);
            await loadImprovements();
        } catch (e) {
            setLastRunResult({ error: e.message });
        }
        setIsRunning(false);
    };

    const handleApprove = async (id) => {
        await base44.entities.SoroImprovement.update(id, { status: 'approved' });
        setImprovements(prev => prev.map(i => i.id === id ? { ...i, status: 'approved' } : i));
    };

    const handleReject = async (id) => {
        await base44.entities.SoroImprovement.update(id, { status: 'rejected' });
        setImprovements(prev => prev.map(i => i.id === id ? { ...i, status: 'rejected' } : i));
    };

    const handleApplyFix = async (id) => {
        try {
            await base44.functions.invoke('soroApplyFix', { improvement_id: id });
            await loadImprovements();
        } catch (e) {
            alert('Error applying fix: ' + e.message);
        }
    };

    const filtered = improvements.filter(i => filter === 'all' || i.status === filter);
    const counts = {
        pending_review: improvements.filter(i => i.status === 'pending_review').length,
        approved: improvements.filter(i => i.status === 'approved').length,
        applied: improvements.filter(i => i.status === 'applied').length,
        rejected: improvements.filter(i => i.status === 'rejected').length,
    };

    return (
        <div className="p-4 pb-24 max-w-3xl mx-auto">
            {/* Header */}
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-2">
                    <Brain className="w-8 h-8" style={{ color: 'rgb(212,175,55)' }} />
                    <h1 className="text-2xl font-bold" style={{ color: 'rgb(212,175,55)' }}>SORO Self-Improvement</h1>
                </div>
                <p className="text-sm text-white/60 mb-4">
                    SORO autonomously audits itself, finds problems, tests fixes in a sandbox, then asks for your approval before making any changes.
                </p>

                <Button
                    onClick={runAudit}
                    disabled={isRunning}
                    className="w-full py-4 text-base font-bold rounded-xl"
                    style={{ background: isRunning ? 'rgba(212,175,55,0.2)' : 'rgb(212,175,55)', color: 'rgb(10,14,39)' }}
                >
                    {isRunning ? (
                        <><RefreshCw className="w-5 h-5 mr-2 animate-spin" /> Running Self-Audit...</>
                    ) : (
                        <><Play className="w-5 h-5 mr-2" /> Run SORO Self-Audit Now</>
                    )}
                </Button>

                {isRunning && (
                    <div className="mt-3 p-3 rounded-xl text-sm text-white/70" style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.2)' }}>
                        <p>🔍 Gathering system snapshot...</p>
                        <p>🤖 AI analysing for problems...</p>
                        <p>🧪 Running sandbox tests...</p>
                        <p className="text-white/40 text-xs mt-1">This takes 30–60 seconds</p>
                    </div>
                )}

                {lastRunResult && !isRunning && (
                    <Alert className="mt-3" style={{ background: lastRunResult.error ? 'rgba(220,38,38,0.1)' : 'rgba(34,197,94,0.1)', border: lastRunResult.error ? '1px solid rgba(220,38,38,0.3)' : '1px solid rgba(34,197,94,0.3)' }}>
                        <AlertDescription className="text-sm">
                            {lastRunResult.error
                                ? `❌ Audit failed: ${lastRunResult.error}`
                                : `✅ ${lastRunResult.message}`
                            }
                        </AlertDescription>
                    </Alert>
                )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-2 mb-5">
                {[
                    { label: 'Pending', key: 'pending_review', color: 'rgb(251,191,36)' },
                    { label: 'Approved', key: 'approved', color: 'rgb(34,197,94)' },
                    { label: 'Applied', key: 'applied', color: 'rgb(139,92,246)' },
                    { label: 'Rejected', key: 'rejected', color: 'rgb(239,68,68)' },
                ].map(({ label, key, color }) => (
                    <button
                        key={key}
                        onClick={() => setFilter(key)}
                        className="rounded-xl p-3 text-center transition-all"
                        style={{
                            background: filter === key ? `${color}20` : 'rgba(255,255,255,0.04)',
                            border: `1px solid ${filter === key ? color : 'rgba(255,255,255,0.1)'}`,
                        }}
                    >
                        <p className="text-xl font-bold" style={{ color }}>{counts[key]}</p>
                        <p className="text-xs text-white/50">{label}</p>
                    </button>
                ))}
            </div>

            {/* Filter all button */}
            <button onClick={() => setFilter('all')} className="mb-4 text-xs text-white/40 hover:text-white/70">
                {filter === 'all' ? '▼' : '▶'} Show all ({improvements.length})
            </button>

            {/* Improvements List */}
            {isLoading ? (
                <div className="space-y-3">
                    {[1,2,3].map(i => <div key={i} className="h-20 rounded-xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />)}
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-white/40">
                    <Brain className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>{filter === 'pending_review' ? 'No pending items — run an audit to check for issues.' : `No ${filter.replace('_', ' ')} items.`}</p>
                </div>
            ) : (
                filtered.map(improvement => (
                    <ImprovementCard
                        key={improvement.id}
                        improvement={improvement}
                        onApprove={handleApprove}
                        onReject={handleReject}
                        onApplyFix={handleApplyFix}
                    />
                ))
            )}
        </div>
    );
}