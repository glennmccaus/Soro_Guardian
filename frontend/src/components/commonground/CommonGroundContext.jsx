import React, { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

/**
 * COMMON GROUND - Unified Timeline for Collaborative Care
 * 
 * One Timeline - Multiple Perspectives
 * - AI sees patterns and suggestions
 * - Doctors see clinical validation points
 * - Patients see their lived experience
 * - Family sees care coordination
 * 
 * All viewing the SAME events, just through different lenses.
 */

const CommonGroundContext = createContext(null);

export const useCommonGround = () => {
  const context = useContext(CommonGroundContext);
  if (!context) {
    throw new Error('useCommonGround must be used within CommonGroundProvider');
  }
  return context;
};

export function CommonGroundProvider({ children }) {
  const [timeline, setTimeline] = useState([]);
  const [perspectives, setPerspectives] = useState({
    ai: true,
    doctor: true,
    patient: true,
    family: true
  });

  /**
   * Log event to Common Ground timeline
   * This is the SINGLE SOURCE OF TRUTH for all care events
   */
  const logEvent = async (eventData) => {
    const timestamp = new Date().toISOString();
    
    const event = {
      id: `CG_${Date.now()}_${crypto.randomUUID()}`,
      timestamp,
      ...eventData,
      
      // Multi-perspective metadata
      perspectives: {
        ai: eventData.ai_perspective || null,
        doctor: eventData.doctor_perspective || null,
        patient: eventData.patient_perspective || null,
        family: eventData.family_perspective || null
      },
      
      // Validation state
      validation: {
        validated_by: null,
        validated_at: null,
        validation_status: 'pending', // pending, confirmed, overridden, rejected
        override_reason: null
      },
      
      // Learning feedback
      feedback: {
        helpful: null,
        accurate: null,
        comments: []
      }
    };
    
    // Store in Common Ground timeline
    try {
      await base44.entities.SOROEvent.create({
        event_id: event.id,
        correlation_id: eventData.correlation_id || event.id,
        timestamp: timestamp,
        epoch_ms: Date.now(),
        source: {
          system: eventData.source_system || 'common_ground',
          ai_agent: eventData.ai_agent || null,
          user_initiated: eventData.user_initiated || false
        },
        event_type: eventData.event_type,
        category: eventData.category || 'ai_safety',
        severity: eventData.severity || 5,
        priority: eventData.priority || 'medium',
        data: event,
        user_email: (await base44.auth.me()).email
      });
      

    } catch (error) {
      console.error('Failed to log Common Ground event:', error);
    }
    
    // Update local timeline
    setTimeline(prev => [...prev, event]);
    
    return event;
  };

  /**
   * AI logs its reasoning (Transparent AI)
   */
  const logAIReasoning = async (reasoning) => {
    return logEvent({
      event_type: 'AI_REASONING',
      category: 'ai_safety',
      source_system: 'poohbah',
      ai_agent: 'gemini',
      ai_perspective: {
        thought_process: reasoning.thought_process,
        data_sources: reasoning.data_sources,
        confidence: reasoning.confidence,
        alternatives_considered: reasoning.alternatives,
        recommendation: reasoning.recommendation,
        reasoning_chain: reasoning.chain
      },
      severity: 5,
      priority: 'medium'
    });
  };

  /**
   * Doctor validates or overrides AI finding
   */
  const validateFinding = async (eventId, validation) => {
    const event = timeline.find(e => e.id === eventId);
    if (!event) return;
    
    const updatedEvent = {
      ...event,
      validation: {
        validated_by: validation.doctor_id,
        validated_at: new Date().toISOString(),
        validation_status: validation.status, // confirmed, overridden, rejected
        override_reason: validation.reason
      }
    };
    
    // Log the validation as a new event
    await logEvent({
      event_type: 'DOCTOR_VALIDATION',
      category: 'medical',
      source_system: 'common_ground',
      user_initiated: true,
      doctor_perspective: {
        validated_event: eventId,
        status: validation.status,
        clinical_notes: validation.notes,
        override_reason: validation.reason
      },
      correlation_id: event.correlation_id
    });
    
    // Update local timeline
    setTimeline(prev => prev.map(e => e.id === eventId ? updatedEvent : e));
    
    return updatedEvent;
  };

  /**
   * Patient adds their lived experience
   */
  const addPatientPerspective = async (eventId, perspective) => {
    return logEvent({
      event_type: 'PATIENT_INPUT',
      category: 'user',
      source_system: 'patient_app',
      user_initiated: true,
      patient_perspective: {
        related_event: eventId,
        symptoms: perspective.symptoms,
        mood: perspective.mood,
        notes: perspective.notes,
        severity_rating: perspective.severity
      },
      correlation_id: timeline.find(e => e.id === eventId)?.correlation_id
    });
  };

  /**
   * Family adds care coordination notes
   */
  const addFamilyPerspective = async (eventId, perspective) => {
    return logEvent({
      event_type: 'FAMILY_NOTE',
      category: 'user',
      source_system: 'family_dashboard',
      user_initiated: true,
      family_perspective: {
        related_event: eventId,
        observation: perspective.observation,
        concerns: perspective.concerns,
        action_taken: perspective.action
      },
      correlation_id: timeline.find(e => e.id === eventId)?.correlation_id
    });
  };

  /**
   * Provide feedback on AI suggestions (Continuous Learning)
   */
  const provideFeedback = async (eventId, feedback) => {
    const event = timeline.find(e => e.id === eventId);
    if (!event) return;
    
    const updatedEvent = {
      ...event,
      feedback: {
        ...event.feedback,
        helpful: feedback.helpful,
        accurate: feedback.accurate,
        comments: [...event.feedback.comments, {
          text: feedback.comment,
          by: feedback.user,
          at: new Date().toISOString()
        }]
      }
    };
    
    // Log feedback
    await logEvent({
      event_type: 'AI_FEEDBACK',
      category: 'ai_safety',
      source_system: 'common_ground',
      user_initiated: true,
      ai_perspective: {
        feedback_on: eventId,
        helpful: feedback.helpful,
        accurate: feedback.accurate,
        comment: feedback.comment
      },
      correlation_id: event.correlation_id
    });
    
    setTimeline(prev => prev.map(e => e.id === eventId ? updatedEvent : e));
    
    return updatedEvent;
  };

  /**
   * Get timeline filtered by perspective
   */
  const getTimelineByPerspective = (perspective) => {
    return timeline.filter(event => {
      if (perspective === 'all') return true;
      return event.perspectives[perspective] !== null;
    });
  };

  /**
   * Get correlation chain (all related events)
   */
  const getCorrelationChain = (correlationId) => {
    return timeline.filter(e => e.correlation_id === correlationId)
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  };

  /**
   * Export timeline in multiple formats
   */
  const exportTimeline = (format = 'json', filter = {}) => {
    let filteredTimeline = timeline;
    
    if (filter.startDate) {
      filteredTimeline = filteredTimeline.filter(e => 
        new Date(e.timestamp) >= new Date(filter.startDate)
      );
    }
    
    if (filter.endDate) {
      filteredTimeline = filteredTimeline.filter(e => 
        new Date(e.timestamp) <= new Date(filter.endDate)
      );
    }
    
    if (filter.perspective) {
      filteredTimeline = filteredTimeline.filter(e => 
        e.perspectives[filter.perspective] !== null
      );
    }
    
    switch (format) {
      case 'json':
        return JSON.stringify(filteredTimeline, null, 2);
      
      case 'csv':
        const headers = ['Timestamp', 'Event Type', 'AI View', 'Doctor View', 'Patient View', 'Family View'];
        const rows = filteredTimeline.map(e => [
          e.timestamp,
          e.event_type,
          e.perspectives.ai ? 'Yes' : 'No',
          e.perspectives.doctor ? 'Yes' : 'No',
          e.perspectives.patient ? 'Yes' : 'No',
          e.perspectives.family ? 'Yes' : 'No'
        ]);
        return [headers, ...rows].map(row => row.join(',')).join('\n');
      
      case 'medical_record':
        return filteredTimeline.map(e => ({
          timestamp: e.timestamp,
          event: e.event_type,
          clinical_notes: e.perspectives.doctor?.clinical_notes || '',
          patient_report: e.perspectives.patient?.notes || '',
          ai_analysis: e.perspectives.ai?.recommendation || '',
          validation: e.validation.validation_status
        }));
      
      default:
        return filteredTimeline;
    }
  };

  const value = {
    timeline,
    perspectives,
    setPerspectives,
    logEvent,
    logAIReasoning,
    validateFinding,
    addPatientPerspective,
    addFamilyPerspective,
    provideFeedback,
    getTimelineByPerspective,
    getCorrelationChain,
    exportTimeline
  };

  return (
    <CommonGroundContext.Provider value={value}>
      {children}
    </CommonGroundContext.Provider>
  );
}