import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, XCircle, Clock, AlertTriangle, Pill } from "lucide-react";
import { format, isToday, parseISO, addHours } from 'date-fns';

export default function MedicationLogger({ patientEmail }) {
  const [todaysMedications, setTodaysMedications] = useState([]);
  const [medicationLogs, setMedicationLogs] = useState([]);
  const [missedMedications, setMissedMedications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loggingMed, setLoggingMed] = useState(null);
  const [missedReason, setMissedReason] = useState('');

  useEffect(() => {
    loadTodaysMedications();
    const interval = setInterval(checkForMissedDoses, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [patientEmail]);

  const loadTodaysMedications = async () => {
    setIsLoading(true);
    try {
      const user = patientEmail ? { email: patientEmail } : await base44.auth.me();
      const [medsData, logsData] = await Promise.all([
        base44.entities.Medication.filter({ created_by: user.email }),
        base44.entities.MedicationLog.filter({ created_by: user.email })
      ]);

      const todayLogs = logsData.filter(log => 
        isToday(parseISO(log.scheduled_time))
      );

      const scheduledMeds = generateTodaysSchedule(medsData);

      setTodaysMedications(scheduledMeds);
      setMedicationLogs(todayLogs);
      setMissedMedications([]);
    } catch (error) {
      console.error("Error loading medications:", error);
    }
    setIsLoading(false);
  };

  const generateTodaysSchedule = (medications) => {
    const schedule = [];
    const today = new Date();

    medications.forEach(med => {
      if (!med.timing_schedule) return;

      const timeSlots = {
        morning: '08:00',
        lunch: '12:00',
        evening: '18:00',
        night: '22:00'
      };

      Object.entries(timeSlots).forEach(([slot, time]) => {
        if (med.timing_schedule[slot]) {
          const [hours, minutes] = time.split(':');
          const scheduledTime = new Date(today);
          scheduledTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          
          schedule.push({
            ...med,
            scheduled_time: scheduledTime.toISOString(),
            time_slot: slot
          });
        }
      });

      if (med.timing_schedule.specific_times) {
        med.timing_schedule.specific_times.forEach(time => {
          const [hours, minutes] = time.split(':');
          const scheduledTime = new Date(today);
          scheduledTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          
          schedule.push({
            ...med,
            scheduled_time: scheduledTime.toISOString(),
            time_slot: 'specific'
          });
        });
      }
    });

    return schedule.sort((a, b) => 
      new Date(a.scheduled_time) - new Date(b.scheduled_time)
    );
  };

  const checkForMissedDoses = (schedule, logs) => {
    const now = new Date();
    const missed = [];

   (schedule || []).forEach(medSchedule => {
      const scheduledTime = new Date(medSchedule.scheduled_time);
      const gracePeriod = addHours(scheduledTime, 2); // 2 hour grace period

      if (now > gracePeriod) {
        const wasLogged = logs.some(log => 
          log.medication_id === medSchedule.id &&
          Math.abs(new Date(log.scheduled_time) - scheduledTime) < 3600000 // Within 1 hour
        );

        if (!wasLogged) {
          missed.push(medSchedule);
        }
      }
    });

    return missed;
  };

  const logMedication = async (medication, status) => {
    const tempId = `temp_${Date.now()}`;

    // Optimistic: record the log immediately so the UI reflects it
    const optimisticLog = {
      id: tempId,
      medication_id: medication.id,
      scheduled_time: medication.scheduled_time,
      actual_time: new Date().toISOString(),
      status,
    };
    setMedicationLogs(prev => [...prev, optimisticLog]);
    setLoggingMed(null);
    setMissedReason('');

    try {
      const user = patientEmail ? { email: patientEmail } : await base44.auth.me();
      const currentUser = await base44.auth.me();

      const logData = {
        medication_id: medication.id,
        medication_name: medication.medication_name,
        scheduled_time: medication.scheduled_time,
        actual_time: new Date().toISOString(),
        status,
        logged_by: currentUser.email,
        logged_by_name: currentUser.full_name || currentUser.email,
        is_carer_assisted: currentUser.email !== user.email,
        missed_reason: status === 'missed' || status === 'skipped' ? missedReason : null
      };

      const created = await base44.entities.MedicationLog.create(logData);
      // Replace optimistic entry with real one
      setMedicationLogs(prev => prev.map(l => l.id === tempId ? created : l));

      // Update medication reminder (fire and forget)
      base44.entities.MedicationReminder.filter({ medication_id: medication.id }).then(reminders => {
        if (reminders.length > 0) {
          base44.entities.MedicationReminder.update(reminders[0].id, {
            last_taken: status === 'taken' ? new Date().toISOString() : reminders[0].last_taken
          });
        }
      });

      // If missed and patient has carers, notify them
      if (status === 'missed') {
        notifyCarersOfMissedDose(user.email, medication);
      }
    } catch (error) {
      console.error("Error logging medication:", error);
      // Rollback optimistic entry on failure
      setMedicationLogs(prev => prev.filter(l => l.id !== tempId));
    }
  };

  const notifyCarersOfMissedDose = async (patientEmail, medication) => {
    try {
      const carerAccess = await base44.entities.CarerAccess.filter({ 
        patient_email: patientEmail,
        is_active: true,
        can_receive_alerts: true
      });

      for (const carer of carerAccess) {
        await base44.integrations.Core.SendEmail({
          to: carer.carer_email,
          subject: `⚠️ Missed Medication Alert - ${medication.medication_name}`,
          body: `
Medication Missed Alert

Patient: ${patientEmail}
Medication: ${medication.medication_name}
Dosage: ${medication.dosage}
Scheduled Time: ${format(new Date(medication.scheduled_time), 'MMM d, h:mm a')}
${medication.is_critical || medication.is_cardiac ? '\n⚠️ THIS IS A CRITICAL MEDICATION' : ''}

Please check on the patient and help them take this medication if appropriate.

Time: ${new Date().toLocaleString()}

- Soro Medical Core
          `
        });
      }
    } catch (error) {
      console.error("Error notifying carers:", error);
    }
  };

  const getMedicationStatus = (medication) => {
    const log = medicationLogs.find(log => 
      log.medication_id === medication.id &&
      Math.abs(new Date(log.scheduled_time) - new Date(medication.scheduled_time)) < 3600000
    );

    if (log) return log.status;
    
    const scheduledTime = new Date(medication.scheduled_time);
    const now = new Date();
    
    if (now < scheduledTime) return 'upcoming';
    return 'pending';
  };

  const statusBorder = {
    taken: '2px solid rgba(34,197,94,0.7)',
    missed: '2px solid rgba(100,116,139,0.4)',
    skipped: '2px solid rgba(251,146,60,0.7)',
    late: '2px solid rgba(234,179,8,0.7)',
    pending: '2px solid rgba(37,99,235,0.7)',
    upcoming: '2px solid rgba(100,116,139,0.5)'
  };
  const statusBg = {
    taken: 'rgba(34,197,94,0.07)',
    missed: 'rgba(100,116,139,0.07)',
    skipped: 'rgba(251,146,60,0.07)',
    late: 'rgba(234,179,8,0.07)',
    pending: 'rgba(37,99,235,0.07)',
    upcoming: 'rgba(100,116,139,0.07)'
  };

  const statusIcons = {
    taken: <CheckCircle className="w-4 h-4 text-green-600" />,
    missed: <XCircle className="w-4 h-4 text-red-600" />,
    skipped: <AlertTriangle className="w-4 h-4 text-orange-600" />,
    late: <Clock className="w-4 h-4 text-yellow-600" />,
    pending: <Clock className="w-4 h-4 text-blue-600" />,
    upcoming: <Pill className="w-4 h-4 text-gray-600" />
  };

  if (isLoading) {
    return (
      <Card className="soro-card shadow-lg">
        <CardContent className="p-8 text-center">
          <Pill className="w-12 h-12 mx-auto mb-4 text-blue-400 animate-pulse" />
          <p className="text-white opacity-60">Loading today's medications...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Missed Medications Alert */}
      {missedMedications.length > 0 && (
        <Alert style={{background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.5)'}}>
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <AlertDescription className="text-white">
            <strong>{missedMedications.length} missed medication(s)</strong> - Please log them or contact your carer
          </AlertDescription>
        </Alert>
      )}

      {/* Today's Medication Schedule */}
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="w-5 h-5 text-blue-600" />
            Today's Medications
          </CardTitle>
        </CardHeader>
        <CardContent>
          {todaysMedications.length > 0 ? (
            <div className="space-y-3">
            {todaysMedications.map((med, index) => {
            const status = getMedicationStatus(med);
            const log = medicationLogs.find(l => 
              l.medication_id === med.id &&
              Math.abs(new Date(l.scheduled_time) - new Date(med.scheduled_time)) < 3600000
            );

            return (
              <div 
                key={`${med.id}-${index}`}
                className="p-4 rounded-lg"
                style={{background: statusBg[status], border: statusBorder[status], backgroundColor: statusBg[status]}}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <p className="font-semibold" style={{color:'white'}}>{med.medication_name}</p>
                          {(med.is_critical || med.is_cardiac) && (
                            <Badge variant="destructive" className="text-xs">Critical</Badge>
                          )}
                        </div>
                        <p className="text-sm" style={{color:'rgba(255,255,255,0.8)'}}>{med.dosage}</p>
                        <p className="text-sm" style={{color:'rgba(255,255,255,0.7)'}}>
                          <Clock className="w-3 h-3 inline mr-1" />
                          {format(new Date(med.scheduled_time), 'h:mm a')} - {med.time_slot}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {statusIcons[status]}
                        <Badge variant="outline" className="capitalize" style={{color:'white', borderColor:'rgba(255,255,255,0.3)'}}>{status}</Badge>
                      </div>
                    </div>

                    {log && log.logged_by_name && (
                      <p className="text-xs mb-2" style={{color:'rgba(255,255,255,0.6)'}}>
                        Logged by: {log.logged_by_name} at {format(new Date(log.actual_time), 'h:mm a')}
                      </p>
                    )}

                    {log && log.missed_reason && (
                      <p className="text-xs text-white opacity-70 italic p-2 rounded" style={{background:'rgba(255,255,255,0.08)'}}>
                        Reason: {log.missed_reason}
                      </p>
                    )}

                    {!log && status === 'pending' && (
                      <div className="flex gap-2 mt-3">
                        <Button
                          onClick={() => logMedication(med, 'taken')}
                          size="sm"
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                        >
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Taken
                        </Button>
                        <Button
                          onClick={() => setLoggingMed(med)}
                          size="sm"
                          variant="outline"
                          className="flex-1"
                        >
                          Missed/Skipped
                        </Button>
                      </div>
                    )}

                    {!log && status === 'missed' && (
                      <Button
                        onClick={() => setLoggingMed(med)}
                        size="sm"
                        className="w-full mt-3 text-white"
                        style={{background:'rgba(100,116,139,0.5)', border:'1px solid rgba(255,255,255,0.2)'}}
                      >
                        Log Missed Dose
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Pill className="w-12 h-12 mx-auto mb-2 text-gray-500" />
              <p className="text-white opacity-60">No medications scheduled for today</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Log Missed/Skipped Modal */}
      {loggingMed && (
        <Card className="soro-card shadow-2xl" style={{border:'2px solid rgba(251,146,60,0.5)'}}>
          <CardHeader style={{background:'rgba(251,146,60,0.1)'}}>
            <CardTitle className="text-white">Log Missed/Skipped Dose</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div>
              <p className="font-semibold text-white mb-1">{loggingMed.medication_name}</p>
              <p className="text-sm text-white opacity-70">
                Scheduled: {format(new Date(loggingMed.scheduled_time), 'MMM d, h:mm a')}
              </p>
            </div>

            <div>
              <label className="text-sm font-medium text-white opacity-80 mb-2 block">
                Reason for missing/skipping:
              </label>
              <Textarea
                value={missedReason}
                onChange={(e) => setMissedReason(e.target.value)}
                placeholder="e.g., Felt nauseous, Forgot, Out of medication..."
                className="min-h-20"
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => {
                  setLoggingMed(null);
                  setMissedReason('');
                }}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() => logMedication(loggingMed, 'missed')}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                Log as Missed
              </Button>
              <Button
                onClick={() => logMedication(loggingMed, 'skipped')}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
              >
                Log as Skipped
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
