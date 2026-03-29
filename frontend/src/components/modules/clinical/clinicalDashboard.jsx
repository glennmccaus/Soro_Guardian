/**
 * Clinical Dashboard Configuration - Clinical Mode
 * Real-time monitoring dashboard for clinical users
 * UNLOCKED: Clinical mode only
 */

export class ClinicalDashboard {
  constructor() {
    this.widgets = this.getDefaultWidgets();
    this.updateInterval = 1000; // 1 second updates in clinical mode
  }

  getDefaultWidgets() {
    return [
      {
        id: 'live_ecg',
        title: 'Live ECG Stream',
        type: 'waveform',
        priority: 'critical',
        visible: true,
        refreshRate: 100
      },
      {
        id: 'arrhythmia_detector',
        title: 'Arrhythmia Detection',
        type: 'alert_panel',
        priority: 'critical',
        visible: true,
        refreshRate: 1000
      },
      {
        id: 'vt_prediction',
        title: 'VT Prediction Score',
        type: 'gauge',
        priority: 'high',
        visible: true,
        refreshRate: 5000,
        thresholds: {
          low: 0.3,
          moderate: 0.5,
          high: 0.75
        }
      },
      {
        id: 'vital_trends',
        title: 'Vital Sign Trends',
        type: 'line_chart',
        priority: 'medium',
        visible: true,
        refreshRate: 5000,
        timeWindow: '4h'
      },
      {
        id: 'medication_compliance',
        title: 'Medication Adherence',
        type: 'status_card',
        priority: 'medium',
        visible: true,
        refreshRate: 60000
      },
      {
        id: 'emergency_ready',
        title: 'Emergency Readiness',
        type: 'checklist',
        priority: 'high',
        visible: true,
        refreshRate: 30000
      },
      {
        id: 'physician_notes',
        title: 'Physician Dashboard',
        type: 'notes_panel',
        priority: 'low',
        visible: true,
        refreshRate: 60000
      }
    ];
  }

  /**
   * Get alert configuration for clinical mode
   */
  getAlertConfig() {
    return {
      heart_rate: {
        enabled: true,
        thresholds: {
          critical_high: 140,
          high: 120,
          low: 50,
          critical_low: 40
        },
        actions: {
          critical_high: ['notify_physician', 'log_event', 'prepare_emergency'],
          critical_low: ['notify_physician', 'log_event', 'prepare_emergency'],
          high: ['log_event', 'show_warning'],
          low: ['log_event', 'show_warning']
        }
      },
      arrhythmia: {
        enabled: true,
        types: ['vt', 'afib', 'bradycardia', 'tachycardia'],
        confidence_threshold: 0.65,
        actions: {
          vt: ['emergency_escalation', 'notify_physician', 'activate_protocol'],
          afib: ['notify_physician', 'log_event'],
          bradycardia: ['notify_physician', 'log_event'],
          tachycardia: ['log_event', 'monitor_closely']
        }
      },
      vt_prediction: {
        enabled: true,
        thresholds: {
          imminent: 0.75,
          high: 0.5,
          moderate: 0.3
        },
        actions: {
          imminent: ['emergency_escalation', 'notify_physician', 'prepare_defibrillator'],
          high: ['notify_physician', 'increase_monitoring'],
          moderate: ['log_event', 'continue_monitoring']
        }
      }
    };
  }

  /**
   * Determine if widget should be visible based on risk level
   */
  shouldShowWidget(widgetId, riskLevel) {
    const widget = this.widgets.find(w => w.id === widgetId);
    if (!widget) return false;

    if (widget.priority === 'critical') return true;
    if (widget.priority === 'high' && riskLevel >= 0.4) return true;
    if (widget.priority === 'medium') return true;

    return false;
  }
}