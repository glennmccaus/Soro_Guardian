import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mic, MicOff, Volume2, AlertTriangle } from "lucide-react";

export default function VoiceCommandListener({ onEmergencyTriggered, isActive: parentIsActive }) {
  const [isListening, setIsListening] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [lastCommand, setLastCommand] = useState('');
  const [recognition, setRecognition] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingAction, setPendingAction] = useState(null); // {type: 'sms'|'appointment'|'medication', data: {...}, readback: '...'}
  
  const isRestartingRef = useRef(false);
  const shouldBeActiveRef = useRef(false);
  const restartTimeoutRef = useRef(null);
  const recognitionRef = useRef(null);
  const isStoppingRef = useRef(false);

  useEffect(() => {
    shouldBeActiveRef.current = isActive && !permissionDenied;
  }, [isActive, permissionDenied]);

  useEffect(() => {
    // Detect mobile device
    const checkMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    setIsMobile(checkMobile);

    // Check if browser supports speech recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = !checkMobile;
      recognizer.interimResults = true;
      recognizer.lang = 'en-US';

      recognizer.onstart = () => {
        setIsListening(true);
        setPermissionDenied(false);
        setErrorMessage('');
        isRestartingRef.current = false;
        isStoppingRef.current = false;
      };

      recognizer.onend = () => {
        setIsListening(false);
        
        // Clear any pending restart
        if (restartTimeoutRef.current) {
          clearTimeout(restartTimeoutRef.current);
          restartTimeoutRef.current = null;
        }
        
        // Only restart if we should be active, not stopping, and not already restarting
        if (shouldBeActiveRef.current && !isRestartingRef.current && !isStoppingRef.current) {
          isRestartingRef.current = true;
          
          // Longer delay on mobile to prevent constant chiming
          const restartDelay = checkMobile ? 3000 : 1000;
          
          restartTimeoutRef.current = setTimeout(() => {
            if (shouldBeActiveRef.current && recognitionRef.current && !isStoppingRef.current) {
              try {
                recognitionRef.current.start();
              } catch (e) {
                console.log('Could not restart recognition:', e.message);
                isRestartingRef.current = false;
              }
            } else {
              isRestartingRef.current = false;
            }
          }, restartDelay);
        } else {
          isRestartingRef.current = false;
        }
      };

      recognizer.onresult = async (event) => {
        // Don't process voice commands while user is typing in any input/textarea
        const activeEl = document.activeElement;
        if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable)) {
          return;
        }

        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript.toLowerCase().trim();
        
        setLastCommand(transcript);
        
        // If waiting for confirmation
        if (pendingAction && event.results[current].isFinal) {
          if (transcript.includes('send') || transcript.includes('confirm') || transcript.includes('yes') || transcript.includes('book')) {
            speakResponse(`Confirmed. Processing ${pendingAction.type}`);
            
            try {
              if (pendingAction.type === 'sms') {
                await fetch('/api/functions/smartSMS', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    to: pendingAction.data.to,
                    message: pendingAction.data.message,
                    priority: 'emergency'
                  })
                });
                speakResponse('Message sent');
              } else if (pendingAction.type === 'appointment') {
                const response = await fetch('/api/entities/Appointment/create', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(pendingAction.data)
                });
                if (response.ok) {
                  speakResponse('Appointment scheduled');
                } else {
                  speakResponse('Failed to schedule appointment');
                }
              } else if (pendingAction.type === 'medication') {
                const response = await fetch('/api/entities/MedicationReminder/create', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(pendingAction.data)
                });
                if (response.ok) {
                  speakResponse('Reminder set');
                } else {
                  speakResponse('Failed to set reminder');
                }
              }
              setPendingAction(null);
            } catch (error) {
              speakResponse(`Failed to process ${pendingAction.type}`);
            }
            return;
          } else if (transcript.includes('edit') || transcript.includes('change')) {
            speakResponse(`Please tell me the new ${pendingAction.type} details`);
            setPendingAction(null);
            return;
          } else if (transcript.includes('cancel') || transcript.includes('no')) {
            speakResponse(`${pendingAction.type} cancelled`);
            setPendingAction(null);
            return;
          }
        }
        
        // Check for SMS commands
        const isSMSCommand = transcript.includes('send sms') || transcript.includes('alert contacts') || 
                            transcript.includes('text') || transcript.includes('send message');
        
        if (isSMSCommand && event.results[current].isFinal) {
          const contacts = await fetch('/api/entities/EmergencyContact/list').then(r => r.json());
          const primaryContact = contacts.find(c => c.is_primary) || contacts[0];
          
          if (primaryContact) {
            // Get user profile for personalized message
            const userProfile = await fetch('/api/entities/MedicalProfile/list').then(r => r.json());
            const userName = userProfile[0]?.full_name || 'SORO user';
            
            const message = `🚨 Emergency: Voice-activated alert from SORO. ${userName} needs immediate assistance. Please check on them.`;
            
            setPendingAction({
              type: 'sms',
              data: {
                to: primaryContact.phone_number,
                message: message
              },
              readback: `Message to ${primaryContact.name}: ${message}`
            });
            
            speakResponse(`I've written a message to ${primaryContact.name}. It says: ${message}. Say send to send, or cancel to stop.`);
          }
          return;
        }
        
        // Check for appointment commands
        const isAppointment = transcript.includes('schedule') || transcript.includes('book appointment') || 
                              transcript.includes('make appointment');
        
        if (isAppointment && event.results[current].isFinal) {
          // Parse appointment details
          const doctors = await fetch('/api/entities/DoctorSpecialist/list').then(r => r.json());
          
          // Simple parsing - look for doctor name in transcript
          let selectedDoctor = doctors[0]; // Default to first doctor
          for (const doc of doctors) {
            if (transcript.includes(doc.doctor_name.toLowerCase())) {
              selectedDoctor = doc;
              break;
            }
          }
          
          // Default to tomorrow at 2pm
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          tomorrow.setHours(14, 0, 0, 0);
          
          const appointmentData = {
            title: 'Voice-scheduled appointment',
            doctor_name: selectedDoctor?.doctor_name || 'Your doctor',
            appointment_date: tomorrow.toISOString(),
            notes: `Created via voice command: ${transcript}`
          };
          
          setPendingAction({
            type: 'appointment',
            data: appointmentData,
            readback: `Appointment with ${appointmentData.doctor_name} tomorrow at 2 PM`
          });
          
          speakResponse(`I've scheduled an appointment with ${appointmentData.doctor_name} for tomorrow at 2 PM. Say book to confirm, or cancel to stop.`);
          return;
        }
        
        // Check for medication reminder commands
        const isMedReminder = transcript.includes('remind me') || transcript.includes('medication reminder') ||
                             transcript.includes('set reminder');
        
        if (isMedReminder && event.results[current].isFinal) {
          // Parse medication and time
          const medications = await fetch('/api/entities/Medication/list').then(r => r.json());
          
          // Look for medication name in transcript
          let selectedMed = medications[0];
          for (const med of medications) {
            if (transcript.includes(med.medication_name.toLowerCase())) {
              selectedMed = med;
              break;
            }
          }
          
          // Parse time from transcript (simple: look for numbers like "8", "noon", "evening")
          let reminderTime = '09:00';
          if (transcript.includes('morning') || transcript.includes('8')) reminderTime = '08:00';
          if (transcript.includes('noon') || transcript.includes('12')) reminderTime = '12:00';
          if (transcript.includes('evening') || transcript.includes('6')) reminderTime = '18:00';
          if (transcript.includes('night') || transcript.includes('9')) reminderTime = '21:00';
          
          const reminderData = {
            medication_id: selectedMed?.id,
            reminder_time: reminderTime,
            reminder_type: 'specific',
            is_active: true,
            days_of_week: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
          };
          
          setPendingAction({
            type: 'medication',
            data: reminderData,
            readback: `Daily reminder for ${selectedMed?.medication_name || 'medication'} at ${reminderTime}`
          });
          
          speakResponse(`I've set a daily reminder for ${selectedMed?.medication_name || 'your medication'} at ${reminderTime}. Say confirm to save, or cancel to stop.`);
          return;
        }
        
        // Check for full emergency commands
        const emergencyPhrases = [
          'hey soro get help',
          'hey soro emergency',
          'hey soro help me',
          'hey soro i need help',
          'hey soro call help',
          'soro get help',
          'soro emergency',
          'soro help me'
        ];

        const isEmergency = emergencyPhrases.some(phrase => transcript.includes(phrase));

        if (isEmergency && event.results[current].isFinal) {
          console.log('Emergency voice command detected:', transcript);
          speakResponse("Emergency alert activated. Help is on the way.");
          onEmergencyTriggered('voice_command', transcript);
          setLastCommand('✅ ' + transcript + ' - EMERGENCY TRIGGERED');
          
          setIsActive(false);
          shouldBeActiveRef.current = false;
          isStoppingRef.current = true;
          try {
            recognizer.stop();
          } catch (e) {
            // Ignore stop errors
          }
        }
      };

      recognizer.onerror = (event) => {
        console.log('Speech recognition error:', event.error);
        
        // Handle different error types
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          // User denied microphone permission
          setIsActive(false);
          setIsListening(false);
          setPermissionDenied(true);
          shouldBeActiveRef.current = false;
          isStoppingRef.current = true;
          setErrorMessage('Microphone access denied. Please enable permissions in your browser settings.');
        } else if (event.error === 'aborted') {
          // Recognition was aborted - this is normal during stop/restart, just log it
          console.log('Recognition aborted - this is normal during stop/restart');
          // Don't set error state for aborted errors
        } else if (event.error === 'no-speech') {
          // No speech detected - this is normal, don't show error
          console.log('No speech detected');
        } else if (event.error === 'audio-capture') {
          // Microphone not available
          setErrorMessage('Microphone not available. Please check your device.');
          setIsActive(false);
          setPermissionDenied(true);
        } else if (event.error === 'network') {
          // Network error - don't stop completely, just log
          console.log('Network error - recognition may be affected');
        } else {
          // Other unexpected errors
          console.log('Unexpected recognition error:', event.error);
          setErrorMessage(`Recognition error: ${event.error}`);
        }
        
        isRestartingRef.current = false;
      };

      setRecognition(recognizer);
      recognitionRef.current = recognizer;
    } else {
      setPermissionDenied(true);
      setErrorMessage('Voice recognition not supported in this browser');
    }

    return () => {
      shouldBeActiveRef.current = false;
      isStoppingRef.current = true;
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Silently handle
        }
      }
    };
  }, [onEmergencyTriggered]);

  useEffect(() => {
    if (parentIsActive !== undefined) {
      setIsActive(parentIsActive);
    }
  }, [parentIsActive]);

  useEffect(() => {
    if (!recognition) return;

    shouldBeActiveRef.current = isActive && !permissionDenied;

    if (isActive && !permissionDenied && !isListening && !isRestartingRef.current) {
      isRestartingRef.current = true;
      isStoppingRef.current = false;
      // Small initial delay before first start
      setTimeout(() => {
        try {
          if (shouldBeActiveRef.current && !isStoppingRef.current) {
            recognition.start();
          }
        } catch (e) {
          console.log('Could not start recognition:', e.message);
          isRestartingRef.current = false;
        }
      }, 500);
    } else if (!isActive || permissionDenied) {
      isStoppingRef.current = true;
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = null;
      }
      try {
        recognition.stop();
      } catch (e) {
        // Already stopped
      }
      setIsListening(false);
      isRestartingRef.current = false;
    }

  }, [isActive, recognition, permissionDenied, isListening]);

  const speakResponse = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.1;
      utterance.pitch = 1;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const toggleListening = () => {
    if (permissionDenied) {
      alert('Microphone access was denied. Please enable microphone permissions in your browser settings to use voice commands.');
      return;
    }
    
    setErrorMessage('');
    setIsActive(!isActive);
  };

  const testCommand = () => {
    speakResponse("Voice command system is working. Say 'Hey Soro get help' to trigger emergency assistance.");
  };

  return (
    <Card className="soro-card shadow-lg border-blue-100">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Volume2 className="w-5 h-5 text-blue-400" />
          Voice Command System
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isMobile && (
          <div className="p-4 rounded-lg border border-[rgba(212,175,55,0.3)]" style={{background:'rgba(212,175,55,0.08)'}}>
            <p className="text-sm text-white font-medium">
              📱 <strong>Mobile Mode:</strong> Voice commands use less aggressive listening to prevent system sounds. Tap "Enable" when you want to use voice commands.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between p-4 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
          <div>
            <p className="font-semibold text-white text-base">Hey Soro Voice Commands</p>
            <p className="text-sm text-gray-300 mt-1">
              Say "Hey Soro get help" to trigger emergency
            </p>
          </div>
          <Badge variant={isListening ? "success" : "secondary"} className="flex items-center gap-1 text-sm">
            {isListening ? (
              <>
                <Mic className="w-3 h-3 animate-pulse" />
                Listening
              </>
            ) : (
              <>
                <MicOff className="w-3 h-3" />
                {permissionDenied ? 'No Access' : 'Off'}
              </>
            )}
          </Badge>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-lg border border-[rgba(212,175,55,0.3)]" style={{background:'rgba(212,175,55,0.08)'}}>
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-[rgb(212,175,55)] mt-0.5 flex-shrink-0" />
              <p className="text-sm text-white font-medium">{errorMessage}</p>
            </div>
          </div>
        )}

        {isListening && lastCommand && (
          <div className="p-4 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
            <p className="text-xs text-[rgb(212,175,55)] font-medium mb-1">Last heard:</p>
            <p className="text-sm text-white italic font-medium">"{lastCommand}"</p>
          </div>
        )}

        {pendingAction && (
          <div className="p-4 rounded-lg border border-[rgba(212,175,55,0.3)]" style={{background:'rgba(212,175,55,0.08)'}}>
            <p className="text-sm font-bold text-white mb-2">
              {pendingAction.type === 'sms' && '📝 Message ready:'}
              {pendingAction.type === 'appointment' && '📅 Appointment ready:'}
              {pendingAction.type === 'medication' && '💊 Reminder ready:'}
            </p>
            <p className="text-sm text-gray-300 italic mb-3">"{pendingAction.readback}"</p>
            <p className="text-xs text-gray-400">
              Say "{pendingAction.type === 'sms' ? 'send' : 'confirm'}", "edit", or "cancel"
            </p>
          </div>
        )}

        <div className="p-4 rounded-lg border border-[rgba(255,255,255,0.1)] space-y-2" style={{background:'rgba(255,255,255,0.06)'}}>
          <p className="font-semibold text-base text-white">Voice Commands:</p>
          <ul className="text-sm text-gray-300 space-y-1 font-medium">
            <li><strong>Emergency:</strong></li>
            <li>• "Hey Soro get help" - Full emergency</li>
            <li>• "Hey Soro send SMS" - Alert contacts</li>
            <li className="mt-2"><strong>Appointments:</strong></li>
            <li>• "Schedule appointment with Dr [name]"</li>
            <li>• "Book appointment tomorrow"</li>
            <li className="mt-2"><strong>Medications:</strong></li>
            <li>• "Remind me [medication] at [time]"</li>
            <li>• "Set reminder for evening medication"</li>
            <li className="mt-2"><strong>Confirm:</strong></li>
            <li>• "Send" / "Confirm" / "Yes" / "Book"</li>
            <li>• "Edit" / "Cancel" / "No"</li>
          </ul>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={toggleListening}
            variant={isActive ? "destructive" : "default"}
            className="flex-1 soro-btn text-base font-semibold"
          >
            {isActive ? (
              <>
                <MicOff className="w-4 h-4 mr-2" />
                Turn Off Voice Commands
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 mr-2" />
                Turn On Voice Commands
              </>
            )}
          </Button>
          
          {isActive && !permissionDenied && (
            <Button
              variant="outline"
              onClick={testCommand}
              className="soro-btn-gold"
            >
              <Volume2 className="w-4 h-4 mr-2" />
              Test
            </Button>
          )}
        </div>

        {!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) && (
          <div className="p-4 rounded-lg border border-[rgba(212,175,55,0.3)]" style={{background:'rgba(212,175,55,0.08)'}}>
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-[rgb(212,175,55)] mt-0.5" />
              <p className="text-sm text-white font-medium">
                Voice commands are not supported in this browser. Try Chrome, Edge, or Safari.
              </p>
            </div>
          </div>
        )}

        <div className="text-sm p-4 rounded-lg border border-[rgba(255,255,255,0.1)]" style={{background:'rgba(255,255,255,0.06)'}}>
          <p className="font-medium mb-2 text-white">How it works:</p>
          <p className="text-gray-300">
            {isMobile 
              ? "On mobile, voice commands activate when you tap 'Turn On'. The system will listen for emergency phrases with reduced restarts to avoid system sounds."
              : "Soro continuously listens for emergency voice commands. When you say 'Hey Soro get help', it automatically triggers your emergency system, notifies your contacts, and shares your location."
            }
          </p>
        </div>
      </CardContent>
    </Card>
  );
}