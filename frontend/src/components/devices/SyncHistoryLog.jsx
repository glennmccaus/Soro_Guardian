import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Clock, AlertTriangle } from 'lucide-react';

export default function SyncHistoryLog({ deviceId, deviceName }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSyncLogs();
  }, [deviceId]);

  const loadSyncLogs = async () => {
    try {
      const syncLogs = await base44.entities.DeviceSyncLog.filter({
        device_connection_id: deviceId
      });
      
      // Sort by most recent first
      const sorted = syncLogs.sort((a, b) => 
        new Date(b.sync_started) - new Date(a.sync_started)
      );
      
      setLogs(sorted.slice(0, 10)); // Last 10 syncs
    } catch (error) {
      console.error('Error loading sync logs:', error);
    }
    setLoading(false);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'partial': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-500 animate-spin" />;
      default: return null;
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      success: 'bg-green-500/20 text-green-400 border-green-500/30',
      failed: 'bg-red-500/20 text-red-400 border-red-500/30',
      partial: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      in_progress: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    };
    
    return (
      <Badge className={variants[status] || ''}>
        {status.replace('_', ' ').toUpperCase()}
      </Badge>
    );
  };

  const formatDuration = (ms) => {
    if (!ms) return '-';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="animate-pulse h-64 bg-gray-800 rounded-lg"></div>;
  }

  return (
    <Card className="soro-card">
      <CardHeader>
        <CardTitle className="text-lg">Sync History</CardTitle>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="text-gray-400 text-center py-4">No sync history yet</p>
        ) : (
          <div className="space-y-3">
            {logs.map(log => (
              <div 
                key={log.id} 
                className="border border-gray-700 rounded-lg p-3 hover:bg-gray-800/50 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(log.status)}
                    <span className="text-sm font-medium">
                      {formatTimestamp(log.sync_started)}
                    </span>
                  </div>
                  {getStatusBadge(log.status)}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-gray-400">
                  <div>
                    <span className="font-semibold">Records:</span> {log.records_synced || 0}
                  </div>
                  <div>
                    <span className="font-semibold">Duration:</span> {formatDuration(log.duration_ms)}
                  </div>
                  {log.data_types && log.data_types.length > 0 && (
                    <div className="col-span-2">
                      <span className="font-semibold">Data:</span> {log.data_types.join(', ')}
                    </div>
                  )}
                  {log.error_message && (
                    <div className="col-span-2 text-red-400">
                      <span className="font-semibold">Error:</span> {log.error_message}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}