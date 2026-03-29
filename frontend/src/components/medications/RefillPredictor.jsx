import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TrendingUp, AlertTriangle, Sparkles, RefreshCw } from "lucide-react";
import { format, addDays, differenceInDays } from 'date-fns';

export default function RefillPredictor() {
  const [predictions, setPredictions] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState(null);

  useEffect(() => {
    loadPredictions();
  }, []);

  const loadPredictions = async () => {
    try {
      const user = await base44.auth.me();
      const [medications, reminders, logs] = await Promise.all([
        base44.entities.Medication.filter({ created_by: user.email }),
        base44.entities.MedicationReminder.list(),
        base44.entities.MedicationLog.filter({ created_by: user.email })
      ]);

      const predictionsData = medications
        .filter(med => med.refills_remaining !== undefined)
        .map(med => {
          const reminder = reminders.find(r => r.medication_id === med.id);
          return {
            ...med,
            predicted_date: reminder?.refill_predicted_date,
            doses_remaining: reminder?.doses_remaining,
            adherence_rate: reminder?.adherence_rate
          };
        })
        .filter(med => med.predicted_date)
        .sort((a, b) => new Date(a.predicted_date) - new Date(b.predicted_date));

      setPredictions(predictionsData);
      setLastAnalysis(new Date());
    } catch (error) {
      console.error("Error loading predictions:", error);
    }
  };

  const analyzeRefillNeeds = async () => {
    setIsAnalyzing(true);
    
    try {
      const user = await base44.auth.me();
      const [medications, logs] = await Promise.all([
        base44.entities.Medication.filter({ created_by: user.email }),
        base44.entities.MedicationLog.filter({ created_by: user.email })
      ]);

      for (const med of medications) {
        if (!med.refills_remaining || med.refills_remaining === 0) continue;

        // Calculate usage pattern from logs
        const medLogs = logs.filter(log => 
          log.medication_id === med.id && 
          log.status === 'taken'
        );

        const last30DaysLogs = medLogs.filter(log => {
          const daysDiff = differenceInDays(new Date(), new Date(log.scheduled_time));
          return daysDiff <= 30;
        });

        const adherenceRate = last30DaysLogs.length > 0 
          ? (last30DaysLogs.length / 30) * 100 
          : 100;

        // Get AI prediction
        const prompt = `
You are an AI pharmacist analyzing medication refill needs.

MEDICATION INFORMATION:
- Name: ${med.medication_name}
- Dosage: ${med.dosage}
- Frequency: ${med.frequency}
- Refills Remaining: ${med.refills_remaining}
- Expiration Date: ${med.expiration_date || 'Not specified'}

USAGE PATTERN (Last 30 days):
- Doses Taken: ${last30DaysLogs.length}
- Adherence Rate: ${adherenceRate.toFixed(1)}%
- Timing Schedule: ${JSON.stringify(med.timing_schedule)}

TASK:
Predict when this medication will need to be refilled based on:
1. Current usage patterns
2. Adherence rate
3. Refills remaining
4. Expiration date

Provide:
- estimated_doses_remaining: Number of doses left
- predicted_refill_date: Date in YYYY-MM-DD format when refill will be needed
- confidence: "high", "medium", or "low" based on data quality
- reasoning: Brief explanation (1-2 sentences)
- recommendation: What action to take (e.g., "Order refill now", "Monitor for 2 weeks")

Respond in JSON format.
`;

        const responseSchema = {
          type: "object",
          properties: {
            estimated_doses_remaining: { type: "number" },
            predicted_refill_date: { type: "string" },
            confidence: { type: "string", enum: ["high", "medium", "low"] },
            reasoning: { type: "string" },
            recommendation: { type: "string" }
          }
        };

        const result = await base44.integrations.Core.InvokeLLM({
          prompt,
          response_json_schema: responseSchema
        });

        // Update medication reminder with prediction
        const existingReminders = await base44.entities.MedicationReminder.filter({ 
          medication_id: med.id 
        });

        if (existingReminders.length > 0) {
          await base44.entities.MedicationReminder.update(existingReminders[0].id, {
            doses_remaining: result.estimated_doses_remaining,
            refill_predicted_date: result.predicted_refill_date,
            adherence_rate: adherenceRate,
            missed_doses_last_week: last30DaysLogs.filter(log => log.status === 'missed').length
          });
        } else {
          await base44.entities.MedicationReminder.create({
            medication_id: med.id,
            reminder_time: '08:00',
            reminder_type: 'morning',
            doses_remaining: result.estimated_doses_remaining,
            refill_predicted_date: result.predicted_refill_date,
            adherence_rate: adherenceRate
          });
        }

        // Send alert if refill needed soon
        const daysUntilRefill = differenceInDays(new Date(result.predicted_refill_date), new Date());
        if (daysUntilRefill <= 7 && daysUntilRefill > 0) {
          await sendRefillAlert(user.email, med, result);
        }
      }

      loadPredictions();
    } catch (error) {
      console.error("Error analyzing refill needs:", error);
    }
    
    setIsAnalyzing(false);
  };

  const sendRefillAlert = async (patientEmail, medication, prediction) => {
    try {
      const user = await base44.auth.me();
      
      // Send to patient
      await base44.integrations.Core.SendEmail({
        to: user.email,
        subject: `💊 Medication Refill Needed Soon - ${medication.medication_name}`,
        body: `
Medication Refill Alert

Your medication "${medication.medication_name}" (${medication.dosage}) will need a refill soon.

PREDICTION:
- Estimated Doses Remaining: ${prediction.estimated_doses_remaining}
- Predicted Refill Date: ${format(new Date(prediction.predicted_refill_date), 'MMMM d, yyyy')}
- Confidence: ${prediction.confidence}

RECOMMENDATION:
${prediction.recommendation}

Reasoning: ${prediction.reasoning}

Please contact your pharmacy or doctor to arrange a refill.

- Soro Medical Core
        `
      });

      // Send to carers
      const carerAccess = await base44.entities.CarerAccess.filter({ 
        patient_email: patientEmail,
        is_active: true,
        can_receive_alerts: true
      });

      for (const carer of carerAccess) {
        await base44.integrations.Core.SendEmail({
          to: carer.carer_email,
          subject: `💊 Refill Needed - ${medication.medication_name}`,
          body: `
Medication Refill Alert for ${patientEmail}

${medication.medication_name} (${medication.dosage}) needs refilling soon.

Predicted Refill Date: ${format(new Date(prediction.predicted_refill_date), 'MMMM d, yyyy')}
Doses Remaining: ~${prediction.estimated_doses_remaining}

Please help ensure this medication is refilled in time.

- Soro Medical Core
          `
        });
      }
    } catch (error) {
      console.error("Error sending refill alert:", error);
    }
  };

  const getDaysUntilRefill = (predictedDate) => {
    return differenceInDays(new Date(predictedDate), new Date());
  };

  const getUrgencyStyle = (days) => {
    if (days <= 3) return { border: 'rgba(220,38,38,0.5)', bg: 'rgba(220,38,38,0.1)' };
    if (days <= 7) return { border: 'rgba(251,146,60,0.5)', bg: 'rgba(251,146,60,0.1)' };
    if (days <= 14) return { border: 'rgba(234,179,8,0.5)', bg: 'rgba(234,179,8,0.1)' };
    return { border: 'rgba(37,99,235,0.4)', bg: 'rgba(37,99,235,0.1)' };
  };

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            AI Refill Predictions
          </div>
          <Button
            onClick={analyzeRefillNeeds}
            disabled={isAnalyzing}
            size="sm"
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-3 h-3 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3 mr-2" />
                Analyze Now
              </>
            )}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {lastAnalysis && (
          <p className="text-xs text-white opacity-50">
            Last analysis: {format(lastAnalysis, 'MMM d, h:mm a')}
          </p>
        )}

        {predictions.length > 0 ? (
          <div className="space-y-3">
            {predictions.map((med) => {
              const daysUntil = getDaysUntilRefill(med.predicted_date);
              const urgStyle = getUrgencyStyle(daysUntil);
              
              return (
                <div 
                  key={med.id}
                  className="p-4 rounded-lg border-2"
                  style={{background: urgStyle.bg, borderColor: urgStyle.border}}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="font-semibold text-white">{med.medication_name}</p>
                      <p className="text-sm text-white opacity-70">{med.dosage}</p>
                    </div>
                  </div>

                  <div className="space-y-1 text-sm">
                    <p className="text-white opacity-80">
                      <strong>Refill Needed:</strong> {format(new Date(med.predicted_date), 'MMM d, yyyy')}
                      {daysUntil > 0 && ` (${daysUntil} days)`}
                    </p>
                    
                    {med.doses_remaining && (
                      <p className="text-white opacity-80">
                        <strong>Doses Remaining:</strong> ~{med.doses_remaining}
                      </p>
                    )}

                    {med.adherence_rate !== undefined && (
                      <p className="text-white opacity-80">
                        <strong>Adherence:</strong> {med.adherence_rate.toFixed(0)}%
                      </p>
                    )}
                  </div>

                  {daysUntil <= 7 && (
                    <Alert className="mt-3 py-2" style={{background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.35)'}}>
                      <AlertDescription className="text-xs text-white">
                        <strong>Action needed:</strong> Contact pharmacy or doctor to arrange refill
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <TrendingUp className="w-12 h-12 mx-auto mb-2 text-gray-500" />
            <p className="text-white opacity-60">No refill predictions yet</p>
            <p className="text-xs mt-1 text-white opacity-40">Click "Analyze Now" to generate AI predictions</p>
          </div>
        )}

        <Alert style={{background:'rgba(139,92,246,0.1)', border:'1px solid rgba(139,92,246,0.35)'}}>
          <Sparkles className="h-4 w-4 text-purple-400" />
          <AlertDescription className="text-white text-xs opacity-80">
            <strong>AI-Powered:</strong> Predictions based on your usage patterns, adherence rate, and medication schedule. Carers are automatically notified of urgent refills.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}