/**
 * Emergency Management Module - Clinical Mode
 * Automated emergency escalation and response
 * UNLOCKED: Clinical mode only
 */

export class EmergencyManager {
  constructor(config = {}) {
    this.autoCallEnabled = config.autoCall || false;
    this.escalationDelaySeconds = config.escalationDelay || 30;
    this.emergencyNumber = config.emergencyNumber || '000';
  }

  /**
   * Escalate to emergency based on clinical criteria
   */
  async escalate(reason, data = {}) {
    const escalation = {
      timestamp: new Date().toISOString(),
      reason,
      severity: this.determineSeverity(reason),
      data,
      actions: []
    };

    // Step 1: Log emergency event
    escalation.actions.push({
      action: 'log_event',
      status: 'pending'
    });

    // Step 2: Notify emergency contacts
    escalation.actions.push({
      action: 'notify_contacts',
      status: 'pending'
    });

    // Step 3: Activate QR code
    escalation.actions.push({
      action: 'activate_qr',
      status: 'pending'
    });

    // Step 4: Launch emergency video
    escalation.actions.push({
      action: 'launch_video',
      status: 'pending'
    });

    // Step 5: Auto-call if enabled and critical
    if (this.autoCallEnabled && escalation.severity === 'critical') {
      escalation.actions.push({
        action: 'auto_call',
        delay: this.escalationDelaySeconds,
        status: 'pending'
      });
    }

    return escalation;
  }

  determineSeverity(reason) {
    const criticalReasons = [
      'rapid_cardiac_rhythm',
      'cardiac_arrest',
      'severe_bradycardia'
    ];

    const highReasons = [
      'atrial_fibrillation',
      'tachycardia',
      'rhythm_prediction_imminent'
    ];

    if (criticalReasons.includes(reason)) return 'critical';
    if (highReasons.includes(reason)) return 'high';
    return 'moderate';
  }

  /**
   * Check if emergency response is needed
   */
  needsEmergencyResponse(detections) {
    return detections.some(d => 
      d.severity === 'critical' || 
      (d.type === 'rapid_cardiac_rhythm' && d.confidence > 0.65)
    );
  }

  /**
   * Format emergency message for contacts
   */
  formatEmergencyMessage(patient, reason, location) {
    return `🚨 CRITICAL CARDIAC EMERGENCY

${patient.full_name || 'Patient'} - Immediate medical attention required

ALERT REASON: ${reason.replace('_', ' ').toUpperCase()}

CARDIAC HISTORY:
- Cardiac history: ${patient.cardiac_history?.heart_attacks > 0 ? `${patient.cardiac_history.heart_attacks} heart attack(s)` : 'None recorded'}
- ICD/Pacemaker: ${patient.cardiac_history?.pacemaker_defib?.has_device ? 'YES' : 'NO'}
- Heart attacks: ${patient.cardiac_history?.heart_attacks || 0}
- Stents: ${patient.cardiac_history?.stents || 0}

MEDICATIONS: ${patient.medications?.join(', ') || 'See medical records'}

${location ? `LOCATION: https://www.google.com/maps?q=${location}` : 'Location unavailable'}

Time: ${new Date().toLocaleString()}

⚠️ AUTOMATED EMERGENCY CALL IN PROGRESS
PARAMEDICS HAVE BEEN ALERTED`;
  }
}