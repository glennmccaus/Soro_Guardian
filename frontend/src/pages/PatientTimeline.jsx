import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useCommonGround } from '@/components/commonground/CommonGroundContext';
import {
  Brain,
  User,
  Heart,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Stethoscope,
  Users,
  Calendar,
  TrendingUp,
  Activity,
  Download,
  Plus,
  X,
  Send
} from 'lucide-react';
import SecureMessageCenter from '@/components/messaging/SecureMessageCenter';

export default function PatientTimeline() {
  const {
    timeline,
    addPatientPerspective,
    provideFeedback,
    getTimelineByPerspective,
    exportTimeline
  } = useCommonGround();

  const [filteredTimeline, setFilteredTimeline] = useState([]);
  const [showAddNote, setShowAddNote] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showMessages, setShowMessages] = useState(false);
  const [patientNote, setPatientNote] = useState({
    symptoms: '',
    mood: '',
    notes: '',
    severity: 5
  });

  useEffect(() => {
    loadTimeline();
  }, [timeline]);

  const loadTimeline = async () => {
    try {
      // Get all events from SOROEvent entity
      const events = await base44.entities.SOROEvent.list();
      
      // Sort by timestamp (newest first)
      const sorted = events.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
      );
      
      setFilteredTimeline(sorted);
    } catch (error) {
      console.error('Error loading timeline:', error);
    }
  };

  const handleAddPerspective = async (eventId) => {
    if (!patientNote.notes && !patientNote.symptoms) {
      alert('Please add some notes or symptoms');
      return;
    }

    await addPatientPerspective(eventId, patientNote);
    
    // Reset form
    setPatientNote({
      symptoms: '',
      mood: '',
      notes: '',
      severity: 5
    });
    setShowAddNote(false);
    setSelectedEvent(null);
    
    // Reload timeline
    loadTimeline();
  };

  const handleFeedback = async (eventId, helpful) => {
    await provideFeedback(eventId, {
      helpful,
      accurate: helpful,
      comment: helpful ? 'Helpful insight' : 'Not relevant to me',
      user: 'client'
    });
    
    // Reload to show updated feedback
    loadTimeline();
  };

  const handleExport = () => {
    const exported = exportTimeline('medical_record', {});
    const blob = new Blob([JSON.stringify(exported, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my_health_timeline_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getEventIcon = (category) => {
    switch (category) {
      case 'ai_safety': return <Brain className="w-5 h-5 text-purple-500" />;
      case 'medical': return <Stethoscope className="w-5 h-5 text-blue-500" />;
      case 'user': return <User className="w-5 h-5 text-green-500" />;
      case 'biometric': return <Activity className="w-5 h-5 text-red-500" />;
      default: return <Calendar className="w-5 h-5 text-gray-500" />;
    }
  };

  const getMoodEmoji = (mood) => {
    const moods = {
      'great': '😊',
      'good': '🙂',
      'okay': '😐',
      'bad': '😟',
      'terrible': '😢'
    };
    return moods[mood] || '😐';
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{ background: 'rgb(10,14,39)' }}>
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <Card className="soro-card mb-6 shadow-xl">
          <CardHeader className="bg-gradient-to-r from-blue-900 to-purple-900 rounded-t-xl" style={{ borderBottom: '1px solid rgba(212,175,55,0.2)' }}>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-3xl font-bold" style={{ color: 'rgb(212,175,55)' }}>My Health Timeline</CardTitle>
                <p className="mt-2" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  Your journey through care - one timeline, multiple perspectives
                </p>

              </div>
              <Heart className="w-12 h-12 animate-pulse text-red-400" />
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 rounded-lg" style={{ background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.3)' }}>
                <Brain className="w-8 h-8 mx-auto mb-2 text-purple-400" />
                <p className="text-2xl font-bold text-purple-400">
                  {filteredTimeline.filter(e => e.category === 'ai_safety').length}
                </p>
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>AI Insights</p>
              </div>
              
              <div className="text-center p-4 rounded-lg" style={{ background: 'rgba(37,99,235,0.15)', border: '1px solid rgba(37,99,235,0.3)' }}>
                <Stethoscope className="w-8 h-8 mx-auto mb-2 text-blue-400" />
                <p className="text-2xl font-bold text-blue-400">
                  {filteredTimeline.filter(e => e.category === 'medical').length}
                </p>
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>Doctor Notes</p>
              </div>
              
              <div className="text-center p-4 rounded-lg" style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)' }}>
                <User className="w-8 h-8 mx-auto mb-2 text-green-400" />
                <p className="text-2xl font-bold text-green-400">
                  {filteredTimeline.filter(e => e.category === 'user').length}
                </p>
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>My Input</p>
              </div>
              
              <div className="text-center p-4 rounded-lg" style={{ background: 'rgba(251,146,60,0.15)', border: '1px solid rgba(251,146,60,0.3)' }}>
                <Users className="w-8 h-8 mx-auto mb-2 text-orange-400" />
                <p className="text-2xl font-bold text-orange-400">
                  {filteredTimeline.filter(e => e.event_type === 'FAMILY_NOTE').length}
                </p>
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>Family Notes</p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button onClick={handleExport} className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Export My Timeline
              </Button>
              <Button onClick={() => setShowMessages(!showMessages)} className="flex-1">
                <Send className="w-4 h-4 mr-2" />
                {showMessages ? 'Hide' : 'Show'} Messages
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Info Alert */}
        <Alert className="mb-6" style={{ background: 'rgba(37,99,235,0.1)', borderColor: 'rgba(37,99,235,0.4)' }}>
          <Brain className="w-4 h-4 text-blue-400" />
          <AlertDescription style={{ color: 'rgba(255,255,255,0.85)' }}>
            <strong>Common Ground:</strong> This timeline shows insights from your AI assistant (Poohbah), 
            your doctors, your family, and you. Everyone sees the same events but through their own lens.
          </AlertDescription>
        </Alert>

        {/* Secure Messaging */}
        {showMessages && (
          <div className="mb-6">
            <SecureMessageCenter userRole="patient" />
          </div>
        )}

        {/* Timeline */}
        <div className="space-y-4">
          {filteredTimeline.length === 0 ? (
            <Card className="soro-card shadow-lg">
              <CardContent className="pt-12 pb-12 text-center">
                <Calendar className="w-24 h-24 mx-auto mb-6" style={{ color: 'rgba(255,255,255,0.3)' }} />
                <p className="text-xl mb-2" style={{ color: 'rgba(255,255,255,0.7)' }}>No timeline events yet</p>
                <p style={{ color: 'rgba(255,255,255,0.5)' }}>
                  Your health journey will appear here as you interact with SORO
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredTimeline.map((event) => {
              const eventData = event.data || {};
              const aiPerspective = eventData.perspectives?.ai;
              const doctorPerspective = eventData.perspectives?.doctor;
              const patientPerspective = eventData.perspectives?.patient;
              const familyPerspective = eventData.perspectives?.family;

              return (
                <Card key={event.id} className="soro-card shadow-lg hover:shadow-xl transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        {getEventIcon(event.category)}
                        <div>
                          <CardTitle className="text-lg">
                            {event.event_type.replace(/_/g, ' ')}
                          </CardTitle>
                          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
                            {new Date(event.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      
                      <Badge className={
                        event.priority === 'critical' ? 'bg-red-500' :
                        event.priority === 'high' ? 'bg-orange-500' :
                        event.priority === 'medium' ? 'bg-yellow-500' :
                        'bg-green-500'
                      }>
                        {event.priority}
                      </Badge>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    {/* AI Perspective */}
                    {aiPerspective && (
                      <div className="rounded-lg p-4 border-l-4 border-purple-500" style={{ background: 'rgba(168,85,247,0.12)' }}>
                        <div className="flex items-center gap-2 mb-2">
                          <Brain className="w-4 h-4 text-purple-400" />
                          <span className="font-semibold text-purple-300">AI Analysis (Poohbah)</span>
                        </div>
                        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>
                          {aiPerspective.recommendation || aiPerspective.thought_process}
                        </p>
                        {aiPerspective.confidence && (
                          <div className="mt-2">
                            <span className="text-xs text-purple-400">
                              Confidence: {(aiPerspective.confidence * 100).toFixed(0)}%
                            </span>
                          </div>
                        )}
                        {!eventData.feedback?.helpful && (
                          <div className="flex gap-2 mt-3">
                            <Button size="sm" variant="outline" onClick={() => handleFeedback(event.id, true)} className="text-xs">
                              <ThumbsUp className="w-3 h-3 mr-1" /> Helpful
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleFeedback(event.id, false)} className="text-xs">
                              <ThumbsDown className="w-3 h-3 mr-1" /> Not Helpful
                            </Button>
                          </div>
                        )}
                        {eventData.feedback?.helpful !== undefined && (
                          <Badge className={eventData.feedback.helpful ? 'bg-green-500 mt-2' : 'bg-red-500 mt-2'}>
                            {eventData.feedback.helpful ? '✓ Marked Helpful' : '✗ Marked Not Helpful'}
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Doctor Perspective */}
                    {doctorPerspective && (
                      <div className="rounded-lg p-4 border-l-4 border-blue-500" style={{ background: 'rgba(37,99,235,0.12)' }}>
                        <div className="flex items-center gap-2 mb-2">
                          <Stethoscope className="w-4 h-4 text-blue-400" />
                          <span className="font-semibold text-blue-300">Doctor's View</span>
                        </div>
                        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>
                          {doctorPerspective.clinical_notes || doctorPerspective.override_reason}
                        </p>
                        {doctorPerspective.status && (
                          <Badge className="mt-2 bg-blue-600">{doctorPerspective.status}</Badge>
                        )}
                      </div>
                    )}

                    {/* Client Perspective */}
                    {patientPerspective && (
                      <div className="rounded-lg p-4 border-l-4 border-green-500" style={{ background: 'rgba(34,197,94,0.12)' }}>
                        <div className="flex items-center gap-2 mb-2">
                          <User className="w-4 h-4 text-green-400" />
                          <span className="font-semibold text-green-300">My Experience</span>
                          {patientPerspective.mood && (
                            <span className="text-xl ml-2">{getMoodEmoji(patientPerspective.mood)}</span>
                          )}
                        </div>
                        {patientPerspective.symptoms && (
                          <p className="text-sm mb-2" style={{ color: 'rgba(255,255,255,0.8)' }}>
                            <strong>Symptoms:</strong> {patientPerspective.symptoms}
                          </p>
                        )}
                        {patientPerspective.notes && (
                          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>{patientPerspective.notes}</p>
                        )}
                        {patientPerspective.severity_rating && (
                          <div className="mt-2">
                            <span className="text-xs text-green-400">Severity: {patientPerspective.severity_rating}/10</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Family Perspective */}
                    {familyPerspective && (
                      <div className="rounded-lg p-4 border-l-4 border-orange-500" style={{ background: 'rgba(251,146,60,0.12)' }}>
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="w-4 h-4 text-orange-400" />
                          <span className="font-semibold text-orange-300">Family Notes</span>
                        </div>
                        {familyPerspective.observation && (
                          <p className="text-sm mb-2" style={{ color: 'rgba(255,255,255,0.8)' }}>
                            <strong>Observation:</strong> {familyPerspective.observation}
                          </p>
                        )}
                        {familyPerspective.concerns && (
                          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>
                            <strong>Concerns:</strong> {familyPerspective.concerns}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Add Client Perspective Button */}
                    {!patientPerspective && event.category === 'ai_safety' && (
                      <div>
                        {showAddNote && selectedEvent === event.id ? (
                          <div className="rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(212,175,55,0.2)' }}>
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-semibold">Add Your Experience</h4>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setShowAddNote(false);
                                  setSelectedEvent(null);
                                }}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                            
                            <div className="space-y-3">
                              <div>
                                <label className="text-sm font-medium">How are you feeling?</label>
                                <select
                                  value={patientNote.mood}
                                  onChange={(e) => setPatientNote({...patientNote, mood: e.target.value})}
                                  className="w-full mt-1 rounded-md border-gray-300"
                                >
                                  <option value="">Select mood...</option>
                                  <option value="great">😊 Great</option>
                                  <option value="good">🙂 Good</option>
                                  <option value="okay">😐 Okay</option>
                                  <option value="bad">😟 Not Great</option>
                                  <option value="terrible">😢 Terrible</option>
                                </select>
                              </div>
                              
                              <div>
                                <label className="text-sm font-medium">Symptoms</label>
                                <Input
                                  value={patientNote.symptoms}
                                  onChange={(e) => setPatientNote({...patientNote, symptoms: e.target.value})}
                                  placeholder="e.g., headache, fatigue..."
                                  className="mt-1"
                                />
                              </div>
                              
                              <div>
                                <label className="text-sm font-medium">Your Notes</label>
                                <Textarea
                                  value={patientNote.notes}
                                  onChange={(e) => setPatientNote({...patientNote, notes: e.target.value})}
                                  placeholder="How did this feel? What happened?"
                                  className="mt-1"
                                  rows={3}
                                />
                              </div>
                              
                              <div>
                                <label className="text-sm font-medium">Severity (1-10)</label>
                                <Input
                                  type="number"
                                  min="1"
                                  max="10"
                                  value={patientNote.severity}
                                  onChange={(e) => setPatientNote({...patientNote, severity: parseInt(e.target.value)})}
                                  className="mt-1"
                                />
                              </div>
                              
                              <Button
                                onClick={() => handleAddPerspective(event.id)}
                                className="w-full bg-green-600 hover:bg-green-700"
                              >
                                <Plus className="w-4 h-4 mr-2" />
                                Add My Perspective
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            onClick={() => {
                              setShowAddNote(true);
                              setSelectedEvent(event.id);
                            }}
                            className="w-full"
                          >
                            <MessageSquare className="w-4 h-4 mr-2" />
                            Add My Experience
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}