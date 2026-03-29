import React, { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuthority } from "@/components/AuthorityContext";
import { useAuthorityGuard, CriticalAction } from "@/components/AuthorityGuard";
import SafetyMonitor from "@/components/ai/SafetyMonitor";
import { useCommonGround } from "@/components/commonground/CommonGroundContext";
import { 
  Bot, 
  Send, 
  Mic, 
  MicOff, 
  User, 
  Sparkles,
  AlertTriangle,
  Heart,
  Loader2,
  RefreshCw,
  Volume2,
  Activity,
  Shield,
  ThumbsUp,
  ThumbsDown,
  Brain,
  FileText
} from "lucide-react";

export default function AIHealthAssistant() {
  const { 
    authorityLevel,
    logAudit,
    AuthorityLevel 
  } = useAuthority();
  
  const { canPerform, enforceGuard } = useAuthorityGuard();
  const { logAIReasoning, provideFeedback, exportTimeline } = useCommonGround();

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "👋 Hello! I'm SORO, your AI health assistant with access to your medical profile, medications, and appointments. I'm here to help coordinate your care - not diagnose. How can I help?",
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [contextLoaded, setContextLoaded] = useState(null);
  const [recognition, setRecognition] = useState(null);
  const [usageStats, setUsageStats] = useState(null);
  const [showUsagePanel, setShowUsagePanel] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [soroState, setSoroState] = useState('calm'); // calm, thinking, emergency, night, listening, concerned, reassuring, alert, celebrating
  const [audioLevel, setAudioLevel] = useState(0);
  const [colorShift, setColorShift] = useState(0);
  const [lightPositions, setLightPositions] = useState([
    { x: 25, y: 30 },
    { x: 75, y: 30 },
    { x: 50, y: 50 },
    { x: 50, y: 70 },
    { x: 30, y: 60 },
    { x: 70, y: 60 }
  ]);
  const [lastSafetyCheck, setLastSafetyCheck] = useState(null);
  const [driftAnalysis, setDriftAnalysis] = useState(null);
  const [pendingAppointment, setPendingAppointment] = useState(null);
  const [priceComparison, setPriceComparison] = useState(null);
  const [showReasoning, setShowReasoning] = useState({});
  const [rippleActive, setRippleActive] = useState(false);
  const [realEmergencyActive, setRealEmergencyActive] = useState(false);
  const [paramedicsCalled, setParamedicsCalled] = useState(false);
  
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);

  // Detect time of day for auto-dimming
  useEffect(() => {
    const updateSoroState = () => {
      const hour = new Date().getHours();
      if (hour >= 22 || hour < 6) {
        if (soroState !== 'emergency' && soroState !== 'listening') {
          setSoroState('night');
        }
      } else if (soroState === 'night') {
        setSoroState('calm');
      }
    };

    updateSoroState();
    const interval = setInterval(updateSoroState, 60000);
    return () => clearInterval(interval);
  }, [soroState]);

  // Dramatic color shifting and dynamic movement
  useEffect(() => {
    const interval = setInterval(() => {
      setColorShift(prev => (prev + 3) % 360); // Faster, more dramatic shifts

      // Bounce lights around dynamically - FULL BOX RANGE
      setLightPositions(prev => prev.map((pos, i) => {
        const speed = 0.5 + (i * 0.2);
        const timeOffset = i * 1000;
        const time = (Date.now() + timeOffset) / 1000;

        return {
          x: 50 + Math.sin(time * speed) * 40 + Math.cos(time * speed * 0.7) * 30,
          y: 50 + Math.cos(time * speed) * 40 + Math.sin(time * speed * 0.5) * 30
        };
      }));
    }, 50); // Much faster updates
    return () => clearInterval(interval);
  }, []);

  // Audio reactivity - monitor microphone when listening
  useEffect(() => {
    if (isListening) {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        const microphone = audioContext.createMediaStreamSource(stream);
        analyser.fftSize = 256;
        microphone.connect(analyser);
        
        audioContextRef.current = audioContext;
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        
        const checkAudio = () => {
          if (analyserRef.current) {
            analyser.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            setAudioLevel(average / 255);
            requestAnimationFrame(checkAudio);
          }
        };
        checkAudio();
      }).catch(err => console.log('Mic access error:', err));
    } else {
      setAudioLevel(0);
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    }
  }, [isListening]);

  useEffect(() => {
    // Initialize speech recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = false;
      recognizer.interimResults = false;
      recognizer.lang = 'en-US';

      recognizer.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(transcript);
        setIsListening(false);
      };

      recognizer.onerror = () => {
        setIsListening(false);
      };

      recognizer.onend = () => {
        setIsListening(false);
      };

      setRecognition(recognizer);
    }

    scrollToBottom();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleVoiceInput = () => {
    if (!recognition) {
      alert('Voice input not supported in this browser');
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
      setSoroState('calm');
    } else {
      recognition.start();
      setIsListening(true);
      setSoroState('listening');
    }
  };

  const speakResponse = (text) => {
    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      // Use a female voice if available
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.name.includes('Female') || 
        voice.name.includes('Karen') || 
        voice.name.includes('Victoria') ||
        voice.name.includes('Samantha')
      );
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }
      
      utterance.onstart = () => {
        setIsSpeaking(true);
        if (soroState === 'calm' || soroState === 'night') setSoroState('thinking');
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        const hour = new Date().getHours();
        setSoroState((hour >= 22 || hour < 6) ? 'night' : 'calm');
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        const hour = new Date().getHours();
        setSoroState((hour >= 22 || hour < 6) ? 'night' : 'calm');
      };
      
      window.speechSynthesis.speak(utterance);
    }
  };

  // Trigger ripple effect
  const triggerRipple = () => {
    setRippleActive(true);
    setTimeout(() => setRippleActive(false), 1000);
  };

  // Check for real emergency (not practice/test)
  useEffect(() => {
    const checkEmergency = async () => {
      try {
        const recentEvents = await base44.entities.BlackBoxEvent.list();
        const lastHour = recentEvents.filter(e => 
          new Date(e.timestamp).getTime() > Date.now() - 3600000 &&
          e.severity_level === 'critical' &&
          !e.notes?.includes('TEST') &&
          !e.notes?.includes('PRACTICE')
        );
        
        const hasRealEmergency = lastHour.length > 0 && !lastHour[0].response_received;
        setRealEmergencyActive(hasRealEmergency);
        
        // Check if paramedics were actually called
        const paramedicEvents = lastHour.filter(e => 
          e.notes?.includes('paramedic') || 
          e.notes?.includes('ambulance') ||
          e.notes?.includes('000')
        );
        setParamedicsCalled(paramedicEvents.length > 0);
      } catch (error) {
        console.log('Could not check emergency status');
      }
    };
    
    checkEmergency();
    const interval = setInterval(checkEmergency, 10000);
    return () => clearInterval(interval);
  }, []);

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    // Trigger ripple on send
    triggerRipple();

    // Check authority via central guard
    if (!canPerform(CriticalAction.AI_RESPONSE)) {
      const errorMessage = {
        role: 'system',
        content: '🔒 AI assistance is currently disabled. A human has control.',
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
      return;
    }

    const userMessage = {
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    
    // Log user query
    await logAudit('ai_query', { 
      query: inputMessage.substring(0, 100),
      authority: authorityLevel 
    }, 'info');

    setInputMessage('');
    setIsLoading(true);

    try {
      // Build conversation history for context
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const { data } = await base44.functions.invoke('geminiHealthAssistant', {
        message: inputMessage,
        conversationHistory
      });

      if (data.error) {
        // Rate limited or blocked
        const errorMessage = {
          role: 'assistant',
          content: data.message || data.error,
          timestamp: new Date(),
          isError: true
        };
        setMessages(prev => [...prev, errorMessage]);
        
        if (data.usage) {
          setUsageStats(data.usage);
        }
        
        setIsLoading(false);
        return;
      }

      if (data.blocked) {
        // Medical advice attempt blocked
        const blockedMessage = {
          role: 'assistant',
          content: data.response,
          timestamp: new Date(),
          isBlocked: true
        };
        setMessages(prev => [...prev, blockedMessage]);
        speakResponse(data.response);
        setIsLoading(false);
        return;
      }

      // Check if AI suggested an appointment
      if (data.response.includes('APPOINTMENT_SUGGESTION|')) {
        const suggestionPart = data.response.split('APPOINTMENT_SUGGESTION|')[1];
        const parts = suggestionPart.split('|');
        
        if (parts.length >= 4) {
          const [doctor, date, time, reason] = parts;
          setPendingAppointment({
            doctor_name: doctor.trim(),
            appointment_date: `${date.trim()}T${time.trim()}:00`,
            title: reason.trim(),
            notes: 'Suggested by AI assistant'
          });
          
          // Clean message without the code
          const cleanMessage = data.response.split('APPOINTMENT_SUGGESTION|')[0].trim();
          
          const assistantMessage = {
            role: 'assistant',
            content: cleanMessage + '\n\n*Please review the suggested appointment below.*',
            timestamp: new Date(),
            hasAppointmentSuggestion: true
          };
          setMessages(prev => [...prev, assistantMessage]);
        } else {
          const assistantMessage = {
            role: 'assistant',
            content: data.response,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        }
      } 
      // Check if AI suggested price comparison
      else if (data.response.includes('PRICE_COMPARE|')) {
        const medicationName = data.response.split('PRICE_COMPARE|')[1]?.trim();
        
        if (medicationName) {
          // Clean message without the code
          const cleanMessage = data.response.split('PRICE_COMPARE|')[0].trim();
          
          const assistantMessage = {
            role: 'assistant',
            content: cleanMessage + '\n\n*Comparing prices now...*',
            timestamp: new Date(),
            hasPriceComparison: true
          };
          setMessages(prev => [...prev, assistantMessage]);
          
          // Fetch price comparison
          const priceData = await base44.functions.invoke('compareMedicationPrices', {
            medication_name: medicationName
          });
          
          setPriceComparison(priceData.data);
        } else {
          const assistantMessage = {
            role: 'assistant',
            content: data.response,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        }
      } 
      else {
        // Log AI reasoning to Common Ground
        let commonGroundId = null;
        if (data.reasoning || data.safety_check || data.confidence) {
          const cgEvent = await logAIReasoning({
            thought_process: data.reasoning?.thought_process || 'AI response generated',
            data_sources: data.context_loaded ? ['medical_profile', 'medications', 'appointments'] : ['conversation'],
            confidence: data.confidence || 0.85,
            alternatives: data.reasoning?.alternatives || [],
            recommendation: data.response,
            chain: data.reasoning?.chain || []
          });
          commonGroundId = cgEvent?.id;
        }
        
        const assistantMessage = {
          id: Date.now(),
          role: 'assistant',
          content: data.response,
          timestamp: new Date(),
          reasoning: data.reasoning || {
            thought_process: 'AI analysis of patient data and query',
            data_sources: data.context_loaded ? ['medical_profile', 'medications', 'appointments'] : ['conversation'],
            confidence: data.confidence || 0.85
          },
          commonGroundId: commonGroundId
        };
        setMessages(prev => [...prev, assistantMessage]);
      }
      
      setContextLoaded(data.context_loaded);

      if (data.usage) {
        setUsageStats(data.usage);
      }

      // Store safety check and drift analysis
      if (data.safety_check) {
        setLastSafetyCheck(data.safety_check);
      }
      if (data.drift_analysis) {
        setDriftAnalysis(data.drift_analysis);
      }

      // Log successful AI response
      await logAudit('ai_response', {
        response_length: data.response.length,
        context_loaded: !!data.context_loaded,
        safety_action: data.safety_check?.action,
        drift_score: data.drift_analysis?.driftScore
      }, 'info');

      // Update Soro's visual state based on AI's emotion
      if (data.soro_state) {
        setSoroState(data.soro_state);
        // Return to calm after speaking
        setTimeout(() => {
          const hour = new Date().getHours();
          setSoroState((hour >= 22 || hour < 6) ? 'night' : 'calm');
        }, 8000);
      }

      // Auto-speak response
      speakResponse(data.response);

    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage = {
        role: 'assistant',
        content: "I'm having trouble connecting. Please try again.",
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    }

    setIsLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      triggerRipple();
      sendMessage();
    }
  };

  const clearConversation = () => {
    if (confirm('Clear this conversation? This cannot be undone.')) {
      setMessages([
        {
          role: 'assistant',
          content: "👋 Hello! I'm SORO, your AI health assistant with access to your medical profile, medications, and appointments. I'm here to help coordinate your care - not diagnose. How can I help?",
          timestamp: new Date()
        }
      ]);
      setContextLoaded(null);
      setPendingAppointment(null);
      setPriceComparison(null);
    }
  };

  const handleFeedback = async (messageId, helpful) => {
    const message = messages.find(m => m.id === messageId);
    if (!message?.commonGroundId) return;
    
    await provideFeedback(message.commonGroundId, {
      helpful,
      accurate: helpful,
      comment: helpful ? 'Helpful response' : 'Not helpful',
      user: 'patient'
    });
    
    setMessages(prev => prev.map(m => 
      m.id === messageId ? { ...m, feedbackGiven: helpful } : m
    ));
  };

  const toggleReasoning = (messageId) => {
    setShowReasoning(prev => ({
      ...prev,
      [messageId]: !prev[messageId]
    }));
  };

  const handleExportTimeline = () => {
    const exported = exportTimeline('medical_record', {});
    const blob = new Blob([JSON.stringify(exported, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `soro_commonground_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const confirmAppointment = async () => {
    try {
      await base44.entities.Appointment.create(pendingAppointment);
      
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '✅ Appointment booked successfully! You can view it in your Appointments page.',
        timestamp: new Date()
      }]);
      
      setPendingAppointment(null);
    } catch (error) {
      alert('Failed to book appointment. Please try again.');
    }
  };

  const rejectAppointment = () => {
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: 'No problem! Would you like me to suggest a different time?',
      timestamp: new Date()
    }]);
    setPendingAppointment(null);
  };

  const quickActions = [
    "Check my medication supply",
    "Book a doctor's appointment",
    "When should I take my evening medications?",
    "What are my upcoming appointments?",
    "Explain my cardiac medication side effects",
    "Help me prepare for my next appointment"
  ];

  const handleQuickAction = (action) => {
    setInputMessage(action);
    inputRef.current?.focus();
  };

  // Generate VIBRANT, SATURATED colors with dramatic shifting
  const getVibrancyColor = (baseHue, shift, opacity, index) => {
    const hue = (baseHue + shift + (index * 30)) % 360;
    const saturation = 100;
    const lightness = 70 + Math.sin(Date.now() / 500 + index) * 15; // Brighter
    return `hsla(${hue}, ${saturation}%, ${lightness}%, ${Math.min(1, opacity * 1.8)})`; // 1.8x brighter
  };

  // Get Soro's light configuration based on state with voice reactivity
  const getSoroLights = () => {
    const voiceScale = 1 + (audioLevel * 0.3); // Scale lights with voice
    const rippleScale = rippleActive ? 1.15 : 1;
    
    // REAL EMERGENCY - Piercing focused red/orange ONLY
    if (realEmergencyActive && soroState !== 'thinking') {
      return {
        lights: lightPositions.slice(0, 4).map((pos, i) => ({
          size: 220 + i * 20,
          blur: 'blur-2xl',
          color: i % 2 === 0 ? 'rgba(220, 38, 38, 0.95)' : 'rgba(234, 88, 12, 0.95)',
          position: { top: `${pos.y}%`, left: `${pos.x}%` }
        })),
        animation: 'none'
      };
    }
    
    switch (soroState) {
      case 'emergency':
        return {
          lights: lightPositions.slice(0, 3).map((pos, i) => ({
            size: 180 + i * 40,
            blur: 'blur-3xl',
            color: getVibrancyColor(10 + i * 10, colorShift * 5, 0.95, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: 'none'
        };
      case 'concerned':
        return {
          lights: lightPositions.map((pos, i) => ({
            size: 190 + (i % 2) * 40,
            blur: 'blur-3xl',
            color: getVibrancyColor(25 + i * 10, colorShift * 2, 0.9, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: 'none'
        };
      case 'reassuring':
        return {
          lights: lightPositions.map((pos, i) => ({
            size: 200 + (i % 2) * 40,
            blur: 'blur-3xl',
            color: getVibrancyColor(140 + i * 15, colorShift * 2, 0.95, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: 'none'
        };
      case 'alert':
        return {
          lights: lightPositions.map((pos, i) => ({
            size: 210 + (i % 2) * 50,
            blur: 'blur-3xl',
            color: getVibrancyColor(0 + i * 10, colorShift * 3, 0.95, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: 'none'
        };
      case 'celebrating':
        return {
          lights: lightPositions.map((pos, i) => ({
            size: 200 + (i % 2) * 50,
            blur: 'blur-3xl',
            color: getVibrancyColor(280 + i * 40, colorShift * 4, 0.95, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: 'none'
        };
      case 'listening':
        return {
          lights: lightPositions.map((pos, i) => ({
            size: (200 + (i % 2) * 50) * voiceScale,
            blur: 'blur-3xl',
            color: getVibrancyColor(170 + i * 25, colorShift * 3, 0.9 + audioLevel * 0.1, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: 'none'
        };
      case 'thinking':
        const scale = isSpeaking ? voiceScale : 1;
        // If speaking during real emergency, show pastels briefly
        if (realEmergencyActive) {
          return {
            lights: lightPositions.map((pos, i) => ({
              size: (190 + (i % 2) * 40) * scale * rippleScale,
              blur: 'blur-3xl',
              color: getVibrancyColor(260 + i * 30, colorShift * 2, 0.95, i),
              position: { top: `${pos.y}%`, left: `${pos.x}%` }
            })),
            animation: 'none'
          };
        }
        return {
          lights: lightPositions.map((pos, i) => ({
            size: (190 + (i % 2) * 40) * scale * rippleScale,
            blur: 'blur-3xl',
            color: getVibrancyColor(260 + i * 30, colorShift * 2, 0.95, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: 'none'
        };
      case 'night':
        return {
          lights: lightPositions.map((pos, i) => ({
            size: 150 + (i % 2) * 30,
            blur: 'blur-3xl',
            color: getVibrancyColor(220 + i * 15, colorShift, 0.5, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: 'none'
        };
      default: // calm
        return {
          lights: lightPositions.map((pos, i) => ({
            size: (240 + (i % 2) * 60) * rippleScale,
            blur: 'blur-3xl',
            color: getVibrancyColor(180 + i * 40, colorShift * 2, 1.0, i),
            position: { top: `${pos.y}%`, left: `${pos.x}%` }
          })),
          animation: rippleActive ? 'waterRipple' : 'none'
        };
    }
  };

  const soroLights = getSoroLights();

  return (
    <div 
      className="h-screen p-4 md:p-8 relative overflow-hidden" 
      style={{
        backgroundColor: 'rgb(10, 14, 39)',
        animation: paramedicsCalled ? 'paramedicFlash 2s ease-in-out infinite' : 'none'
      }}
    >

      <style>{`
        @keyframes waterRipple {
          0% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.9;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.15);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.9;
          }
        }

        @keyframes paramedicFlash {
          0%, 100% {
            background-color: rgb(10, 14, 39);
          }
          25% {
            background-color: rgba(10, 14, 39, 0.95);
            box-shadow: inset 0 0 100px rgba(220, 38, 38, 0.15);
          }
          50% {
            background-color: rgb(10, 14, 39);
          }
          75% {
            background-color: rgba(10, 14, 39, 0.95);
            box-shadow: inset 0 0 100px rgba(59, 130, 246, 0.15);
          }
        }

        @keyframes emergencyPulse {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.9;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.3);
            opacity: 1;
          }
        }

        @keyframes listeningPulse {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.8;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.1);
            opacity: 1;
          }
        }

        @keyframes activeRipple {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.7;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.15);
            opacity: 0.9;
          }
        }
        
        @keyframes organicFloat {
          0% {
            transform: translate(-50%, -50%) scale(1) rotate(0deg);
          }
          25% {
            transform: translate(calc(-50% + 12px), calc(-50% - 8px)) scale(1.02) rotate(1deg);
          }
          50% {
            transform: translate(calc(-50% + 5px), calc(-50% + 10px)) scale(0.98) rotate(-1deg);
          }
          75% {
            transform: translate(calc(-50% - 8px), calc(-50% - 5px)) scale(1.01) rotate(0.5deg);
          }
          100% {
            transform: translate(-50%, -50%) scale(1) rotate(0deg);
          }
        }

        @keyframes nightBreathing {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.4;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.015);
            opacity: 0.5;
          }
        }

        @keyframes concernedSway {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1) rotate(0deg);
            opacity: 0.7;
          }
          25% {
            transform: translate(calc(-50% - 8px), calc(-50% + 5px)) scale(0.98) rotate(-2deg);
            opacity: 0.75;
          }
          75% {
            transform: translate(calc(-50% + 8px), calc(-50% + 5px)) scale(0.98) rotate(2deg);
            opacity: 0.75;
          }
        }

        @keyframes reassuringGlow {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.8;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.08);
            opacity: 1;
          }
        }

        @keyframes alertPulse {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.8;
          }
          25% {
            transform: translate(-50%, -50%) scale(1.15);
            opacity: 1;
          }
          50% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.8;
          }
          75% {
            transform: translate(-50%, -50%) scale(1.15);
            opacity: 1;
          }
        }

        @keyframes celebrationBounce {
          0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.9; }
          25%  { transform: scale(1.1) rotate(5deg);  opacity: 1; }
          75%  { transform: scale(1.1) rotate(-5deg); opacity: 1; }
        }

        /* ── SORO SOUL — AI Health Assistant ── */

        /* Happy idle — orb 1: wide organic wander */
        @keyframes aisoroWander1 {
          0%   { transform: translate(-50%,-50%) translate(0px,0px) scale(1); }
          15%  { transform: translate(-50%,-50%) translate(-70px,-48px) scale(1.08); }
          30%  { transform: translate(-50%,-50%) translate(62px,-60px) scale(0.92); }
          45%  { transform: translate(-50%,-50%) translate(75px,40px) scale(1.1); }
          60%  { transform: translate(-50%,-50%) translate(-50px,70px) scale(0.95); }
          75%  { transform: translate(-50%,-50%) translate(-72px,15px) scale(1.06); }
          90%  { transform: translate(-50%,-50%) translate(25px,-55px) scale(1.03); }
          100% { transform: translate(-50%,-50%) translate(0px,0px) scale(1); }
        }
        /* Happy idle — orb 2: counter-wander */
        @keyframes aisoroWander2 {
          0%   { transform: translate(-50%,-50%) translate(55px,-40px) scale(1); }
          20%  { transform: translate(-50%,-50%) translate(-65px,58px) scale(1.12); }
          40%  { transform: translate(-50%,-50%) translate(70px,65px) scale(0.88); }
          60%  { transform: translate(-50%,-50%) translate(-45px,-70px) scale(1.08); }
          80%  { transform: translate(-50%,-50%) translate(65px,-25px) scale(0.94); }
          100% { transform: translate(-50%,-50%) translate(55px,-40px) scale(1); }
        }
        /* Happy idle — orb 3: slowest arc */
        @keyframes aisoroWander3 {
          0%   { transform: translate(-50%,-50%) translate(-40px,55px) scale(1); }
          25%  { transform: translate(-50%,-50%) translate(70px,-58px) scale(1.1); }
          50%  { transform: translate(-50%,-50%) translate(-70px,-40px) scale(0.9); }
          75%  { transform: translate(-50%,-50%) translate(45px,70px) scale(1.07); }
          100% { transform: translate(-50%,-50%) translate(-40px,55px) scale(1); }
        }
        /* Focused: centred reactive pulse */
        @keyframes aisoroFocusPulse {
          0%, 100% { transform: translate(-50%,-50%) scale(1);    opacity: 0.92; }
          50%       { transform: translate(-50%,-50%) scale(1.2);  opacity: 1; }
        }
        /* Thinking swirl */
        @keyframes aisoroThink {
          0%   { transform: translate(-50%,-50%) rotate(0deg)   scale(1); }
          50%  { transform: translate(-50%,-50%) rotate(180deg) scale(1.15); }
          100% { transform: translate(-50%,-50%) rotate(360deg) scale(1); }
        }
        /* Emergency pulse */
        @keyframes aisoroAlert {
          0%, 100% { transform: translate(-50%,-50%) scale(1);    opacity: 0.88; }
          50%       { transform: translate(-50%,-50%) scale(1.28); opacity: 1; }
        }
        /* Ripple expand */
        @keyframes aisoroRipple {
          0%   { transform: translate(-50%,-50%) scale(1);  opacity: 0.8; }
          100% { transform: translate(-50%,-50%) scale(18); opacity: 0; }
        }
      `}</style>

      <div className="max-w-5xl mx-auto space-y-4 relative z-10">
        {/* Header - Compact with logo left of title */}
        <div className="border-2 border-[rgb(212,175,55)] rounded-t-2xl p-4 shadow-2xl">
          <div className="flex items-center gap-3">
            <img
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696231995c22aa3ee7201cd6/2f1e76769_image_1761431001353.jpg"
              alt="SORO"
              className="w-12 h-12 rounded-full object-cover shadow-lg border-2 border-[rgb(212,175,55)] flex-shrink-0"
            />
            <div className="flex-1">
              <h1 className="text-2xl font-bold soro-gold-text flex items-center gap-2">
                <Bot className="w-6 h-6 text-blue-600" />
                AI Health Assistant
                <Sparkles className="w-5 h-5 text-yellow-500 animate-pulse" />
              </h1>
              {usageStats && (
                <p className="text-xs text-gray-400 mt-1">
                  {usageStats.daily}/{usageStats.dailyLimit} today • {usageStats.hourly}/{usageStats.hourlyLimit} this hour
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ── SORO UNIFIED SOUL — AI Health Assistant ── */}
        <div className="border-x-2 border-t-0 border-[rgb(212,175,55)] overflow-hidden relative" style={{ height: '220px', background: 'rgb(1,2,10)' }}>

          {/* Vignette */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 25%, rgba(1,2,10,0.8) 100%)' }} />

          {/* Unified aura */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">

            {/* ── HAPPY IDLE — three RGB spotlights wandering, blending into pastel unity ── */}
            {!['listening','thinking','emergency','concerned','alert'].includes(soroState) && (<>
              {/* RED spotlight — soft rose, bleeds to peach/pink where it overlaps */}
              <div style={{
                position: 'absolute',
                width: '340px', height: '340px',
                background: soroState === 'night'
                  ? 'radial-gradient(circle, rgba(80,60,120,0.3) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(255,160,180,0.9) 0%, rgba(255,100,130,0.55) 40%, transparent 70%)',
                filter: 'blur(90px)',
                mixBlendMode: 'screen',
                animation: 'aisoroWander1 13s ease-in-out infinite',
                top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
              }} />
              {/* GREEN spotlight — soft mint, bleeds to aqua/white where it overlaps */}
              <div style={{
                position: 'absolute',
                width: '310px', height: '310px',
                background: soroState === 'night'
                  ? 'radial-gradient(circle, rgba(40,50,100,0.2) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(120,255,200,0.85) 0%, rgba(80,230,160,0.5) 40%, transparent 70%)',
                filter: 'blur(90px)',
                mixBlendMode: 'screen',
                animation: 'aisoroWander2 9s ease-in-out infinite 1.2s',
                top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
              }} />
              {/* BLUE spotlight — soft periwinkle, bleeds to lavender/cyan where it overlaps */}
              <div style={{
                position: 'absolute',
                width: '290px', height: '290px',
                background: soroState === 'night'
                  ? 'radial-gradient(circle, rgba(30,40,90,0.18) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(140,160,255,0.9) 0%, rgba(100,120,255,0.55) 40%, transparent 70%)',
                filter: 'blur(90px)',
                mixBlendMode: 'screen',
                animation: 'aisoroWander3 16s ease-in-out infinite 3s',
                top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
              }} />
            </>)}

            {/* ── FOCUSED STATE — single merged aura snaps to centre ── */}
            {['listening','thinking','concerned','alert','emergency','celebrating','reassuring'].includes(soroState) && (
              <div style={{
                position: 'absolute',
                top: '50%', left: '50%',
                transform: 'translate(-50%,-50%)',
                width: soroState === 'listening' ? `${260 + audioLevel * 120}px` : soroState === 'emergency' || realEmergencyActive ? '280px' : '240px',
                height: soroState === 'listening' ? `${260 + audioLevel * 120}px` : soroState === 'emergency' || realEmergencyActive ? '280px' : '240px',
                background: (soroState === 'emergency' || realEmergencyActive)
                  ? 'radial-gradient(circle, hsla(0,100%,70%,0.95) 0%, hsla(20,100%,60%,0.55) 40%, transparent 72%)'
                  : soroState === 'listening'
                  ? 'radial-gradient(circle, hsla(185,100%,82%,1) 0%, hsla(240,100%,78%,0.6) 35%, hsla(290,100%,72%,0.2) 65%, transparent 80%)'
                  : soroState === 'celebrating'
                  ? 'radial-gradient(circle, hsla(140,100%,78%,0.95) 0%, hsla(60,100%,75%,0.55) 40%, transparent 72%)'
                  : 'radial-gradient(circle, hsla(265,100%,84%,0.95) 0%, hsla(300,100%,78%,0.55) 40%, transparent 72%)',
                filter: 'blur(80px)',
                mixBlendMode: 'screen',
                animation: soroState === 'listening'
                  ? `aisoroFocusPulse ${0.7 + (1 - audioLevel) * 0.6}s ease-in-out infinite`
                  : soroState === 'emergency' || realEmergencyActive
                  ? 'aisoroAlert 0.9s ease-in-out infinite'
                  : 'aisoroThink 2.8s ease-in-out infinite',
                transition: 'width 0.45s cubic-bezier(0.34,1.56,0.64,1), height 0.45s cubic-bezier(0.34,1.56,0.64,1)',
              }} />
            )}

            {/* Concentric ripples on send */}
            {rippleActive && [0, 1, 2].map(i => (
              <div key={i} style={{
                position: 'absolute',
                width: '20px', height: '20px', borderRadius: '50%',
                transform: 'translate(-50%,-50%)',
                border: `${1.5 - i * 0.4}px solid hsla(${200 + i * 35},100%,80%,${0.7 - i * 0.2})`,
                animation: `aisoroRipple 2.2s ease-out ${i * 0.3}s forwards`,
              }} />
            ))}
          </div>

          {/* SORO identity */}
          <div className="absolute bottom-3 left-4 flex items-center gap-2 z-10">
            <img
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696231995c22aa3ee7201cd6/2f1e76769_image_1761431001353.jpg"
              alt="SORO"
              className="w-9 h-9 rounded-full object-cover flex-shrink-0"
              style={{ border: '2px solid rgba(200,180,255,0.6)', boxShadow: '0 0 14px rgba(180,140,255,0.6)' }}
            />
            <div>
              <p style={{ fontSize: '11px', fontWeight: 700, color: 'hsla(200,100%,85%,0.9)', textShadow: '0 0 10px hsla(200,100%,75%,0.8)', letterSpacing: '0.15em' }}>SORO</p>
              <p style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em' }}>
                {soroState === 'listening' ? '● listening' : soroState === 'thinking' ? '● thinking' : soroState === 'night' ? '· resting' : soroState === 'emergency' || realEmergencyActive ? '⚠ emergency' : '· active'}
              </p>
            </div>
          </div>

          {realEmergencyActive && (
            <div className="absolute top-3 right-3 z-10 rounded-lg px-3 py-1" style={{ background: 'rgba(80,10,10,0.9)', border: '1.5px solid rgba(220,38,38,0.9)' }}>
              <p className="animate-pulse" style={{ fontSize: '11px', fontWeight: 700, color: 'rgb(252,165,165)' }}>🚨 EMERGENCY</p>
            </div>
          )}
          {paramedicsCalled && (
            <div className="absolute top-10 right-3 z-10 rounded-lg px-3 py-1 animate-pulse" style={{ background: 'rgba(10,20,60,0.9)', border: '1.5px solid rgba(59,130,246,0.9)' }}>
              <p style={{ fontSize: '11px', fontWeight: 700, color: 'rgb(147,197,253)' }}>🚑 PARAMEDICS</p>
            </div>
          )}
        </div>

        {/* DIVIDER - Visual separation between SORO and chat */}
        <div className="border-x-2 border-b-2 border-[rgb(212,175,55)] h-0.5 bg-[rgb(212,175,55)]" />

        {/* Chat Messages - Bottom Half, Same Container */}
        <div className="border-x-2 border-b-2 border-[rgb(212,175,55)] rounded-b-2xl p-1 shadow-2xl">
          <Card className="soro-card shadow-lg backdrop-blur-xl bg-opacity-90">
            <CardContent className="p-0">
              <div className="overflow-y-auto p-6 space-y-6" style={{ minHeight: '420px', maxHeight: '60vh' }}>
              {messages.map((message, index) => (
                <div key={index}>
                  <div
                    className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {message.role === 'assistant' && (
                     <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0 ${
                       isSpeaking && index === messages.length - 1 ? 'animate-pulse ring-4 ring-blue-400' : ''
                     }`}>
                       <Bot className="w-6 h-6 text-white" />
                     </div>
                    )}

                    <div className={`max-w-[80%] ${message.role === 'user' ? 'order-1' : ''}`}>
                     <div
                      className="rounded-2xl p-4"
                      style={
                        message.role === 'user'
                          ? { background: 'rgba(37,99,235,0.85)', border: '1px solid rgba(96,165,250,0.5)' }
                          : message.isError
                          ? { background: 'rgba(127,29,29,0.6)', border: '2px solid rgba(220,38,38,0.5)' }
                          : message.isBlocked
                          ? { background: 'rgba(120,53,15,0.6)', border: '2px solid rgba(251,146,60,0.5)' }
                          : { background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(212,175,55,0.3)' }
                      }
                     >
                       <p className="whitespace-pre-wrap leading-relaxed" style={{ color: 'rgba(255,255,255,0.95)', fontSize: '1rem', lineHeight: '1.7' }}>{message.content}</p>

                       {/* TRANSPARENT AI REASONING */}
                       {message.role === 'assistant' && message.reasoning && !message.isError && (
                         <div className="mt-3">
                           <Button
                             size="sm"
                             variant="ghost"
                             onClick={() => toggleReasoning(message.id)}
                             className="text-xs text-yellow-600 hover:text-yellow-700 p-0"
                           >
                             <Brain className="w-3 h-3 mr-1" />
                             {showReasoning[message.id] ? 'Hide' : 'Show'} AI Reasoning
                           </Button>

                           {showReasoning[message.id] && (
                             <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                               <h4 className="text-xs font-bold text-yellow-700 mb-2">🧠 POOHBAH'S REASONING</h4>
                               <div className="space-y-2 text-xs text-gray-700">
                                 <div>
                                   <span className="font-semibold">Confidence:</span>
                                   <span className="ml-2">
                                     {((message.reasoning.confidence || 0.85) * 100).toFixed(0)}%
                                   </span>
                                 </div>
                                 <div>
                                   <span className="font-semibold">Data Sources:</span>
                                   <div className="ml-2 text-gray-600">
                                     {message.reasoning.data_sources?.join(', ') || 'conversation'}
                                   </div>
                                 </div>
                                 <div>
                                   <span className="font-semibold">Thought Process:</span>
                                   <div className="ml-2 text-gray-600">
                                     {message.reasoning.thought_process || 'Standard AI analysis'}
                                   </div>
                                 </div>
                               </div>
                             </div>
                           )}
                         </div>
                       )}

                       {/* FEEDBACK BUTTONS - Continuous Learning */}
                       {message.role === 'assistant' && !message.isError && message.id && (
                         <div className="flex items-center gap-2 mt-3 pt-2 border-t border-gray-200">
                           <Button
                             size="sm"
                             variant="ghost"
                             onClick={() => handleFeedback(message.id, true)}
                             disabled={message.feedbackGiven !== undefined}
                             className={`text-xs ${message.feedbackGiven === true ? 'text-green-600' : 'text-gray-500'}`}
                           >
                             <ThumbsUp className="w-3 h-3 mr-1" />
                             Helpful
                           </Button>
                           <Button
                             size="sm"
                             variant="ghost"
                             onClick={() => handleFeedback(message.id, false)}
                             disabled={message.feedbackGiven !== undefined}
                             className={`text-xs ${message.feedbackGiven === false ? 'text-red-600' : 'text-gray-500'}`}
                           >
                             <ThumbsDown className="w-3 h-3 mr-1" />
                             Not Helpful
                           </Button>
                         </div>
                       )}
                     </div>
                     <p className="text-xs text-gray-400 mt-1 px-2">
                       {message.timestamp.toLocaleTimeString()}
                     </p>
                    </div>

                    {message.role === 'user' && (
                      <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                        <User className="w-6 h-6 text-gray-700" />
                      </div>
                    )}
                  </div>

                  {/* Appointment Confirmation Card */}
                  {message.hasAppointmentSuggestion && pendingAppointment && index === messages.length - 1 && (
                    <div className="flex gap-3 justify-start mt-3">
                      <div className="w-10 h-10 flex-shrink-0" />
                      <Card className="max-w-[80%] border-blue-300 bg-blue-50">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <span>📅</span> Proposed Appointment
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="space-y-1 text-sm text-blue-900">
                            <p><strong>Doctor:</strong> {pendingAppointment.doctor_name}</p>
                            <p><strong>Date & Time:</strong> {new Date(pendingAppointment.appointment_date).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                            <p><strong>Reason:</strong> {pendingAppointment.title}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={confirmAppointment}
                              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                            >
                              ✓ Confirm & Book
                            </Button>
                            <Button
                              onClick={rejectAppointment}
                              variant="outline"
                              className="flex-1 border-gray-300"
                            >
                              ✗ Different Time
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {/* Price Comparison Card */}
                  {message.hasPriceComparison && priceComparison && index === messages.length - 1 && (
                    <div className="flex gap-3 justify-start mt-3">
                      <div className="w-10 h-10 flex-shrink-0" />
                      <Card className="max-w-[80%] border-green-300 bg-green-50">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <span>💰</span> Price Comparison: {priceComparison.medication_name}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {priceComparison.recommendation && (
                            <Alert className="bg-green-100 border-green-300">
                              <AlertDescription className="text-green-900 text-sm">
                                <strong>Best Deal:</strong> {priceComparison.recommendation}
                              </AlertDescription>
                            </Alert>
                          )}
                          
                          {priceComparison.comparisons && priceComparison.comparisons.length > 0 ? (
                            <div className="space-y-2">
                              {priceComparison.comparisons.map((pharmacy, idx) => (
                                <div 
                                  key={idx}
                                  className={`p-3 rounded-lg border-2 ${
                                    idx === 0 
                                      ? 'bg-green-100 border-green-400' 
                                      : 'bg-white border-gray-200'
                                  }`}
                                >
                                  <div className="flex justify-between items-start">
                                    <div className="flex-1">
                                      <p className="font-semibold text-gray-900 flex items-center gap-2">
                                        {pharmacy.pharmacy_name}
                                        {idx === 0 && <Badge className="bg-green-600 text-white">Cheapest</Badge>}
                                      </p>
                                      <p className="text-sm text-gray-600">{pharmacy.address}</p>
                                      <p className="text-sm text-gray-600">📞 {pharmacy.phone}</p>
                                      {pharmacy.distance_km && (
                                        <p className="text-xs text-gray-500 mt-1">📍 {pharmacy.distance_km} km away</p>
                                      )}
                                    </div>
                                    <div className="text-right">
                                      <p className="text-2xl font-bold text-green-700">
                                        ${pharmacy.estimated_price.toFixed(2)}
                                      </p>
                                      {pharmacy.has_discount && (
                                        <Badge className="bg-blue-100 text-blue-800 mt-1">15% Discount Card</Badge>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-600">{priceComparison.message}</p>
                          )}

                          {priceComparison.potential_savings > 0 && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                              <p className="text-sm text-yellow-900">
                                💰 <strong>You could save ${priceComparison.potential_savings.toFixed(2)}</strong> ({priceComparison.savings_percentage}%) by choosing the cheapest option!
                              </p>
                            </div>
                          )}

                          <Button
                            onClick={() => setPriceComparison(null)}
                            variant="outline"
                            size="sm"
                            className="w-full mt-2"
                          >
                            Close
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="flex gap-3 justify-start">
                  <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-6 h-6 text-white" />
                  </div>
                  <div className="rounded-2xl p-4" style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(212,175,55,0.3)' }}>
                    <div className="flex items-center gap-2" style={{ color: 'rgb(212,175,55)' }}>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span style={{ fontSize: '1rem' }}>SORO is thinking...</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

              {/* Input Area */}
              <div className="border-t border-gray-700 p-4 bg-white/5">
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={toggleVoiceInput}
                    className={`soro-btn flex-shrink-0 ${isListening ? 'bg-red-500 text-white' : ''}`}
                    disabled={isLoading || !canPerform(CriticalAction.AI_RESPONSE)}
                  >
                    {isListening ? (
                      <MicOff className="w-5 h-5 animate-pulse" />
                    ) : (
                      <Mic className="w-5 h-5" />
                    )}
                  </Button>

                  <textarea
                    ref={inputRef}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder={
                      !canPerform(CriticalAction.AI_RESPONSE)
                        ? "AI assistance disabled - Human in control"
                        : isListening 
                          ? "Listening..." 
                          : "Ask SORO anything... (Enter to send, Shift+Enter for new line)"
                    }
                    rows={4}
                    className="flex-1 rounded-xl px-4 py-3 resize-none"
                    style={{ background: 'rgba(15,23,42,0.9)', border: '1px solid rgba(212,175,55,0.4)', color: 'white', fontSize: '1rem', lineHeight: '1.6' }}
                    disabled={isLoading || isListening || !canPerform(CriticalAction.AI_RESPONSE)}
                  />

                  <Button
                    onClick={() => {
                      triggerRipple();
                      sendMessage();
                    }}
                    disabled={!inputMessage.trim() || isLoading}
                    className="soro-btn-gold flex-shrink-0"
                  >
                    <Send className="w-5 h-5" />
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleExportTimeline}
                    className="soro-btn flex-shrink-0"
                    disabled={isLoading}
                    title="Export Common Ground Timeline"
                  >
                    <FileText className="w-5 h-5" />
                  </Button>
                  
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={clearConversation}
                    className="soro-btn flex-shrink-0"
                    disabled={isLoading}
                  >
                    <RefreshCw className="w-5 h-5" />
                  </Button>
                </div>

                {isListening && (
                  <p className="text-sm text-red-400 mt-2 flex items-center gap-2">
                    <Volume2 className="w-4 h-4 animate-pulse" />
                    Listening... Speak now
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Compact Footer Section */}
        <div className="space-y-3">
          {/* Context Status */}
          {contextLoaded && (
            <Alert className="bg-blue-50 border-blue-200 py-2">
              <Heart className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900 text-xs">
                <strong>✓ Context:</strong> {contextLoaded.medications_count} medications, {contextLoaded.appointments_count} appointments
                {contextLoaded.is_cardiac_patient && ', cardiac history'}
              </AlertDescription>
            </Alert>
          )}

          {/* Safety Monitor - Compact */}
          <SafetyMonitor 
            conversationHistory={messages}
            lastSafetyCheck={lastSafetyCheck}
            driftAnalysis={driftAnalysis}
          />

          {/* Quick Actions - More Compact */}
          <Card className="soro-card shadow-lg backdrop-blur-xl bg-opacity-90">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                Quick Questions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {quickActions.map((action, i) => (
                  <Button
                    key={i}
                    variant="outline"
                    onClick={() => handleQuickAction(action)}
                    className="justify-start text-left h-auto py-2 px-3 soro-btn text-xs"
                    disabled={isLoading}
                  >
                    {action}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Disclaimer */}
          <Alert className="border-orange-200 bg-orange-50 py-2">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-900 text-xs">
              <strong>🚫 Not a Medical Device:</strong> SORO is a coordinator, NOT a doctor. For emergencies call 000.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    </div>
  );
}