import React, { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";

const AuthorityContext = createContext(null);

export const AuthorityLevel = Object.freeze({
  FULL: 'FULL',           // User in control, AI can guide
  LIMITED: 'LIMITED',     // Reduced capabilities (e.g., low battery)
  OBSERVER: 'OBSERVER',   // Read-only / display-only (handover started)
  REVOKED: 'REVOKED'      // Hard mute / no actions (handover finalized)
});

export const ControlActor = Object.freeze({
  AI: 'AI',
  USER: 'USER',
  CARER: 'CARER',
  EMERGENCY_RESPONDER: 'EMERGENCY_RESPONDER',
  SYSTEM: 'SYSTEM'
});

export function AuthorityProvider({ children }) {
  const [authorityLevel, setAuthorityLevel] = useState(AuthorityLevel.FULL);
  const [controlActor, setControlActor] = useState(ControlActor.AI);
  const [handoverActive, setHandoverActive] = useState(false);
  const [handoverReason, setHandoverReason] = useState(null);
  const [auditLog, setAuditLog] = useState([]);

  // Load authority state from storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('soro_authority_state');
    if (saved) {
      const state = JSON.parse(saved);
      setAuthorityLevel(state.level);
      setControlActor(state.actor);
      setHandoverActive(state.handover);
    }
  }, []);

  // Persist authority state
  const persistState = (level, actor, handover) => {
    localStorage.setItem('soro_authority_state', JSON.stringify({
      level,
      actor,
      handover,
      timestamp: new Date().toISOString()
    }));
  };

  // Log audit event
  const logAudit = async (action, details, severity = 'info') => {
    const entry = {
      timestamp: new Date().toISOString(),
      action,
      details,
      severity,
      authority_level: authorityLevel,
      control_actor: controlActor
    };

    setAuditLog(prev => [entry, ...prev.slice(0, 99)]); // Keep last 100

    // Persist critical events to database (unified to SystemAuditLog)
    if (severity === 'critical' || severity === 'high') {
      try {
        await base44.entities.SystemAuditLog.create({
          action_type: action,
          actor: controlActor,
          severity: severity,
          timestamp: entry.timestamp,
          authority_level: authorityLevel,
          control_actor: controlActor,
          details: JSON.stringify(details)
        });
      } catch (error) {
        console.error('Failed to persist audit log:', error);
      }
    }
  };

  // Transfer control to human
  const initiateHandover = (actor, reason) => {
    const newLevel = actor === ControlActor.EMERGENCY_RESPONDER 
      ? AuthorityLevel.OBSERVER 
      : AuthorityLevel.LIMITED;

    setAuthorityLevel(newLevel);
    setControlActor(actor);
    setHandoverActive(true);
    setHandoverReason(reason);
    persistState(newLevel, actor, true);

    logAudit('handover_initiated', {
      to_actor: actor,
      reason,
      previous_level: authorityLevel
    }, 'high');
  };

  // Resume AI control (BLOCKED if REVOKED)
  const resumeAIControl = (reason) => {
    // CRITICAL: Cannot resume from REVOKED state
    if (authorityLevel === AuthorityLevel.REVOKED) {
      logAudit('resume_blocked', { 
        reason: 'Cannot resume from REVOKED state',
        attempted_by: controlActor 
      }, 'high');
      throw new Error('Cannot resume AI control from REVOKED state. Developer override required.');
    }

    setAuthorityLevel(AuthorityLevel.FULL);
    setControlActor(ControlActor.AI);
    setHandoverActive(false);
    setHandoverReason(null);
    persistState(AuthorityLevel.FULL, ControlActor.AI, false);

    logAudit('ai_control_resumed', { reason }, 'high');
  };

  // Emergency revocation (kill switch)
  const emergencyRevoke = (reason) => {
    setAuthorityLevel(AuthorityLevel.REVOKED);
    setControlActor(ControlActor.EMERGENCY_RESPONDER);
    setHandoverActive(true);
    setHandoverReason(reason);
    persistState(AuthorityLevel.REVOKED, ControlActor.EMERGENCY_RESPONDER, true);

    logAudit('emergency_revocation', { reason }, 'critical');
  };

  // Check if action is permitted
  const canPerformAction = (action, requiredLevel = AuthorityLevel.FULL) => {
    const levelOrder = {
      [AuthorityLevel.REVOKED]: 0,
      [AuthorityLevel.OBSERVER]: 1,
      [AuthorityLevel.LIMITED]: 2,
      [AuthorityLevel.FULL]: 3
    };

    return levelOrder[authorityLevel] >= levelOrder[requiredLevel];
  };

  const value = {
    authorityLevel,
    controlActor,
    handoverActive,
    handoverReason,
    auditLog,
    initiateHandover,
    resumeAIControl,
    emergencyRevoke,
    canPerformAction,
    logAudit,
    AuthorityLevel,
    ControlActor
  };

  return (
    <AuthorityContext.Provider value={value}>
      {children}
    </AuthorityContext.Provider>
  );
}

export function useAuthority() {
  const context = useContext(AuthorityContext);
  if (!context) {
    throw new Error('useAuthority must be used within AuthorityProvider');
  }
  return context;
}