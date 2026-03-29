import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Factory
} from "lucide-react";

export default function JobTrailViewer({ limit = 10, autoRefresh = true }) {
  const [jobs, setJobs] = useState([]);
  const [auditLogs, setAuditLogs] = useState({});
  const [expandedJobs, setExpandedJobs] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const loadJobs = async () => {
    try {
      const recentJobs = await base44.entities.FactoryJob.list('-created_date', limit);
      setJobs(recentJobs);

      // Load audit logs for all jobs
      const allAuditLogs = await base44.entities.FactoryJobAuditLog.list('-created_date', limit * 10);
      
      // Group audit logs by job_id
      const auditLogsByJob = {};
      allAuditLogs.forEach(log => {
        if (!auditLogsByJob[log.job_id]) {
          auditLogsByJob[log.job_id] = [];
        }
        auditLogsByJob[log.job_id].push(log);
      });
      
      setAuditLogs(auditLogsByJob);
    } catch (error) {
      console.error("Failed to load factory jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
    
    if (autoRefresh) {
      const interval = setInterval(loadJobs, 5000);
      return () => clearInterval(interval);
    }
  }, [limit, autoRefresh]);

  const toggleJobExpansion = (jobId) => {
    setExpandedJobs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(jobId)) {
        newSet.delete(jobId);
      } else {
        newSet.add(jobId);
      }
      return newSet;
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'FAILED':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'WAITING':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'DEGRADED':
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      default:
        return <Clock className="w-4 h-4 text-blue-500" />;
    }
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'COMPLETED':
        return 'default';
      case 'FAILED':
        return 'destructive';
      case 'WAITING':
      case 'DEGRADED':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getCertaintyColor = (certainty) => {
    switch (certainty) {
      case 'CONFIRMED':
        return 'text-green-400';
      case 'INFERRED':
        return 'text-blue-400';
      case 'ESTIMATED':
        return 'text-yellow-400';
      case 'DELAYED':
        return 'text-orange-400';
      default:
        return 'text-gray-400';
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const date = new Date(timestamp);
    return date.toLocaleString('en-AU', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  if (loading) {
    return (
      <Card className="soro-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-2">
            <Factory className="w-5 h-5 animate-spin" />
            <span>Loading job trails...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Factory className="w-6 h-6 text-blue-500" />
        <h2 className="text-xl font-bold">Factory Job Trails</h2>
        <Badge variant="outline" className="ml-auto">
          {jobs.length} Recent Jobs
        </Badge>
      </div>

      {jobs.length === 0 ? (
        <Alert>
          <AlertDescription>
            No factory jobs recorded yet. Jobs will appear here when safety-relevant flows are triggered.
          </AlertDescription>
        </Alert>
      ) : (
        jobs.map((job) => {
          const isExpanded = expandedJobs.has(job.id);
          const hasDegradation = job.degradation_reasons?.length > 0;

          return (
            <Card key={job.id} className="soro-card">
              <CardHeader
                className="cursor-pointer hover:bg-[rgba(212,175,55,0.1)] transition-colors"
                onClick={() => toggleJobExpansion(job.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 mt-1 flex-shrink-0" />
                    ) : (
                      <ChevronRight className="w-5 h-5 mt-1 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle className="text-lg">{job.job_id}</CardTitle>
                        <Badge variant="outline">{job.job_type}</Badge>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-gray-400">Stage: {job.current_stage}</span>
                        <span className="text-gray-400">•</span>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(job.overall_status)}
                          <Badge variant={getStatusBadgeVariant(job.overall_status)}>
                            {job.overall_status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                  {hasDegradation && (
                    <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0 ml-2" />
                  )}
                </div>
              </CardHeader>

              {isExpanded && (
                <CardContent className="pt-0">
                  {hasDegradation && (
                    <Alert className="mb-4 border-orange-500/50">
                      <AlertTriangle className="w-4 h-4" />
                      <AlertDescription>
                        <strong>INCOMPLETE / DEGRADED:</strong>
                        <ul className="mt-2 space-y-1">
                          {job.degradation_reasons.map((reason, idx) => (
                            <li key={idx} className="text-sm">• {reason}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-6">
                    {/* Audit Trail */}
                    {auditLogs[job.job_id] && auditLogs[job.job_id].length > 0 && (
                      <div className="bg-[rgba(212,175,55,0.1)] p-4 rounded-lg border border-[rgba(212,175,55,0.3)]">
                        <h4 className="font-semibold text-sm text-[rgb(212,175,55)] uppercase tracking-wide mb-3 flex items-center gap-2">
                          <Factory className="w-4 h-4" />
                          Audit Trail ({auditLogs[job.job_id].length} events)
                        </h4>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {auditLogs[job.job_id].map((log, idx) => (
                            <div
                              key={idx}
                              className={`text-xs p-2 rounded ${
                                log.fail_closed 
                                  ? 'bg-red-900/30 border-l-4 border-red-500' 
                                  : 'bg-[rgba(15,23,42,0.5)] border-l-2 border-[rgba(212,175,55,0.3)]'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <Badge variant={log.fail_closed ? 'destructive' : 'outline'} className="text-xs">
                                  {log.action_type}
                                </Badge>
                                <span className="text-gray-400">
                                  {formatTimestamp(log.recorded_at)}
                                </span>
                              </div>
                              <p className="text-gray-300">{log.details}</p>
                              {log.reason && (
                                <p className="text-red-400 mt-1">⚠️ {log.reason}</p>
                              )}
                              {log.fail_closed && (
                                <p className="text-red-400 font-semibold mt-1">
                                  🛑 FAIL-CLOSED: Job stopped
                                </p>
                              )}
                              <div className="flex gap-3 mt-1 text-gray-500">
                                <span>Actor: {log.actor}</span>
                                <span>•</span>
                                <span className={getCertaintyColor(log.certainty)}>
                                  {log.certainty}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Stage History */}
                    <div>
                      <h4 className="font-semibold text-sm text-gray-400 uppercase tracking-wide">
                        Stage History (Append-Only)
                      </h4>
                    </div>
                    
                    {job.stage_history?.length === 0 ? (
                      <p className="text-sm text-gray-500">No stages recorded</p>
                    ) : (
                      <div className="space-y-3">
                        {job.stage_history.map((stage, idx) => (
                          <div
                            key={idx}
                            className="border border-[rgba(212,175,55,0.2)] rounded-lg p-4 bg-[rgba(15,23,42,0.5)]"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                {getStatusIcon(stage.status)}
                                <span className="font-semibold">{stage.stage_name}</span>
                              </div>
                              <Badge variant={getStatusBadgeVariant(stage.status)}>
                                {stage.status}
                              </Badge>
                            </div>

                            <div className="space-y-1 text-sm">
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <span className="text-gray-400">Occurred:</span>{' '}
                                  <span className={stage.occurred_at ? '' : 'text-red-400'}>
                                    {stage.occurred_at ? formatTimestamp(stage.occurred_at) : 'Unknown'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-400">Recorded:</span>{' '}
                                  {formatTimestamp(stage.recorded_at)}
                                </div>
                                <div>
                                  <span className="text-gray-400">Source:</span>{' '}
                                  {stage.source}
                                </div>
                                <div>
                                  <span className="text-gray-400">Certainty:</span>{' '}
                                  <span className={getCertaintyColor(stage.certainty)}>
                                    {stage.certainty}
                                  </span>
                                </div>
                                {stage.timezone && (
                                  <div className="col-span-2">
                                    <span className="text-gray-400">Timezone:</span>{' '}
                                    {stage.timezone}
                                  </div>
                                )}
                              </div>

                              {stage.details && (
                                <div className="mt-2 pt-2 border-t border-[rgba(212,175,55,0.2)]">
                                  <span className="text-gray-400">Details:</span>{' '}
                                  {stage.details}
                                </div>
                              )}

                              {stage.reason && (
                                <div className="mt-2 pt-2 border-t border-red-500/20 text-red-400">
                                  <span className="font-semibold">Reason:</span> {stage.reason}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })
      )}
    </div>
  );
}