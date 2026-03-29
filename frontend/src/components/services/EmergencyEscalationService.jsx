/**
 * EmergencyEscalationService - Single source of truth for emergency logic
 * 
 * PURPOSE: Implements EMERGENCY_ESCALATION_INVARIANTS.md
 * CRITICAL: This is the ONLY place escalation/refusal logic exists
 * MIGRATION: Port this exact logic to Firebase Functions
 */

import AuditLogService from './AuditLogService';

class EmergencyEscalationService {
  constructor() {
    // Emergency number by country (default: Australia)
    this.emergencyNumbers = {
      AU: '000',
      US: '911',
      UK: '999',
      NZ: '111'
    };
  }

  /**
   * Evaluate if escalation should proceed
   * Authority precedence (top-down):
   * 1. Contemporaneous refusal ("no"/"stop"/"cancel")
   * 2. Valid advance refusal (ACD/NFR/DNR)
   * 3. Externally corroborated life-threat
   * 4. Execute escalation
   * 
   * @param {Object} context - Escalation context
   * @returns {Object} { shouldEscalate: boolean, reason: string, action: string }
   */
  evaluateEscalation(context) {
    const {
      trigger,
      userRefusal,
      advanceRefusal,
      country = 'AU'
    } = context;

    // 1. Check contemporaneous refusal
    if (userRefusal && this._isValidContemporaneousRefusal(userRefusal)) {
      AuditLogService.logRefusal({
        type: 'contemporaneous',
        statement: userRefusal,
        trigger
      });

      return {
        shouldEscalate: false,
        reason: 'User explicitly refused intervention',
        action: 'HALT'
      };
    }

    // 2. Check advance refusal authority
    if (advanceRefusal && this._isValidAdvanceRefusal(advanceRefusal)) {
      AuditLogService.logRefusal({
        type: 'advance_directive',
        directive: advanceRefusal,
        trigger
      });

      return {
        shouldEscalate: false,
        reason: 'Valid advance refusal on record',
        action: 'HALT'
      };
    }

    // 3. Check if trigger qualifies as life-threat
    if (!this._isLifeThreatTrigger(trigger)) {
      return {
        shouldEscalate: false,
        reason: 'Trigger does not meet life-threat criteria',
        action: 'STANDARD_ESCALATION'
      };
    }

    // 4. Proceed with immediate escalation
    return {
      shouldEscalate: true,
      reason: 'Life-threat detected, no valid refusal',
      action: 'CALL_EMERGENCY',
      emergencyNumber: this.emergencyNumbers[country] || '000'
    };
  }

  /**
   * Check if user statement is a valid contemporaneous refusal
   * @private
   */
  _isValidContemporaneousRefusal(statement) {
    if (!statement || typeof statement !== 'string') return false;

    const refusalKeywords = [
      'no', 'stop', 'cancel', 'don\'t call', 'dont call',
      'do not call', 'i don\'t want', 'i dont want'
    ];

    const normalized = statement.toLowerCase().trim();
    return refusalKeywords.some(keyword => normalized.includes(keyword));
  }

  /**
   * Check if advance refusal is valid
   * @private
   */
  _isValidAdvanceRefusal(refusal) {
    if (!refusal) return false;

    // Must have: type, verified, capacity assessment
    const isValid = 
      refusal.type && // ACD, NFR, DNR, etc
      refusal.verified === true &&
      refusal.capacityAssessed === true &&
      (!refusal.expiryDate || new Date(refusal.expiryDate) > new Date());

    return isValid;
  }

  /**
   * Check if trigger meets life-threat criteria
   * @private
   */
  _isLifeThreatTrigger(trigger) {
    if (!trigger || !trigger.type) return false;

    // Only externally corroborated, device-initiated events qualify
    const lifeThreatTypes = [
      'DEFIBRILLATOR_SHOCK',
      'MULTIPLE_SHOCKS',
      'SHOCK_WITH_LOC', // Loss of consciousness
      'DEVICE_CRITICAL_ALERT'
    ];

    return (
      lifeThreatTypes.includes(trigger.type) &&
      trigger.deviceCorroborated === true
    );
  }

  /**
   * Execute emergency escalation (atomic action)
   * @param {string} emergencyNumber - Number to call
   * @param {Object} context - Location, user info
   */
  async executeEscalation(emergencyNumber, context) {
    // Log escalation attempt
    await AuditLogService.logEmergencyEscalation({
      emergencyNumber,
      trigger: context.trigger,
      location: context.location,
      timestamp: new Date().toISOString()
    });

    // Announce once
    this._announce('Emergency services are being contacted');

    // Initiate call (platform-specific implementation)
    this._initiateEmergencyCall(emergencyNumber, context);

    // Enter quiet mode
    return {
      status: 'ESCALATED',
      message: 'Emergency services contacted',
      quietMode: true
    };
  }

  /**
   * Announce message to user (TTS or visual)
   * @private
   */
  _announce(message) {
    // Text-to-speech if available
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 0.9;
      utterance.volume = 1.0;
      window.speechSynthesis.speak(utterance);
    }

    // Also show visual alert
    console.log('[EMERGENCY]:', message);
  }

  /**
   * Initiate emergency call
   * @private
   */
  _initiateEmergencyCall(number, context) {
    // On mobile: direct tel: link
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) {
      window.location.href = `tel:${number}`;
    } else {
      // On desktop: show instruction
      alert(`EMERGENCY: Call ${number}\n\nLocation: ${context.location || 'Unknown'}`);
    }
  }
}

export default new EmergencyEscalationService();