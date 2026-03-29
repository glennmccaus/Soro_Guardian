/**
 * AuditLogService - Centralized audit logging
 * 
 * PURPOSE: Single point for all security/audit events
 * MIGRATION: Replace with Firebase Functions + Firestore
 */

import { base44 } from "@/api/base44Client";

class AuditLogService {
  /**
   * Log a system audit event
   * @param {string} actionType - Type of action
   * @param {string} actor - Who performed the action
   * @param {Object} details - Additional event details
   * @param {string} severity - Event severity (info|low|medium|high|critical)
   * @param {Object} options - Optional fields (targetEntity, targetId, etc)
   * @returns {Promise<Object>}
   */
  async logEvent(actionType, actor, details = {}, severity = 'info', options = {}) {
    try {
      const logEntry = {
        action_type: actionType,
        actor,
        severity,
        timestamp: new Date().toISOString(),
        details: JSON.stringify(details),
        ...options
      };

      return await base44.entities.SystemAuditLog.create(logEntry);
    } catch (error) {
      console.error("Failed to log audit event:", error);
      // Fallback: log to local storage for critical events
      if (severity === 'critical' || severity === 'high') {
        this._logToLocalStorage(actionType, actor, details, severity);
      }
      throw error;
    }
  }

  /**
   * Log AI interaction event
   * @param {string} eventType - ai_query | ai_response | ai_blocked
   * @param {Object} data - Event data
   * @param {string} severity - Event severity
   */
  async logAIEvent(eventType, data, severity = 'info') {
    const currentUser = await base44.auth.me();
    return this.logEvent(
      eventType,
      currentUser?.email || 'anonymous',
      data,
      severity
    );
  }

  /**
   * Log emergency escalation event
   * @param {Object} escalationData - Escalation details
   */
  async logEmergencyEscalation(escalationData) {
    const currentUser = await base44.auth.me();
    return this.logEvent(
      'EMERGENCY_ESCALATION',
      currentUser?.email || 'system',
      escalationData,
      'critical',
      {
        target_entity: 'EmergencySystem',
        authority_level: escalationData.authorityLevel || 'unknown',
        control_actor: escalationData.controlActor || 'system'
      }
    );
  }

  /**
   * Log refusal of medical intervention
   * @param {Object} refusalData - Refusal details
   */
  async logRefusal(refusalData) {
    const currentUser = await base44.auth.me();
    return this.logEvent(
      'MEDICAL_REFUSAL',
      currentUser?.email || 'system',
      refusalData,
      'high',
      {
        target_entity: 'EmergencySystem'
      }
    );
  }

  /**
   * Fallback: Store critical logs locally when backend fails
   * @private
   */
  _logToLocalStorage(actionType, actor, details, severity) {
    try {
      const localLogs = JSON.parse(localStorage.getItem('soro_audit_logs') || '[]');
      localLogs.push({
        action_type: actionType,
        actor,
        details,
        severity,
        timestamp: new Date().toISOString(),
        status: 'pending_sync'
      });
      localStorage.setItem('soro_audit_logs', JSON.stringify(localLogs.slice(-100))); // Keep last 100
    } catch (e) {
      console.error("Failed to write to local storage:", e);
    }
  }
}

export default new AuditLogService();