import { useAuthority } from './AuthorityContext';

/**
 * CENTRAL AUTHORITY GATE
 * All critical actions MUST pass through this guard.
 * No ad-hoc state checks allowed elsewhere.
 */

export const CriticalAction = Object.freeze({
  AI_RESPONSE: 'AI_RESPONSE',
  AI_SUMMARY: 'AI_SUMMARY',
  MEDICATION_UPDATE: 'MEDICATION_UPDATE',
  APPOINTMENT_CREATE: 'APPOINTMENT_CREATE',
  EMERGENCY_TRIGGER: 'EMERGENCY_TRIGGER',
  DATA_EXPORT: 'DATA_EXPORT',
  PROFILE_UPDATE: 'PROFILE_UPDATE',
  DOCUMENT_DELETE: 'DOCUMENT_DELETE',
  CARER_ACCESS_GRANT: 'CARER_ACCESS_GRANT',
  AI_VOICE_INPUT: 'AI_VOICE_INPUT'
});

// Define what each authority level allows
const AUTHORITY_PERMISSIONS = Object.freeze({
  FULL: new Set([
    CriticalAction.AI_RESPONSE,
    CriticalAction.AI_SUMMARY,
    CriticalAction.MEDICATION_UPDATE,
    CriticalAction.APPOINTMENT_CREATE,
    CriticalAction.EMERGENCY_TRIGGER,
    CriticalAction.DATA_EXPORT,
    CriticalAction.PROFILE_UPDATE,
    CriticalAction.DOCUMENT_DELETE,
    CriticalAction.CARER_ACCESS_GRANT,
    CriticalAction.AI_VOICE_INPUT
  ]),
  LIMITED: new Set([
    CriticalAction.EMERGENCY_TRIGGER,
    CriticalAction.PROFILE_UPDATE
  ]),
  OBSERVER: new Set([
    // Read-only mode - NO write actions permitted
  ]),
  REVOKED: new Set([
    // Hard mute - NO actions permitted
  ])
});

/**
 * Central guard function - ALL critical actions go through here
 */
export function useAuthorityGuard() {
  const { authorityLevel, logAudit } = useAuthority();

  const canPerform = (action) => {
    const allowed = AUTHORITY_PERMISSIONS[authorityLevel]?.has(action) ?? false;
    
    if (!allowed) {
      logAudit('action_blocked', {
        action,
        authority_level: authorityLevel,
        reason: 'Insufficient authority'
      }, 'medium');
    }

    return allowed;
  };

  const enforceGuard = async (action, callback, deniedMessage = 'Action not permitted') => {
    if (!canPerform(action)) {
      throw new Error(deniedMessage);
    }

    // Log the action attempt
    await logAudit('action_attempted', {
      action,
      authority_level: authorityLevel
    }, 'info');

    try {
      const result = await callback();
      
      // Log success
      await logAudit('action_completed', {
        action,
        authority_level: authorityLevel
      }, 'info');

      return result;
    } catch (error) {
      // Log failure
      await logAudit('action_failed', {
        action,
        authority_level: authorityLevel,
        error: error.message
      }, 'high');

      throw error;
    }
  };

  return { canPerform, enforceGuard };
}

/**
 * React hook for gating UI elements
 */
export function useActionPermission(action) {
  const { canPerform } = useAuthorityGuard();
  return canPerform(action);
}

/**
 * HOC for protecting entire components
 */
export function withAuthorityGuard(Component, requiredAction, FallbackComponent = null) {
  return function GuardedComponent(props) {
    const canAccess = useActionPermission(requiredAction);

    if (!canAccess) {
      if (FallbackComponent) {
        return <FallbackComponent {...props} />;
      }
      return null;
    }

    return <Component {...props} />;
  };
}