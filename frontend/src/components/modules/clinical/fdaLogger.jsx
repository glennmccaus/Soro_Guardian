/**
 * FDA Audit Logger - FDA Study Mode
 * Comprehensive event logging for regulatory compliance
 * UNLOCKED: FDA study mode only
 */

export class FDALogger {
  constructor(studyId, participantId) {
    this.studyId = studyId;
    this.participantId = participantId;
    this.sessionId = this.generateSessionId();
  }

  generateSessionId() {
    return `FDA_${this.studyId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log FDA-compliant event
   */
  async logEvent(eventType, data, metadata = {}) {
    const logEntry = {
      study_id: this.studyId,
      participant_id: this.participantId,
      session_id: this.sessionId,
      event_type: eventType,
      timestamp: new Date().toISOString(),
      epoch_ms: Date.now(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      data,
      metadata: {
        ...metadata,
        app_version: metadata.app_version || 'SORO_1.0',
        device_type: metadata.device_type || navigator.userAgent,
        data_source: metadata.data_source || 'patient_app'
      },
      integrity_hash: this.calculateHash(data)
    };

    return logEntry;
  }

  /**
   * Log ground truth annotation
   */
  async logGroundTruth(eventId, annotation, annotator) {
    return this.logEvent('ground_truth_annotation', {
      event_id: eventId,
      annotation,
      annotator_id: annotator,
      annotation_timestamp: new Date().toISOString()
    });
  }

  /**
   * Log adverse event
   */
  async logAdverseEvent(description, severity, investigatorNotes) {
    return this.logEvent('adverse_event', {
      description,
      severity, // mild, moderate, severe, life_threatening
      investigator_notes: investigatorNotes,
      reported_by: 'automated_system',
      requires_review: severity === 'severe' || severity === 'life_threatening'
    });
  }

  /**
   * Log algorithm decision for validation
   */
  async logAlgorithmDecision(algorithmName, input, output, confidence) {
    return this.logEvent('algorithm_decision', {
      algorithm: algorithmName,
      algorithm_version: '1.0',
      input_data: input,
      output_data: output,
      confidence_score: confidence,
      processing_time_ms: Date.now() - this.sessionStartTime
    });
  }

  /**
   * Calculate data integrity hash
   */
  calculateHash(data) {
    const str = JSON.stringify(data);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }

  /**
   * Validate data collection protocol
   */
  validateDataCollection(dataPoint) {
    const required = ['timestamp', 'source', 'value', 'unit'];
    const missing = required.filter(field => !dataPoint[field]);

    if (missing.length > 0) {
      this.logEvent('protocol_deviation', {
        type: 'missing_required_fields',
        missing_fields: missing,
        data_point: dataPoint
      });
      return false;
    }

    return true;
  }
}