
import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Calendar, 
  Sparkles, 
  Brain, 
  CheckCircle, 
  X, 
  Clock,
  AlertTriangle,
  Heart,
  Pill,
  ChevronRight,
  Loader2,
  MessageSquare
} from "lucide-react";
import { format, parseISO, isValid } from 'date-fns';

// Safe date formatting helper
const formatSafeDate = (dateValue, formatString) => {
  if (!dateValue) return 'No date set';
  try {
    const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
    if (isValid(date)) {
      return format(date, formatString);
    }
    return 'Invalid date';
  } catch (e) {
    return 'Invalid date';
  }
};

// Helper functions for HotDoc booking
const isHotDocUrl = (url) => {
  if (!url) return false;
  const hotdocPatterns = ['hotdoc.com.au', 'www.hotdoc.com.au', 'app.hotdoc.com.au'];
  return hotdocPatterns.some(pattern => url.toLowerCase().includes(pattern));
};

const formatHotDocUrl = (url) => {
  if (!url) return 'Book via HotDoc';
  if (isHotDocUrl(url)) return 'Book via HotDoc';
  return 'Book Online';
};

const openHotDocBooking = (url) => {
  if (!url) {
    console.error('No booking URL provided');
    return;
  }
  let bookingUrl = url;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    bookingUrl = 'https://' + url;
  }
  window.open(bookingUrl, '_blank', 'noopener,noreferrer');
};

export default function SmartAppointmentScheduler({ onAppointmentBooked }) {
  const [suggestions, setSuggestions] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [expandedSuggestion, setExpandedSuggestion] = useState(null);
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [customQuestions, setCustomQuestions] = useState([]);
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    loadSuggestions();
    loadDoctors();
  }, []);

  const loadSuggestions = async () => {
    try {
      const activeSuggestions = await base44.entities.AppointmentSuggestion.filter({
        is_dismissed: false,
        is_booked: false
      }, '-created_date');
      setSuggestions(activeSuggestions);
    } catch (error) {
      console.error("Error loading suggestions:", error);
    }
  };

  const loadDoctors = async () => {
    try {
      const allDoctors = await base44.entities.DoctorSpecialist.list();
      setDoctors(allDoctors);
    } catch (error) {
      console.error("Error loading doctors:", error);
    }
  };

  const runAIAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const response = await base44.functions.invoke('aiAppointmentScheduler', {
        action: 'analyze_and_suggest'
      });

      if (response.data.success) {
        setSuggestions(response.data.suggestions);
      }
    } catch (error) {
      console.error("Error analyzing appointments:", error);
      alert("Failed to analyze appointment needs. Please try again.");
    }
    setIsAnalyzing(false);
  };

  const generateCustomQuestions = async (suggestion) => {
    setGeneratingQuestions(true);
    try {
      const response = await base44.functions.invoke('aiAppointmentScheduler', {
        action: 'generate_questions',
        appointment_reason: suggestion.reason,
        doctor_specialty: suggestion.suggested_doctor_name,
        related_conditions: suggestion.related_condition,
        related_medications: suggestion.related_medication_id
      });

      if (response.data.success) {
        setCustomQuestions(response.data.questions);
      }
    } catch (error) {
      console.error("Error generating questions:", error);
      alert("Failed to generate questions. Please try again.");
    }
    setGeneratingQuestions(false);
  };

  const bookAppointment = async (suggestion) => {
    try {
      const appointmentData = {
        title: `${suggestion.suggestion_type.replace('_', ' ')} - ${suggestion.suggested_doctor_name}`,
        doctor_name: suggestion.suggested_doctor_name,
        appointment_date: suggestion.suggested_date || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        appointment_type: suggestion.suggestion_type === 'medication_refill' ? 'follow_up' : 'checkup',
        notes: `${suggestion.reason}\n\nQuestions to ask:\n${(customQuestions.length > 0 ? customQuestions : suggestion.suggested_questions || []).map((q, i) => `${i + 1}. ${q}`).join('\n')}`
      };

      const createdAppointment = await base44.entities.Appointment.create(appointmentData);

      await base44.entities.AppointmentSuggestion.update(suggestion.id, {
        is_booked: true,
        booked_appointment_id: createdAppointment.id
      });

      loadSuggestions();
      
      if (onAppointmentBooked) {
        onAppointmentBooked(createdAppointment);
      }

      alert('✅ Appointment created successfully!');
    } catch (error) {
      console.error("Error booking appointment:", error);
      alert("Failed to create appointment. Please try again.");
    }
  };

  const bookViaHotDoc = (suggestion) => {
    const doctor = doctors.find(d => 
      d.doctor_name.toLowerCase().includes(suggestion.suggested_doctor_name.toLowerCase()) ||
      suggestion.suggested_doctor_name.toLowerCase().includes(d.doctor_name.toLowerCase())
    );

    if (doctor && doctor.booking_url) {
      openHotDocBooking(doctor.booking_url);
    } else {
      alert(`No HotDoc booking URL found for ${suggestion.suggested_doctor_name}. Add it in Doctors & Specialists page.`);
    }
  };

  const dismissSuggestion = async (suggestionId) => {
    try {
      await base44.entities.AppointmentSuggestion.update(suggestionId, {
        is_dismissed: true
      });
      loadSuggestions();
    } catch (error) {
      console.error("Error dismissing suggestion:", error);
    }
  };

  const getPriorityColor = (priority) => {
    const colors = {
      urgent: 'bg-red-500',
      high: 'bg-orange-500',
      medium: 'bg-yellow-500',
      low: 'bg-blue-500'
    };
    return colors[priority] || colors.medium;
  };

  const getSuggestionIcon = (type) => {
    const icons = {
      medication_refill: Pill,
      routine_checkup: Calendar,
      specialist_followup: Heart,
      condition_monitoring: AlertTriangle,
      ai_recommended: Brain
    };
    return icons[type] || Calendar;
  };

  if (suggestions.length === 0 && !isAnalyzing) {
    return (
      <Card className="soro-card shadow-lg border-blue-300">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-6 h-6 text-blue-600" />
            AI Appointment Scheduler
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <div className="p-8">
            <Sparkles className="w-16 h-16 mx-auto mb-4 text-blue-400 animate-pulse" />
            <h3 className="text-lg font-bold text-white mb-2">
              Let AI Analyze Your Appointment Needs
            </h3>
            <p className="text-gray-400 mb-6">
              I'll review your medications, conditions, and medical history to suggest appointments you should book
            </p>
            <Button
              onClick={runAIAnalysis}
              className="soro-gradient text-white shadow-lg"
            >
              <Brain className="w-4 h-4 mr-2" />
              Analyze My Appointment Needs
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg border-blue-300">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-6 h-6 text-blue-600" />
            AI Appointment Suggestions
            {suggestions.length > 0 && (
              <Badge className="ml-2 bg-blue-500 text-white">
                {suggestions.length} suggested
              </Badge>
            )}
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={runAIAnalysis}
            disabled={isAnalyzing}
            className="soro-btn"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Brain className="w-4 h-4 mr-2" />
                Refresh Analysis
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isAnalyzing ? (
          <div className="text-center py-8">
            <Loader2 className="w-12 h-12 mx-auto mb-4 text-blue-500 animate-spin" />
            <p className="text-white">Analyzing your medical data...</p>
            <p className="text-gray-400 text-sm">This may take a moment</p>
          </div>
        ) : (
          <>
            <Alert className="bg-blue-50 border-blue-200">
              <Sparkles className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900 text-sm">
                <strong>AI Recommendations:</strong> Based on your medications, conditions, and medical history, here are appointments you should consider booking.
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              {suggestions.map((suggestion) => {
                const Icon = getSuggestionIcon(suggestion.suggestion_type);
                const isExpanded = expandedSuggestion === suggestion.id;
                
                const doctor = doctors.find(d => 
                  d.doctor_name.toLowerCase().includes(suggestion.suggested_doctor_name.toLowerCase()) ||
                  suggestion.suggested_doctor_name.toLowerCase().includes(d.doctor_name.toLowerCase())
                );
                const hasHotDocBooking = doctor && doctor.booking_url && isHotDocUrl(doctor.booking_url);

                return (
                  <div 
                    key={suggestion.id} 
                    className="bg-white rounded-lg border-2 border-blue-200 overflow-hidden"
                  >
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-start gap-3 flex-1">
                          <div className={`p-2 rounded-lg ${getPriorityColor(suggestion.priority)} bg-opacity-10`}>
                            <Icon className={`w-5 h-5 ${getPriorityColor(suggestion.priority).replace('bg-', 'text-')}`} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-bold text-gray-900">
                                {suggestion.suggested_doctor_name}
                              </h4>
                              <Badge className={`${getPriorityColor(suggestion.priority)} text-white text-xs`}>
                                {suggestion.priority}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-700 mb-2">{suggestion.reason}</p>
                            <div className="flex items-center gap-3 text-xs text-gray-600">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {suggestion.suggested_timeframe}
                              </span>
                              {suggestion.suggested_date && (
                                <span>
                                  • Suggested: {formatSafeDate(suggestion.suggested_date, 'MMM d, yyyy')}
                                </span>
                              )}
                              {suggestion.ai_confidence && (
                                <span>
                                  • {Math.round(suggestion.ai_confidence * 100)}% confidence
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => dismissSuggestion(suggestion.id)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => setExpandedSuggestion(isExpanded ? null : suggestion.id)}
                          variant="outline"
                          className="flex-1"
                        >
                          <ChevronRight className={`w-4 h-4 mr-2 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                          {isExpanded ? 'Hide' : 'View'} Questions ({suggestion.suggested_questions?.length || 0})
                        </Button>
                        
                        {hasHotDocBooking ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => bookViaHotDoc(suggestion)}
                              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                            >
                              <Calendar className="w-4 h-4 mr-2" />
                              {formatHotDocUrl(doctor.booking_url)}
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => bookAppointment(suggestion)}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Book Appointment
                          </Button>
                        )}
                      </div>

                      {hasHotDocBooking && (
                        <div className="mt-2">
                          <Button
                            size="sm"
                            onClick={() => bookAppointment(suggestion)}
                            variant="outline"
                            className="w-full text-xs"
                          >
                            Or save as reminder without booking
                          </Button>
                        </div>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="bg-blue-50 p-4 border-t border-blue-200">
                        <div className="flex items-center justify-between mb-3">
                          <h5 className="font-bold text-blue-900 flex items-center gap-2">
                            <MessageSquare className="w-4 h-4" />
                            Questions to Ask Doctor
                          </h5>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => generateCustomQuestions(suggestion)}
                            disabled={generatingQuestions}
                          >
                            {generatingQuestions ? (
                              <>
                                <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                                Generating...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3 mr-2" />
                                Generate More
                              </>
                            )}
                          </Button>
                        </div>
                        
                        <div className="space-y-2">
                          {(customQuestions.length > 0 ? customQuestions : suggestion.suggested_questions || []).map((question, idx) => (
                            <div key={idx} className="bg-white p-3 rounded-lg border border-blue-200">
                              <p className="text-sm text-gray-900">
                                <span className="font-bold text-blue-600 mr-2">{idx + 1}.</span>
                                {question}
                              </p>
                            </div>
                          ))}
                        </div>

                        {customQuestions.length > 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setCustomQuestions([])}
                            className="mt-2 text-xs"
                          >
                            Show original questions
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
