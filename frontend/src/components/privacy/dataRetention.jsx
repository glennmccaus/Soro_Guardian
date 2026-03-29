/**
 * DATA RETENTION POLICY
 * "Dignity Doctrine" - Intentional forgetting and limited memory
 */

export const RetentionPolicy = Object.freeze({
  AUDIT_LOG_MAX_ENTRIES: 500,
  AUDIT_LOG_MAX_AGE_DAYS: 90,
  SESSION_CACHE_MAX_AGE_HOURS: 24,
  AI_CONVERSATION_MAX_ENTRIES: 100,
  ERROR_LOG_MAX_ENTRIES: 50,
  VITAL_SIGNS_RETENTION_DAYS: 365,
  MEDICATION_LOGS_RETENTION_DAYS: 365,
  TEMPORARY_FILES_MAX_AGE_HOURS: 2
});

/**
 * Clear audit logs older than retention period
 */
export async function cleanOldAuditLogs(base44) {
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
}

/**
 * Clear local session cache
 */
export function clearSessionCache() {
  const keysToKeep = ['soro_disclaimer_accepted', 'soro_authority_state'];
  
  Object.keys(localStorage).forEach(key => {
    if (key.startsWith('soro_') && !keysToKeep.includes(key)) {
      localStorage.removeItem(key);
    }
  });

  return { cleared: true };
}

/**
 * Clear AI conversation history from localStorage
 */
export function clearAIConversationHistory() {
  localStorage.removeItem('soro_ai_conversations');
  return { cleared: true };
}

/**
 * Clear error logs from localStorage
 */
export function clearErrorLogs() {
  localStorage.removeItem('soro_error_log');
  return { cleared: true };
}

/**
 * Factory reset - clear ALL app state (except disclaimer)
 */
export async function factoryReset(base44) {
  // Clear all localStorage except disclaimer
  const disclaimer = localStorage.getItem('soro_disclaimer_accepted');
  localStorage.clear();
  if (disclaimer) {
    localStorage.setItem('soro_disclaimer_accepted', disclaimer);
  }

  // Clear all session data
  sessionStorage.clear();

  // Optionally: delete user's audit logs from database
  // (commented out by default for safety)
  /*
  try {
    const userLogs = await base44.entities.SystemAuditLog.list();
    for (const log of userLogs) {
      if (log.created_by === (await base44.auth.me()).email) {
        await base44.entities.SystemAuditLog.delete(log.id);
      }
    }
  } catch (error) {
    console.error('Failed to delete user audit logs:', error);
  }
  */

  return { 
    reset: true,
    disclaimer_preserved: !!disclaimer
  };
}

/**
 * Enforce retention caps on in-memory data
 */
export function enforceRetentionCaps(auditLog, conversations) {
  const trimmedAuditLog = auditLog.slice(0, RetentionPolicy.AUDIT_LOG_MAX_ENTRIES);
  const trimmedConversations = conversations.slice(0, RetentionPolicy.AI_CONVERSATION_MAX_ENTRIES);

  return {
    auditLog: trimmedAuditLog,
    conversations: trimmedConversations,
    trimmed: {
      audit: auditLog.length - trimmedAuditLog.length,
      conversations: conversations.length - trimmedConversations.length
    }
  };
}

/**
 * Get retention stats
 */
export function getRetentionStats() {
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
}