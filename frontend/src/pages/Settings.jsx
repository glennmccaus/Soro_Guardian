import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import HandoverControls from "@/components/HandoverControls";
import AppearanceSettings from "@/components/settings/AppearanceSettings";
import ThemeSettings from "@/components/settings/ThemeSettings";
import { useAuthorityGuard, CriticalAction } from "@/components/AuthorityGuard";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Trash2, 
  Database, 
  Shield, 
  AlertTriangle, 
  Info,
  RefreshCw,
  UserX,
  BatteryWarning,
  WifiOff
} from 'lucide-react';

// Data Retention Utilities
const RetentionPolicy = {
  AUDIT_LOG_MAX_AGE_DAYS: 90,
};

const cleanOldAuditLogs = async (base44) => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - RetentionPolicy.AUDIT_LOG_MAX_AGE_DAYS);

  try {
    const oldLogs = await base44.entities.SystemAuditLog.filter({
      timestamp: { $lt: cutoffDate.toISOString() }
    });

    for (const log of oldLogs) {
      await base44.entities.SystemAuditLog.delete(log.id);
    }

    return { deleted: oldLogs.length };
  } catch (error) {
    console.error('Failed to clean old audit logs:', error);
    return { error: error.message };
  }
};

const clearSessionCache = () => {
  const keysToKeep = ['soro_disclaimer_accepted', 'soro_authority_state'];
  
  Object.keys(localStorage).forEach(key => {
    if (key.startsWith('soro_') && !keysToKeep.includes(key)) {
      localStorage.removeItem(key);
    }
  });

  return { cleared: true };
};

const clearAIConversationHistory = () => {
  localStorage.removeItem('soro_ai_conversations');
  return { cleared: true };
};

const clearErrorLogs = () => {
  localStorage.removeItem('soro_error_log');
  return { cleared: true };
};

const factoryReset = async (base44) => {
  const disclaimer = localStorage.getItem('soro_disclaimer_accepted');
  localStorage.clear();
  if (disclaimer) {
    localStorage.setItem('soro_disclaimer_accepted', disclaimer);
  }
  sessionStorage.clear();

  return { 
    reset: true,
    disclaimer_preserved: !!disclaimer
  };
};

const getRetentionStats = () => {
  const storageUsed = new Blob(Object.values(localStorage)).size;
  const auditLogSize = (localStorage.getItem('soro_audit_log') || '').length;
  const conversationSize = (localStorage.getItem('soro_ai_conversations') || '').length;
  const errorLogSize = (localStorage.getItem('soro_error_log') || '').length;

  return {
    total_storage_bytes: storageUsed,
    audit_log_bytes: auditLogSize,
    conversation_bytes: conversationSize,
    error_log_bytes: errorLogSize,
    total_storage_mb: (storageUsed / 1024 / 1024).toFixed(2)
  };
};

export default function Settings() {
  const { enforceGuard } = useAuthorityGuard();
  const navigate = useNavigate();
  const [stats, setStats] = useState(getRetentionStats());
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const showMessage = (text, type = 'info') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleDeleteAccount = async () => {
     if (deleteConfirmText !== 'DELETE MY ACCOUNT') return;
     setIsLoading(true);

     try {
       // Call backend function to delete everything at once (including User record)
       await base44.functions.invoke('deleteUserAccount');

       // Clear all storage
       localStorage.clear();
       sessionStorage.clear();

       // Redirect to home
       setTimeout(() => {
         window.location.replace(window.location.origin + '/');
       }, 100);

     } catch (error) {
       console.error('Delete error:', error);
       showMessage(`Failed: ${error.message}`, 'error');
       setIsLoading(false);
     }
   };

  const handleClearSessionCache = () => {
    clearSessionCache();
    setStats(getRetentionStats());
    showMessage('Session cache cleared', 'success');
  };

  const handleClearConversations = () => {
    clearAIConversationHistory();
    setStats(getRetentionStats());
    showMessage('AI conversation history cleared', 'success');
  };

  const handleClearErrorLogs = () => {
    clearErrorLogs();
    setStats(getRetentionStats());
    showMessage('Error logs cleared', 'success');
  };

  const handleCleanOldAuditLogs = async () => {
    await enforceGuard(CriticalAction.DATA_EXPORT, async () => {
      setIsLoading(true);
      try {
        const result = await cleanOldAuditLogs(base44);
        if (result.error) {
          showMessage(`Error: ${result.error}`, 'error');
        } else {
          showMessage(`Deleted ${result.deleted} old audit logs`, 'success');
        }
      } catch (error) {
        showMessage(`Failed to clean audit logs: ${error.message}`, 'error');
      } finally {
        setIsLoading(false);
      }
    });
  };

  const handleFactoryReset = async () => {
    await enforceGuard(CriticalAction.DATA_EXPORT, async () => {
      setIsLoading(true);
      try {
        await factoryReset(base44);
        showMessage('Factory reset complete. Reloading...', 'success');
        setTimeout(() => window.location.reload(), 2000);
      } catch (error) {
        showMessage(`Factory reset failed: ${error.message}`, 'error');
        setIsLoading(false);
      }
    });
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl pb-32">
      <h1 className="text-3xl font-bold soro-gold-text mb-6">Settings & Privacy</h1>

      {message && (
        <Alert className={message.type === 'error' ? 'bg-red-50 border-red-300' : 'bg-green-50 border-green-300'}>
          {message.type === 'error' ? <AlertTriangle className="h-4 w-4 text-red-600" /> : <Info className="h-4 w-4 text-green-600" />}
          <AlertDescription className={message.type === 'error' ? 'text-red-900' : 'text-green-900'}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Watchdog Quick Access */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        <Card className="soro-card cursor-pointer hover:border-yellow-500 transition-all border-2 border-yellow-500/30" onClick={() => navigate(createPageUrl("LowBatteryMode"))}>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(234,179,8,0.2)', border: '2px solid rgb(234,179,8)' }}>
              <BatteryWarning className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <p className="font-bold text-white">Battery Watchdog</p>
              <p className="text-gray-400 text-sm">Configure low battery alerts</p>
            </div>
          </CardContent>
        </Card>

        <Card className="soro-card cursor-pointer hover:border-blue-500 transition-all border-2 border-blue-500/30" onClick={() => navigate(createPageUrl("OfflineEmergencyMode"))}>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(59,130,246,0.2)', border: '2px solid rgb(59,130,246)' }}>
              <WifiOff className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <p className="font-bold text-white">Network Watchdog</p>
              <p className="text-gray-400 text-sm">Configure offline emergency mode</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mt-6">
        {/* Theme Customiser */}
        <div className="md:col-span-2">
          <Card className="soro-card">
            <CardHeader>
              <CardTitle className="soro-gold-text">🎨 Customise Theme</CardTitle>
              <p className="text-sm text-white opacity-75">Change colours, text size, glow effects and more. Hit "Reset to Default" any time.</p>
            </CardHeader>
            <CardContent>
              <ThemeSettings />
            </CardContent>
          </Card>
        </div>

        {/* Appearance */}
        <div className="md:col-span-2">
          <AppearanceSettings />
        </div>

        {/* Handover Controls */}
        <div className="md:col-span-2">
          <HandoverControls />
        </div>

        {/* Data Retention */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-[rgb(212,175,55)]" />
              <span className="soro-gold-text">Data Retention</span>
            </CardTitle>
            <p className="text-sm text-white opacity-75">
              Intentional forgetting and limited memory
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Storage Stats */}
            <div className="bg-white bg-opacity-10 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm text-white">
                <span>Total Storage Used:</span>
                <Badge>{stats.total_storage_mb} MB</Badge>
              </div>
              <div className="flex justify-between text-sm text-white">
                <span>Audit Logs:</span>
                <Badge>{(stats.audit_log_bytes / 1024).toFixed(1)} KB</Badge>
              </div>
              <div className="flex justify-between text-sm text-white">
                <span>Conversations:</span>
                <Badge>{(stats.conversation_bytes / 1024).toFixed(1)} KB</Badge>
              </div>
              <div className="flex justify-between text-sm text-white">
                <span>Error Logs:</span>
                <Badge>{(stats.error_log_bytes / 1024).toFixed(1)} KB</Badge>
              </div>
            </div>

            {/* Retention Actions */}
            <div className="space-y-2">
              <Button
                onClick={handleClearSessionCache}
                variant="outline"
                className="w-full justify-start"
                disabled={isLoading}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear Session Cache
              </Button>
              
              <Button
                onClick={handleClearConversations}
                variant="outline"
                className="w-full justify-start"
                disabled={isLoading}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear AI Conversations
              </Button>

              <Button
                onClick={handleClearErrorLogs}
                variant="outline"
                className="w-full justify-start"
                disabled={isLoading}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear Error Logs
              </Button>

              <Button
                onClick={handleCleanOldAuditLogs}
                variant="outline"
                className="w-full justify-start"
                disabled={isLoading}
              >
                <Database className="w-4 h-4 mr-2" />
                Clean Old Audit Logs (90+ days)
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Privacy & Safety */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-[rgb(212,175,55)]" />
              <span className="soro-gold-text">Privacy & Safety</span>
            </CardTitle>
            <p className="text-sm text-white opacity-75">
              Data protection and system reset
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Privacy Info */}
            <Alert className="bg-blue-50 border-blue-300">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900 text-sm">
                <strong className="block mb-1">Your Data:</strong>
                Medical records are stored securely in the database. 
                Local cache and logs are stored on your device only.
              </AlertDescription>
            </Alert>

            {/* Factory Reset */}
            <div className="bg-red-900 bg-opacity-20 border border-red-600 rounded-lg p-4">
              <div className="flex items-start gap-3 mb-3">
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-red-300 mb-1">Factory Reset</h4>
                  <p className="text-sm text-red-200 opacity-90">
                    Permanently delete all local app data and settings. 
                    Your medical records in the database will be preserved.
                  </p>
                </div>
              </div>
              <Button
                onClick={handleFactoryReset}
                className="w-full bg-red-600 hover:bg-red-700 text-white"
                disabled={isLoading}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Factory Reset
              </Button>
            </div>

            {/* Retention Policy */}
            <div className="text-xs text-white opacity-75 space-y-1 bg-white bg-opacity-5 rounded p-3">
              <p className="font-semibold mb-2">Retention Policy:</p>
              <p>• Audit logs: 500 entries or 90 days</p>
              <p>• AI conversations: 100 entries</p>
              <p>• Error logs: 50 entries</p>
              <p>• Vital signs: 365 days</p>
              <p>• Medication logs: 365 days</p>
            </div>
          </CardContent>
        </Card>

        {/* ── DELETE ACCOUNT ─────────────────────────────────────────── */}
        <div className="md:col-span-2">
          <Card className="soro-card" style={{ borderColor: 'rgba(220,38,38,0.4)' }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserX className="w-5 h-5 text-red-400" />
                <span style={{ color: 'rgb(248,113,113)' }}>Delete Account &amp; All Data</span>
              </CardTitle>
              <p className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
                As required by Google Play &amp; Apple App Store policies, you can permanently delete your account and all associated data at any time.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* What gets deleted */}
              <div className="rounded-lg p-4 space-y-2" style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)' }}>
                <p className="text-sm font-semibold" style={{ color: 'rgb(248,113,113)' }}>What will be permanently deleted:</p>
                <ul className="text-sm space-y-1" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  <li>• Medical profile, emergency contacts &amp; cardiac history</li>
                  <li>• All medications, reminders &amp; medication logs</li>
                  <li>• Appointments, documents &amp; vital sign records</li>
                  <li>• Carer access records, notes &amp; device connections</li>
                  <li>• Emergency QR profiles &amp; black box events</li>
                  <li>• All local app data &amp; session storage</li>
                </ul>
                <p className="text-xs mt-2" style={{ color: 'rgba(255,200,100,0.8)' }}>
                  ⚠️ This action is <strong>irreversible</strong>. There is no way to recover your data after deletion.
                </p>
              </div>

              {!showDeleteAccount ? (
                <Button
                  onClick={() => setShowDeleteAccount(true)}
                  className="w-full md:w-auto"
                  style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.5)', color: 'rgb(248,113,113)' }}
                >
                  <UserX className="w-4 h-4 mr-2" />
                  Request Account Deletion
                </Button>
              ) : (
                <div className="space-y-4 max-w-md">
                  <div>
                    <p className="text-sm mb-2" style={{ color: 'rgba(255,255,255,0.9)' }}>
                      Type <strong style={{ color: 'rgb(248,113,113)' }}>DELETE MY ACCOUNT</strong> to confirm:
                    </p>
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={e => setDeleteConfirmText(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && deleteConfirmText === 'DELETE MY ACCOUNT' && !isLoading) handleDeleteAccount(); }}
                      placeholder="DELETE MY ACCOUNT"
                      className="w-full px-4 py-3 rounded-lg mb-3"
                      style={{ background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(220,38,38,0.4)', color: 'white' }}
                    />
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => { setShowDeleteAccount(false); setDeleteConfirmText(''); }}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleDeleteAccount}
                        disabled={deleteConfirmText !== 'DELETE MY ACCOUNT' || isLoading}
                        className="flex-1"
                        style={{ background: deleteConfirmText === 'DELETE MY ACCOUNT' ? 'rgb(220,38,38)' : 'rgba(220,38,38,0.3)', color: 'white' }}
                      >
                        <UserX className="w-4 h-4 mr-2" />
                        {isLoading ? 'Deleting…' : 'Permanently Delete'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}