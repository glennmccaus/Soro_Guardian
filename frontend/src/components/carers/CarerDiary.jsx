import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { BookOpen, Mic, Save, AlertTriangle, Calendar, Trash2 } from "lucide-react";
import { format } from 'date-fns';

export default function CarerDiary({ patientEmail, carerName }) {
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState({
    note_text: '',
    note_category: 'general',
    is_concern: false
  });
  const [isRecording, setIsRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadNotes();
  }, [patientEmail]);

  const loadNotes = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      const allNotes = await base44.entities.CarerNotes.filter({ 
        patient_email: patientEmail,
        carer_email: user.email 
      });
      setNotes(allNotes.sort((a, b) => new Date(b.recorded_date) - new Date(a.recorded_date)));
    } catch (error) {
      console.error("Error loading notes:", error);
    }
    setIsLoading(false);
  };

  const handleVoiceInput = async () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice input not supported in your browser. Please type your note.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onstart = () => {
      setIsRecording(true);
    };
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setNewNote(prev => ({ ...prev, note_text: prev.note_text + ' ' + transcript }));
    };
    
    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsRecording(false);
    };
    
    recognition.onend = () => {
      setIsRecording(false);
    };
    
    recognition.start();
  };

  const handleSaveNote = async () => {
    if (!newNote.note_text.trim()) return;
    
    setIsSaving(true);
    try {
      const user = await base44.auth.me();
      await base44.entities.CarerNotes.create({
        patient_email: patientEmail,
        carer_email: user.email,
        carer_name: carerName,
        note_text: newNote.note_text.trim(),
        note_category: newNote.note_category,
        is_concern: newNote.is_concern,
        recorded_date: new Date().toISOString()
      });
      
      setNewNote({ note_text: '', note_category: 'general', is_concern: false });
      loadNotes();
    } catch (error) {
      console.error("Error saving note:", error);
    }
    setIsSaving(false);
  };

  const handleDeleteNote = async (noteId) => {
    if (confirm("Delete this note?")) {
      try {
        await base44.entities.CarerNotes.delete(noteId);
        loadNotes();
      } catch (error) {
        console.error("Error deleting note:", error);
      }
    }
  };

  const categoryColors = {
    mood: "bg-purple-100 text-purple-800",
    sleep: "bg-blue-100 text-blue-800",
    medication: "bg-green-100 text-green-800",
    activity: "bg-orange-100 text-orange-800",
    symptoms: "bg-red-100 text-red-800",
    general: "bg-gray-100 text-gray-800"
  };

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-blue-600" />
          Carers Diary and Observations
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4 p-4 bg-blue-50 rounded-lg">
          <div className="flex items-center justify-between">
            <p className="font-medium text-gray-900">Add New Observation</p>
            <Button
              onClick={handleVoiceInput}
              disabled={isRecording}
              size="sm"
              variant="outline"
              className={isRecording ? "bg-red-100 border-red-300" : ""}
            >
              <Mic className={`w-4 h-4 mr-2 ${isRecording ? 'animate-pulse' : ''}`} />
              {isRecording ? 'Listening...' : 'Voice Input'}
            </Button>
          </div>

          <Textarea
            placeholder="E.g., Admin seems really down today, must watch that or Admin slept 14 hours today, thats not usual"
            value={newNote.note_text}
            onChange={(e) => setNewNote({...newNote, note_text: e.target.value})}
            className="min-h-24"
          />

          <div className="flex flex-wrap gap-3">
            <Select
              value={newNote.note_category}
              onValueChange={(value) => setNewNote({...newNote, note_category: value})}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General</SelectItem>
                <SelectItem value="mood">Mood</SelectItem>
                <SelectItem value="sleep">Sleep</SelectItem>
                <SelectItem value="medication">Medication</SelectItem>
                <SelectItem value="activity">Activity</SelectItem>
                <SelectItem value="symptoms">Symptoms</SelectItem>
              </SelectContent>
            </Select>

            <Button
              onClick={() => setNewNote({...newNote, is_concern: !newNote.is_concern})}
              variant={newNote.is_concern ? "destructive" : "outline"}
              size="sm"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              {newNote.is_concern ? 'Concern Flagged' : 'Flag as Concern'}
            </Button>

            <Button
              onClick={handleSaveNote}
              disabled={!newNote.note_text.trim() || isSaving}
              className="ml-auto bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Save className="w-4 h-4 mr-2" />
              {isSaving ? 'Saving...' : 'Save Note'}
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-semibold text-gray-900">Recent Observations ({notes.length})</h4>
          
          {isLoading ? (
            <p className="text-gray-600 text-center py-4">Loading notes...</p>
          ) : notes.length > 0 ? (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {notes.map((note) => (
                <div 
                  key={note.id} 
                  className={`p-4 rounded-lg border ${
                    note.is_concern 
                      ? 'bg-red-50 border-red-200' 
                      : 'bg-white border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge className={categoryColors[note.note_category]}>
                        {note.note_category}
                      </Badge>
                      {note.is_concern && (
                        <Badge variant="destructive" className="flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Concern
                        </Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteNote(note.id)}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <p className="text-gray-900 mb-2">{note.note_text}</p>
                  
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(note.recorded_date), 'MMM d, yyyy h:mm a')}
                    <span className="mx-2">•</span>
                    by {note.carer_name}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <BookOpen className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p>No observations yet</p>
              <p className="text-xs mt-1">Start documenting your observations above</p>
            </div>
          )}
        </div>

        <Alert className="bg-blue-50 border-blue-200">
          <AlertDescription className="text-blue-900 text-sm">
            Diary Tips: Document changes in mood, sleep patterns, medication adherence, unusual symptoms, or anything noteworthy. This helps track patterns over time.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}