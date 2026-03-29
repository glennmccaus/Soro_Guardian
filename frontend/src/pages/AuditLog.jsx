import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuthority } from "@/components/AuthorityContext";
import { Download, Search, AlertTriangle, Info, Shield, Activity } from 'lucide-react';
import MobileSelect from '@/components/ui/MobileSelect';

export default function AuditLog() {
  const { auditLog: localAuditLog } = useAuthority();
  const [dbAuditLog, setDbAuditLog] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = async () => {
    try {
      const logs = await base44.entities.SystemAuditLog.list('-timestamp', 100);
      setDbAuditLog(logs);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Combine local (session) and database logs
  const allLogs = [
    ...localAuditLog.map(log => ({ ...log, source: 'session' })),
    ...dbAuditLog.map(log => ({ 
      ...log, 
      source: 'database',
      details: log.details ? JSON.parse(log.details) : {}
    }))
  ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const filteredLogs = allLogs.filter(log => {
    const matchesSearch = !searchTerm || 
      log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      JSON.stringify(log.details).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSeverity = filterSeverity === 'all' || log.severity === filterSeverity;

    return matchesSearch && matchesSeverity;
  });

  const exportLogs = () => {
    const dataStr = JSON.stringify(filteredLogs, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `soro-audit-log-${new Date().toISOString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'high': return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      case 'medium': return <Shield className="w-4 h-4 text-yellow-500" />;
      case 'low': return <Info className="w-4 h-4 text-blue-500" />;
      default: return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-300';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low': return 'bg-blue-100 text-blue-800 border-blue-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <Card className="soro-card">
        <CardHeader>
          <CardTitle className="text-2xl soro-gold-text">System Audit Log</CardTitle>
          <p className="text-sm text-white opacity-75 mt-2">
            Complete append-only record of all system actions, authority changes, and security events.
          </p>
        </CardHeader>
        <CardContent>
          {/* Controls */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search actions, details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <MobileSelect
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              options={[
                { value: 'all', label: 'All Severity' },
                { value: 'critical', label: 'Critical' },
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
                { value: 'info', label: 'Info' }
              ]}
            />
            <Button onClick={exportLogs} className="soro-btn flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export JSON
            </Button>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
              <div className="text-2xl font-bold text-blue-900">{allLogs.length}</div>
              <div className="text-xs text-blue-700">Total Events</div>
            </div>
            <div className="p-4 bg-gradient-to-br from-red-50 to-red-100 rounded-lg border border-red-200">
              <div className="text-2xl font-bold text-red-900">
                {allLogs.filter(l => l.severity === 'critical' || l.severity === 'high').length}
              </div>
              <div className="text-xs text-red-700">High Priority</div>
            </div>
            <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
              <div className="text-2xl font-bold text-green-900">{localAuditLog.length}</div>
              <div className="text-xs text-green-700">Session Events</div>
            </div>
            <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
              <div className="text-2xl font-bold text-purple-900">{dbAuditLog.length}</div>
              <div className="text-xs text-purple-700">Persisted Events</div>
            </div>
          </div>

          {/* Log Entries */}
          {isLoading ? (
            <div className="text-center py-12 text-white">Loading audit logs...</div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-white opacity-75">No audit logs found</div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {filteredLogs.map((log, idx) => (
                <div
                  key={`${log.timestamp}-${idx}`}
                  className={`p-4 rounded-lg border ${getSeverityColor(log.severity || 'info')}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {getSeverityIcon(log.severity)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold">
                            {log.action || log.action_type}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {log.authority_level}
                          </Badge>
                          {log.control_actor && (
                            <Badge variant="outline" className="text-xs">
                              {log.control_actor}
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm opacity-75 break-words">
                          {typeof log.details === 'object' 
                            ? JSON.stringify(log.details, null, 2)
                            : log.details
                          }
                        </div>
                        <div className="text-xs opacity-60 mt-2 flex items-center gap-2">
                          <span>{new Date(log.timestamp).toLocaleString()}</span>
                          <span>•</span>
                          <Badge variant="outline" className="text-[10px]">{log.source}</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}