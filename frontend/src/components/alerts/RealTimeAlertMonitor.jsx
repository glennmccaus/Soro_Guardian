import React, { useEffect, useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import AlertNotification from './AlertNotification';

export default function RealTimeAlertMonitor() {
  const [alerts, setAlerts] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    initializeUser();
  }, []);

  const initializeUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  useEffect(() => {
    if (!user) return;

    // Subscribe to FactoryJob changes for FALL_EVENT types
    const unsubscribeJobs = base44.entities.FactoryJob.subscribe((event) => {
      const job = event.data;
      
      // Only alert on critical fall events (SOS decision)
      if (job?.job_type === 'FALL_EVENT' && job?.context?.decision === 'SOS') {
        const newAlert = {
          id: event.id,
          type: 'fall_sos',
          severity: 'critical',
          title: '🚨 CRITICAL: Fall Detected (SOS)',
          message: `Bilateral fall detection triggered emergency response`,
          timestamp: new Date().toISOString(),
          data: job,
          acknowledged: false,
          requiresAction: true
        };
        
        setAlerts(prev => [newAlert, ...prev]);
        playAlertSound();
      }
      
      // CHECK level falls
      if (job?.job_type === 'FALL_EVENT' && job?.context?.decision === 'CHECK') {
        const newAlert = {
          id: event.id,
          type: 'fall_check',
          severity: 'high',
          title: '⚠️ Fall Detected (CHECK)',
          message: `Potential fall detected, carer notified`,
          timestamp: new Date().toISOString(),
          data: job,
          acknowledged: false,
          requiresAction: true
        };
        
        setAlerts(prev => [newAlert, ...prev]);
      }
    });

    // Subscribe to SOROEvent for other critical events
    const unsubscribeEvents = base44.entities.SOROEvent.subscribe((event) => {
      const soroEvent = event.data;
      
      // VT detection
      if (soroEvent?.category === 'ai_safety' && soroEvent?.severity >= 8) {
        const newAlert = {
          id: event.id,
          type: 'vt_detection',
          severity: 'critical',
          title: '🫀 CARDIAC ALERT: VT Detected',
          message: `Ventricular tachycardia detected - immediate medical attention needed`,
          timestamp: new Date().toISOString(),
          data: soroEvent,
          acknowledged: false,
          requiresAction: true
        };
        
        setAlerts(prev => [newAlert, ...prev]);
        playAlertSound();
      }

      // High severity biometric alerts
      if (soroEvent?.category === 'biometric' && soroEvent?.priority === 'critical') {
        const newAlert = {
          id: event.id,
          type: 'biometric_critical',
          severity: 'critical',
          title: '⚕️ CRITICAL: Vital Sign Alert',
          message: soroEvent.event_type || 'Critical biometric anomaly detected',
          timestamp: new Date().toISOString(),
          data: soroEvent,
          acknowledged: false,
          requiresAction: true
        };
        
        setAlerts(prev => [newAlert, ...prev]);
        playAlertSound();
      }
    });

    // Subscribe to BlackBoxEvent for emergency triggers
    const unsubscribeBlackBox = base44.entities.BlackBoxEvent.subscribe((event) => {
      const blackBoxEvent = event.data;
      
      if (blackBoxEvent?.severity_level === 'critical') {
        const newAlert = {
          id: event.id,
          type: 'black_box',
          severity: 'critical',
          title: '🔴 BLACK BOX EMERGENCY',
          message: `${blackBoxEvent.event_type} - Emergency response initiated`,
          timestamp: new Date().toISOString(),
          data: blackBoxEvent,
          acknowledged: false,
          requiresAction: true
        };
        
        setAlerts(prev => [newAlert, ...prev]);
        playAlertSound();
      }
    });

    // Cleanup subscriptions
    return () => {
      unsubscribeJobs();
      unsubscribeEvents();
      unsubscribeBlackBox();
    };
  }, [user]);

  const playAlertSound = () => {
    try {
      // Create audio context for alert sound
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 880; // A5 note
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
      
      // Second beep
      setTimeout(() => {
        const osc2 = audioContext.createOscillator();
        const gain2 = audioContext.createGain();
        osc2.connect(gain2);
        gain2.connect(audioContext.destination);
        osc2.frequency.value = 880;
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0.3, audioContext.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        osc2.start(audioContext.currentTime);
        osc2.stop(audioContext.currentTime + 0.5);
      }, 300);
    } catch (error) {
      console.log('Could not play alert sound:', error);
    }
  };

  const handleAcknowledge = useCallback(async (alertId) => {
    setAlerts(prev => 
      prev.map(alert => 
        alert.id === alertId 
          ? { ...alert, acknowledged: true, acknowledgedAt: new Date().toISOString() }
          : alert
      )
    );

    // Log acknowledgment
    try {
      await base44.entities.SystemAuditLog.create({
        action_type: 'ALERT_ACKNOWLEDGED',
        actor: user?.email || 'User',
        target_entity: 'Alert',
        target_id: alertId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ alert_id: alertId })
      });
    } catch (error) {
      console.error('Error logging acknowledgment:', error);
    }
  }, [user]);

  const handleEscalate = useCallback(async (alert) => {
    try {
      // Get emergency contacts
      const contacts = await base44.entities.EmergencyContact.filter({ is_primary: true });
      
      // Send escalation emails
      for (const contact of contacts) {
        await base44.integrations.Core.SendEmail({
          to: contact.email,
          subject: `🚨 ESCALATED ALERT: ${alert.title}`,
          body: `
ESCALATED EMERGENCY ALERT

${alert.title}

${alert.message}

Time: ${new Date(alert.timestamp).toLocaleString()}

This alert was escalated by the user and requires immediate attention.

Alert Details:
${JSON.stringify(alert.data, null, 2)}

Please respond immediately.
          `
        });
      }

      // Mark as escalated
      setAlerts(prev =>
        prev.map(a =>
          a.id === alert.id
            ? { ...a, escalated: true, escalatedAt: new Date().toISOString() }
            : a
        )
      );

      // Log escalation
      await base44.entities.SystemAuditLog.create({
        action_type: 'ALERT_ESCALATED',
        actor: user?.email || 'User',
        target_entity: 'Alert',
        target_id: alert.id,
        severity: 'critical',
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ 
          alert_id: alert.id,
          contacts_notified: contacts.length 
        })
      });

      alert('✅ Alert escalated to emergency contacts');
    } catch (error) {
      alert('❌ Failed to escalate: ' + error.message);
    }
  }, [user]);

  const handleDismiss = useCallback((alertId) => {
    setAlerts(prev => prev.filter(a => a.id !== alertId));
  }, []);

  // Auto-escalate critical unacknowledged alerts after 3 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      alerts.forEach(alert => {
        if (
          alert.severity === 'critical' && 
          !alert.acknowledged && 
          !alert.escalated &&
          (now - new Date(alert.timestamp)) > 180000 // 3 minutes
        ) {
          console.log('Auto-escalating unacknowledged critical alert:', alert.id);
          handleEscalate(alert);
        }
      });
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [alerts, handleEscalate]);

  return (
    <div className="fixed top-20 right-6 z-50 space-y-2 max-w-md">
      {alerts.slice(0, 5).map(alert => (
        <AlertNotification
          key={alert.id}
          alert={alert}
          onAcknowledge={handleAcknowledge}
          onEscalate={handleEscalate}
          onDismiss={handleDismiss}
        />
      ))}
    </div>
  );
}