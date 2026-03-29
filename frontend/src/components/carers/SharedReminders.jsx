import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calendar, MapPin, User, Clock, Navigation, Sparkles, Send, Copy, CheckCircle } from "lucide-react";
import { format, isAfter, parseISO, addDays } from 'date-fns';

export default function SharedReminders({ patientEmail, patientName }) {
  const [appointments, setAppointments] = useState([]);
  const [medications, setMedications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAISuggestions, setShowAISuggestions] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [messageCopied, setMessageCopied] = useState(false);

  useEffect(() => {
    loadReminders();
  }, [patientEmail]);

  const loadReminders = async () => {
    setIsLoading(true);
    try {
      const [appointmentsData, medsData] = await Promise.all([
        base44.entities.Appointment.filter({ created_by: patientEmail }),
        base44.entities.Medication.filter({ created_by: patientEmail })
      ]);
      
      const upcoming = appointmentsData
        .filter(a => !a.is_completed && isAfter(parseISO(a.appointment_date), new Date()))
        .sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date))
        .slice(0, 10);
      
      setAppointments(upcoming);
      setMedications(medsData.filter(m => m.timing_schedule));
    } catch (error) {
      console.error("Error loading reminders:", error);
    }
    setIsLoading(false);
  };

  const getTodaysMedications = () => {
    return medications.filter(m => {
      const schedule = m.timing_schedule;
      return schedule && (schedule.morning || schedule.lunch || schedule.evening || schedule.night);
    });
  };

  const getDirections = (location) => {
    const encoded = encodeURIComponent(location);
    window.open(`https://www.google.com/maps/search/?api=1&query=${encoded}`, '_blank');
  };

  const generateAISuggestions = async () => {
    setIsGenerating(true);
    setShowAISuggestions(true);
    
    try {
      const medicationSchedule = medications.map(m => ({
        name: m.medication_name,
        timing: {
          morning: m.timing_schedule?.morning,
          lunch: m.timing_schedule?.lunch,
          evening: m.timing_schedule?.evening,
          night: m.timing_schedule?.night
        }
      }));

      const existingAppointments = appointments.map(a => ({
        title: a.title,
        date: a.appointment_date,
        doctor: a.doctor_name,
        type: a.appointment_type
      }));

      const prompt = `
You are an AI medical scheduling assistant for ${patientName}'s carer. Your role is to analyze the patient's schedule and suggest optimal appointment times.

PATIENT CONTEXT:
- Name: ${patientName}
- Current Date: ${new Date().toLocaleDateString()}

EXISTING APPOINTMENTS (next 30 days):
${existingAppointments.length > 0 ? JSON.stringify(existingAppointments, null, 2) : 'No upcoming appointments'}

MEDICATION SCHEDULE:
${medicationSchedule.length > 0 ? JSON.stringify(medicationSchedule, null, 2) : 'No scheduled medications'}

TASK:
Analyze this information and suggest 3 optimal appointment time slots for the next 2-4 weeks. Consider:
1. Avoid scheduling during medication times (especially morning/evening)
2. Space out appointments to avoid clustering
3. Suggest mid-morning (10:00-11:30 AM) or early afternoon (2:00-3:30 PM) slots when possible
4. Provide reasoning for each suggestion

For each suggestion, provide:
- recommended_date: Date string in YYYY-MM-DD format
- recommended_time: Time in HH:MM format (24-hour)
- time_slot: Human-readable time (e.g., "Mid-morning")
- reasoning: Why this time is optimal (2-3 sentences)
- conflicts: Any potential conflicts or considerations
- carer_tip: Helpful tip for the carer about this time slot

Respond in JSON format.
`;

      const responseSchema = {
        type: "object",
        properties: {
          suggestions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                recommended_date: { type: "string" },
                recommended_time: { type: "string" },
                time_slot: { type: "string" },
                reasoning: { type: "string" },
                conflicts: { type: "string" },
                carer_tip: { type: "string" }
              },
              required: ["recommended_date", "recommended_time", "time_slot", "reasoning"]
            }
          },
          overall_notes: {
            type: "string",
            description: "General notes about the patient's schedule"
          }
        }
      };

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: responseSchema
      });

      setAiSuggestions(result);
    } catch (error) {
      console.error("Error generating AI suggestions:", error);
    }
    
    setIsGenerating(false);
  };

  const generateAppointmentMessage = async (suggestion) => {
    setSelectedSuggestion(suggestion);
    
    try {
      const profile = await base44.entities.MedicalProfile.filter({ created_by: patientEmail });
      const patientProfile = profile[0];

      const prompt = `
You are drafting a professional appointment request message on behalf of a carer for their patient.

PATIENT INFORMATION:
- Name: ${patientName}
- Cardiac History: ${patientProfile?.cardiac_history ? 'Yes - High-risk cardiac patient' : 'Standard patient'}
- Last Episode: ${patientProfile?.cardiac_history?.last_episode_date || 'Not recorded'}

REQUESTED APPOINTMENT:
- Date: ${format(new Date(suggestion.recommended_date), 'EEEE, MMMM d, yyyy')}
- Time: ${suggestion.recommended_time}
- Reason for this time: ${suggestion.reasoning}

TASK:
Write a professional, concise appointment request message that:
1. Introduces the patient and carer relationship
2. Requests an appointment for the suggested date/time
3. Briefly mentions why this timing works well (based on medication schedule)
4. Notes any urgent concerns if this is a cardiac patient
5. Provides alternative contact information
6. Is friendly but professional

Keep it under 150 words. Make it ready to copy and send via email or SMS.

Return ONLY the message text, no additional formatting or explanations.
`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            message: { type: "string" }
          }
        }
      });

      setDraftMessage(result.message);
    } catch (error) {
      console.error("Error generating message:", error);
    }
  };

  const copyMessageToClipboard = () => {
    navigator.clipboard.writeText(draftMessage);
    setMessageCopied(true);
    setTimeout(() => setMessageCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <Card className="soro-card shadow-lg">
        <CardContent className="p-8 text-center">
          <Calendar className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading reminders...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* AI Appointment Suggestions */}
      <Card className="soro-card shadow-lg border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-600" />
              AI Scheduling Assistant
            </div>
            {!showAISuggestions && (
              <Button
                onClick={generateAISuggestions}
                disabled={isGenerating}
                className="bg-purple-600 hover:bg-purple-700 text-white"
                size="sm"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {isGenerating ? 'Analyzing...' : 'Get AI Suggestions'}
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        {showAISuggestions && (
          <CardContent>
            {isGenerating ? (
              <div className="text-center py-8">
                <Sparkles className="w-12 h-12 mx-auto mb-4 text-purple-600 animate-pulse" />
                <p className="text-gray-700 font-medium">AI is analyzing schedule patterns...</p>
                <p className="text-sm text-gray-600 mt-2">Considering medication times, existing appointments, and optimal scheduling</p>
              </div>
            ) : aiSuggestions ? (
              <div className="space-y-4">
                {/* Overall Notes */}
                {aiSuggestions.overall_notes && (
                  <Alert className="bg-purple-50 border-purple-200">
                    <AlertDescription className="text-purple-900">
                      <strong>AI Insight:</strong> {aiSuggestions.overall_notes}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Suggestions */}
                {aiSuggestions.suggestions?.map((suggestion, index) => (
                  <div 
                    key={index}
                    className="p-4 rounded-lg border-2 border-purple-200 bg-purple-50 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge className="bg-purple-600 text-white">
                            Option {index + 1}
                          </Badge>
                          <Badge variant="outline">{suggestion.time_slot}</Badge>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          {format(new Date(suggestion.recommended_date), 'EEEE, MMMM d, yyyy')}
                        </p>
                        <p className="text-md text-gray-700">
                          <Clock className="w-4 h-4 inline mr-1" />
                          {suggestion.recommended_time}
                        </p>
                      </div>
                      <Button
                        onClick={() => generateAppointmentMessage(suggestion)}
                        size="sm"
                        variant="outline"
                        className="border-purple-300 text-purple-700 hover:bg-purple-100"
                      >
                        <Send className="w-3 h-3 mr-1" />
                        Draft Request
                      </Button>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div>
                        <p className="font-semibold text-purple-900">Why this time works:</p>
                        <p className="text-gray-700">{suggestion.reasoning}</p>
                      </div>

                      {suggestion.conflicts && (
                        <div>
                          <p className="font-semibold text-orange-700">Considerations:</p>
                          <p className="text-gray-700">{suggestion.conflicts}</p>
                        </div>
                      )}

                      {suggestion.carer_tip && (
                        <div className="bg-blue-50 p-3 rounded border border-blue-200">
                          <p className="font-semibold text-blue-900 text-xs mb-1">💡 Carer Tip:</p>
                          <p className="text-blue-800 text-xs">{suggestion.carer_tip}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                <Button
                  onClick={() => setShowAISuggestions(false)}
                  variant="outline"
                  className="w-full"
                  size="sm"
                >
                  Hide Suggestions
                </Button>
              </div>
            ) : (
              <p className="text-gray-600 text-center py-4">Failed to generate suggestions. Please try again.</p>
            )}
          </CardContent>
        )}
      </Card>

      {/* Draft Message Modal */}
      {draftMessage && selectedSuggestion && (
        <Card className="soro-card shadow-2xl border-4 border-green-200">
          <CardHeader className="bg-green-50">
            <CardTitle className="flex items-center gap-2">
              <Send className="w-5 h-5 text-green-600" />
              Appointment Request - Ready to Send
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <Alert className="bg-blue-50 border-blue-200">
              <AlertDescription className="text-blue-900 text-sm">
                <strong>Suggested Appointment:</strong> {format(new Date(selectedSuggestion.recommended_date), 'EEEE, MMM d, yyyy')} at {selectedSuggestion.recommended_time}
              </AlertDescription>
            </Alert>

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-gray-900">Draft Message:</p>
                <Button
                  onClick={copyMessageToClipboard}
                  size="sm"
                  variant="outline"
                  className={messageCopied ? "border-green-500 text-green-700" : ""}
                >
                  {messageCopied ? (
                    <>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 mr-1" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
              <Textarea
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                className="min-h-32 font-mono text-sm"
              />
              <p className="text-xs text-gray-600 mt-2">
                Edit as needed, then copy and send via email, SMS, or patient portal
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => {
                  setDraftMessage('');
                  setSelectedSuggestion(null);
                }}
                variant="outline"
                className="flex-1"
              >
                Close
              </Button>
              <Button
                onClick={copyMessageToClipboard}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy & Send Externally
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upcoming Appointments */}
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            {patientName}'s Upcoming Appointments
          </CardTitle>
        </CardHeader>
        <CardContent>
          {appointments.length > 0 ? (
            <div className="space-y-3">
              {appointments.map((apt) => (
                <div 
                  key={apt.id} 
                  className="p-4 rounded-lg bg-blue-50 border border-blue-200"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{apt.title}</p>
                      <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                        <Calendar className="w-4 h-4" />
                        <span className="font-medium">
                          {format(new Date(apt.appointment_date), 'EEE, MMM d, yyyy @ h:mm a')}
                        </span>
                      </div>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {apt.appointment_type}
                    </Badge>
                  </div>
                  
                  {apt.doctor_name && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mt-2">
                      <User className="w-4 h-4" />
                      {apt.doctor_name}
                    </div>
                  )}
                  
                  {apt.location && (
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="w-4 h-4" />
                        {apt.location}
                      </div>
                      <Button
                        onClick={() => getDirections(apt.location)}
                        size="sm"
                        variant="outline"
                      >
                        <Navigation className="w-3 h-3 mr-1" />
                        Directions
                      </Button>
                    </div>
                  )}
                  
                  {apt.notes && (
                    <p className="text-xs text-gray-600 mt-2 italic border-t border-blue-200 pt-2">
                      Notes: {apt.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p>No upcoming appointments</p>
              <p className="text-xs mt-2">Use AI suggestions above to schedule optimally</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Today's Medication Schedule */}
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-green-600" />
            Today's Medication Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          {getTodaysMedications().length > 0 ? (
            <div className="space-y-4">
              {['morning', 'lunch', 'evening', 'night'].map((timeSlot) => {
                const meds = getTodaysMedications().filter(m => m.timing_schedule[timeSlot]);
                if (meds.length === 0) return null;
                
                return (
                  <div key={timeSlot}>
                    <h4 className="font-semibold text-gray-900 capitalize mb-2">{timeSlot}</h4>
                    <div className="space-y-2">
                      {meds.map((med) => (
                        <div 
                          key={med.id}
                          className="flex items-center justify-between p-3 bg-green-50 rounded-lg"
                        >
                          <div>
                            <p className="font-medium text-gray-900">{med.medication_name}</p>
                            <p className="text-sm text-gray-600">{med.dosage}</p>
                          </div>
                          {(med.is_critical || med.is_cardiac) && (
                            <Badge variant="destructive" className="text-xs">Critical</Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Clock className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p>No scheduled medications for today</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Carer Tip */}
      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-sm text-blue-900">
          <strong>💡 Smart Scheduling:</strong> Use AI suggestions to find appointment times that don't conflict with {patientName}'s medication schedule. The AI considers morning/evening medication times and spaces out appointments optimally.
        </p>
      </div>
    </div>
  );
}