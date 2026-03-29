import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from "@/api/base44Client";
import { Bot, Send, Mic, MicOff, User, Sparkles, Loader2, Download, FlaskConical, Shield, Copy, Check, ScanText, Paperclip } from "lucide-react";

const AGENTS = [
  {
    key: 'soro',
    name: 'SoroChat',
    subtitle: 'Your health companion',
    agentName: 'soro_chat',
    icon: Sparkles,
    color: 'rgb(212,175,55)',
    colorBg: 'rgba(212,175,55,0.15)',
    colorBorder: 'rgba(212,175,55,0.3)',
    greeting: "I've got you. I'll let you know if anything important changes.",
    orbColors: {
      calm: [
        'radial-gradient(circle at 50% 50%, rgba(0, 220, 255, 1) 0%, rgba(0, 160, 255, 1) 35%, rgba(0,100,255,0.5) 60%, transparent 80%)',
        'radial-gradient(circle at 50% 50%, rgba(180, 60, 255, 1) 0%, rgba(140, 80, 255, 1) 35%, rgba(100,60,255,0.5) 60%, transparent 80%)',
        'radial-gradient(circle at 50% 50%, rgba(255, 140, 255, 0.9) 0%, rgba(200, 100, 255, 0.9) 35%, rgba(160,80,255,0.4) 60%, transparent 80%)',
      ]
    }
  },
  {
    key: 'nelson',
    name: 'Nelson',
    subtitle: 'Backup coordinator',
    agentName: 'nelson',
    icon: Shield,
    color: 'rgb(52, 211, 153)',
    colorBg: 'rgba(52, 211, 153, 0.15)',
    colorBorder: 'rgba(52, 211, 153, 0.3)',
    greeting: "Nelson here — your reliable backup. I'm checking everything is in order. How can I help?",
    adminOnly: true,
    orbColors: {
      calm: [
        'radial-gradient(circle at 50% 50%, rgba(52, 211, 153, 1) 0%, rgba(16, 185, 129, 0.9) 30%, transparent 60%)',
        'radial-gradient(circle at 50% 50%, rgba(6, 182, 212, 0.9) 0%, rgba(14, 165, 233, 0.8) 30%, transparent 60%)',
        'radial-gradient(circle at 50% 50%, rgba(99, 218, 176, 0.7) 0%, rgba(52, 211, 153, 0.5) 30%, transparent 60%)',
      ]
    }
  },
  {
    key: 'poohbah',
    name: 'Poohbah',
    subtitle: 'Baseline monitor & sandbox',
    agentName: 'poohbah',
    icon: FlaskConical,
    color: 'rgb(167, 139, 250)',
    colorBg: 'rgba(167, 139, 250, 0.15)',
    colorBorder: 'rgba(167, 139, 250, 0.3)',
    greeting: "Poohbah online. I'm monitoring your baselines and running experiments. What would you like to know about your health patterns?",
    adminOnly: true,
    orbColors: {
      calm: [
        'radial-gradient(circle at 50% 50%, rgba(167, 139, 250, 1) 0%, rgba(139, 92, 246, 0.9) 30%, transparent 60%)',
        'radial-gradient(circle at 50% 50%, rgba(232, 121, 249, 0.9) 0%, rgba(196, 80, 220, 0.8) 30%, transparent 60%)',
        'radial-gradient(circle at 50% 50%, rgba(192, 160, 255, 0.7) 0%, rgba(167, 139, 250, 0.5) 30%, transparent 60%)',
      ]
    }
  },
  {
    key: 'koda',
    name: 'Koda',
    subtitle: 'Lifestyle & wellness coach',
    agentName: 'koda',
    icon: Sparkles,
    color: 'rgb(34, 197, 94)',
    colorBg: 'rgba(34, 197, 94, 0.15)',
    colorBorder: 'rgba(34, 197, 94, 0.3)',
    greeting: "Hi! I'm Koda, your wellness coach. I'm here to help you build healthy daily habits. What would you like to work on today?",
    adminOnly: true,
    orbColors: {
      calm: [
        'radial-gradient(circle at 50% 50%, rgba(34, 197, 94, 1) 0%, rgba(22, 163, 74, 0.9) 30%, transparent 60%)',
        'radial-gradient(circle at 50% 50%, rgba(74, 222, 128, 0.9) 0%, rgba(34, 197, 94, 0.8) 30%, transparent 60%)',
        'radial-gradient(circle at 50% 50%, rgba(134, 239, 172, 0.7) 0%, rgba(74, 222, 128, 0.5) 30%, transparent 60%)',
      ]
    }
  },
  {
    key: 'jayda',
    name: 'Jayda',
    subtitle: 'Emotional wellbeing companion',
    agentName: 'jayda',
    icon: Bot,
    color: 'rgb(244, 114, 182)',
    colorBg: 'rgba(244, 114, 182, 0.15)',
    colorBorder: 'rgba(244, 114, 182, 0.3)',
    greeting: "Hello, I'm Jayda. I'm here to listen and support you through whatever you're feeling. How are you doing today?",
    adminOnly: true,
    orbColors: {
      calm: [
        'radial-gradient(circle at 50% 50%, rgba(244, 114, 182, 1) 0%, rgba(236, 72, 153, 0.9) 30%, transparent 60%)',
        'radial-gradient(circle at 50% 50%, rgba(251, 182, 206, 0.9) 0%, rgba(244, 114, 182, 0.8) 30%, transparent 60%)',
        'radial-gradient(circle at 50% 50%, rgba(253, 164, 175, 0.7) 0%, rgba(251, 113, 133, 0.5) 30%, transparent 60%)',
      ]
    }
  }
];

function AgentChat({ agent, vitals, profile, adminMode }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: agent.greeting, timestamp: new Date() }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const [soroState, setSoroState] = useState('calm');
  const [audioLevel, setAudioLevel] = useState(0);
  const [conversation, setConversation] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ripples, setRipples] = useState([]);
  const rippleIdRef = useRef(0);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const fileInputRef = useRef(null);

  // Spawn a ripple on send/voice
  const spawnRipple = () => {
    const id = rippleIdRef.current++;
    setRipples(prev => [...prev, id]);
    setTimeout(() => setRipples(prev => prev.filter(r => r !== id)), 2000);
  };

  const copyMessage = (content, idx) => {
    navigator.clipboard.writeText(content);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleOcrUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setOcrLoading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const ocrResult = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Poohbah, SORO's analytical monitoring agent. A file has been uploaded for you to inspect. Please extract ALL text content from this document/image and then provide a structured analysis including: 1) Full extracted text, 2) Key medical/health data found, 3) Any concerns or notable findings, 4) Recommendations based on the content. Be thorough and precise.`,
        file_urls: [file_url],
        model: 'claude_sonnet_4_6'
      });
      const ocrMsg = { role: 'assistant', content: `📄 **File Analysis Complete** — ${file.name}\n\n${ocrResult}`, timestamp: new Date() };
      setMessages(prev => [...prev, 
        { role: 'user', content: `📎 Uploaded file for analysis: ${file.name}`, timestamp: new Date() },
        ocrMsg
      ]);
      if (conversation) {
        await base44.agents.addMessage(conversation, { role: 'user', content: `Please analyse the contents of this uploaded file: ${file.name}`, file_urls: [file_url] });
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Sorry, I couldn't process that file. Error: ${err.message}`, timestamp: new Date() }]);
    }
    setOcrLoading(false);
    e.target.value = '';
  };

  const unsubRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const initConversation = async () => {
      try {
        const conv = await base44.agents.createConversation({
          agent_name: agent.agentName,
          metadata: { name: `${agent.name} Session` }
        });
        if (cancelled) return;
        setConversation(conv);

        const unsubscribe = base44.agents.subscribeToConversation(conv.id, (data) => {
          try {
            if (data?.messages?.length > 0) {
              const formatted = data.messages.map(m => ({
                role: m.role || 'assistant',
                content: m.content || '',
                timestamp: new Date(m.created_date || Date.now())
              }));
              setMessages(formatted);
              setSoroState('calm');
              setIsLoading(false);
            }
          } catch (e) {
            console.log('Subscription update error (non-fatal):', e);
          }
        });
        unsubRef.current = unsubscribe;
      } catch (err) {
        console.log('Agent conversation init failed, using fallback mode');
      }
    };

    initConversation();

    return () => {
      cancelled = true;
      if (unsubRef.current) { unsubRef.current(); unsubRef.current = null; }
    };
  }, [agent.agentName]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = false;
      recognizer.interimResults = false;
      recognizer.lang = 'en-US';
      recognizer.onresult = (event) => {
        setInputMessage(event.results[0][0].transcript);
        setIsListening(false);
      };
      recognizer.onerror = () => setIsListening(false);
      recognizer.onend = () => setIsListening(false);
      setRecognition(recognizer);
    }
  }, []);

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
      }).catch(() => {});
    } else {
      setAudioLevel(0);
      if (audioContextRef.current) audioContextRef.current.close();
    }
  }, [isListening]);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const toggleVoiceInput = () => {
    if (!recognition) return alert('Voice input not supported in this browser');
    if (isListening) {
      recognition.stop();
      setIsListening(false);
      setSoroState('calm');
    } else {
      recognition.start();
      setIsListening(true);
      setSoroState('listening');
      spawnRipple();
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;
    spawnRipple();

    const userMsg = { role: 'user', content: inputMessage, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);
    setSoroState('thinking');

    try {
      if (conversation) {
        await base44.agents.addMessage(conversation, { role: 'user', content: inputMessage });
        // Response comes via subscription
      } else {
        // Fallback: use geminiHealthAssistant for SoroChat, LLM for others
        const { data } = await base44.functions.invoke('geminiHealthAssistant', {
          message: inputMessage,
          conversationHistory: messages.map(m => ({ role: m.role, content: m.content })),
          agentContext: agent.key
        });
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.response,
          timestamp: new Date()
        }]);
        if (data.soro_state) {
          setSoroState(data.soro_state);
          setTimeout(() => setSoroState('calm'), 8000);
        }
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm having trouble connecting. Please try again.",
        timestamp: new Date()
      }]);
    }

    setIsLoading(false);
    if (!conversation) setSoroState('calm');
  };

  const downloadSummary = (message) => {
    const blob = new Blob([message.content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agent.key}-summary-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  };

  const Icon = agent.icon;
  const orbs = agent.orbColors.calm;

  return (
    <div className="flex flex-col" style={{ position: 'relative', background: '#050816', overflow: 'hidden' }}>

      {/* ── SORO ORGANIC ORB STAGE — absolute backdrop behind chat ── */}
      <div id="soro-chat-presence" style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 0, pointerEvents: 'none', overflow: 'hidden',
      }}>
        {/* CYAN — long thin horizontal arm */}
        <div style={{ position: 'absolute', width: '180px', height: '28px', background: 'radial-gradient(ellipse, rgba(0,255,255,1) 0%, rgba(0,200,255,0.3) 55%, transparent 80%)', filter: 'blur(18px)', mixBlendMode: 'screen', top: '50%', left: '50%', animation: 'soroTendril1 11s ease-in-out infinite', willChange: 'transform' }} />
        {/* MAGENTA — tall thin vertical arm */}
        <div style={{ position: 'absolute', width: '22px', height: '160px', background: 'radial-gradient(ellipse, rgba(255,0,255,1) 0%, rgba(200,0,255,0.3) 55%, transparent 80%)', filter: 'blur(16px)', mixBlendMode: 'screen', top: '50%', left: '50%', animation: 'soroTendril2 14s ease-in-out infinite 1.5s', willChange: 'transform' }} />
        {/* YELLOW — short angled burst */}
        <div style={{ position: 'absolute', width: '110px', height: '20px', background: 'radial-gradient(ellipse, rgba(255,255,0,1) 0%, rgba(255,180,0,0.3) 55%, transparent 80%)', filter: 'blur(14px)', mixBlendMode: 'screen', top: '50%', left: '50%', animation: 'soroTendril3 8s ease-in-out infinite 0.8s', willChange: 'transform' }} />
        {/* CYAN2 — very thin long trailing arm */}
        <div style={{ position: 'absolute', width: '14px', height: '200px', background: 'radial-gradient(ellipse, rgba(0,255,220,0.9) 0%, rgba(0,255,255,0.15) 60%, transparent 85%)', filter: 'blur(12px)', mixBlendMode: 'screen', top: '50%', left: '50%', animation: 'soroTendril4 17s ease-in-out infinite 3s', willChange: 'transform' }} />
        {/* MAGENTA2 — soft core glow (the body) */}
        <div style={{ position: 'absolute', width: '60px', height: '60px', background: 'radial-gradient(circle, rgba(255,120,255,0.9) 0%, rgba(180,0,255,0.3) 55%, transparent 80%)', filter: 'blur(20px)', mixBlendMode: 'screen', top: '50%', left: '50%', animation: 'soroTendril5 19s ease-in-out infinite 2s', willChange: 'transform' }} />
        {/* YELLOW2 — wispy diagonal trailing tendril */}
        <div style={{ position: 'absolute', width: '12px', height: '130px', background: 'radial-gradient(ellipse, rgba(255,240,80,0.8) 0%, rgba(255,200,0,0.1) 65%, transparent 85%)', filter: 'blur(10px)', mixBlendMode: 'screen', top: '50%', left: '50%', animation: 'soroTendril6 13s ease-in-out infinite 4s', willChange: 'transform' }} />

        {/* Listening ripple rings */}
        {soroState === 'listening' && [0,1,2].map(i => (
          <div key={i} style={{ position: 'absolute', top: '50%', left: '50%', width: `${120 + audioLevel * 60}px`, height: `${120 + audioLevel * 60}px`, borderRadius: '50%', border: '1.5px solid rgba(0,255,255,0.35)', transform: 'translate(-50%,-50%)', animation: `soroRippleRing 1.8s ease-out ${i * 0.6}s infinite` }} />
        ))}

        {/* Send ripples */}
        <div style={{ position: 'absolute', top: '50%', left: '50%' }}>
          {ripples.map(id => (<React.Fragment key={id}>
            <div style={{ position: 'absolute', width: '20px', height: '20px', borderRadius: '50%', transform: 'translate(-50%,-50%)', border: '2px solid rgba(0,255,255,0.7)', animation: 'soroRipple 2s ease-out forwards' }} />
            <div style={{ position: 'absolute', width: '20px', height: '20px', borderRadius: '50%', transform: 'translate(-50%,-50%)', border: '1.5px solid rgba(255,0,255,0.5)', animation: 'soroRipple 2s ease-out 0.3s forwards' }} />
            <div style={{ position: 'absolute', width: '20px', height: '20px', borderRadius: '50%', transform: 'translate(-50%,-50%)', border: '1px solid rgba(255,255,0,0.3)', animation: 'soroRipple 2s ease-out 0.6s forwards' }} />
          </React.Fragment>))}
        </div>
      </div>

      {/* State label — sits above the backdrop */}
      <div className="absolute bottom-2 left-0 right-0 flex justify-center" style={{ zIndex: 2, pointerEvents: 'none' }}>
        <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.12em' }}>
          {soroState === 'listening' ? '● listening' : soroState === 'thinking' ? '● thinking' : ''}
        </span>
      </div>

      {/* Chat Interface — sits on top of Soro's backdrop */}
      <div className="p-6 flex flex-col gap-2" style={{ position: 'relative', zIndex: 1, background: 'transparent' }}>
        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: agent.colorBg, border: `1px solid ${agent.colorBorder}` }}>
            <Icon className="w-4 h-4" style={{ color: agent.color }} />
          </div>
          <div>
            <span className="text-sm font-semibold text-white">{agent.name}</span>
            <span className="text-xs text-gray-500 ml-2">{agent.subtitle}</span>
          </div>
        </div>

        {/* Messages */}
        <div ref={messagesContainerRef} className="flex-1 overflow-y-auto mb-4 space-y-3" style={{ minHeight: '200px', maxHeight: '420px' }}>
          {messages.map((message, index) => (
            <div key={index} className={`flex gap-2 group ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: agent.colorBg, border: `1px solid ${agent.colorBorder}` }}>
                  <Icon className="w-4 h-4" style={{ color: agent.color }} />
                </div>
              )}
              <div className="max-w-[80%] relative">
                <div className="rounded-2xl p-3"
                  style={message.role === 'user'
                    ? { background: `${agent.colorBg}`, color: 'white', border: `1px solid ${agent.colorBorder}` }
                    : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255,255,255,0.08)' }
                  }>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                  {message.isSummary && (
                    <button onClick={() => downloadSummary(message)}
                      className="mt-2 flex items-center gap-1 text-xs opacity-70 hover:opacity-100 transition-opacity">
                      <Download className="w-3 h-3" /> Download
                    </button>
                  )}
                </div>
                {/* Copy button - shows on hover */}
                <button
                  onClick={() => copyMessage(message.content, index)}
                  className="absolute -top-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg"
                  style={{
                    [message.role === 'user' ? 'left' : 'right']: '-28px',
                    background: 'rgba(30,41,59,0.9)',
                    border: '1px solid rgba(255,255,255,0.15)'
                  }}
                  title="Copy message"
                >
                  {copiedIdx === index
                    ? <Check className="w-3 h-3 text-green-400" />
                    : <Copy className="w-3 h-3 text-gray-400" />}
                </button>
              </div>
              {message.role === 'user' && (
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: 'rgba(255,255,255,0.1)' }}>
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-2 justify-start">
              <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: agent.colorBg }}>
                <Icon className="w-4 h-4" style={{ color: agent.color }} />
              </div>
              <div className="rounded-2xl p-3" style={{ background: 'rgba(255,255,255,0.07)' }}>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              </div>
            </div>
          )}
          <div />
        </div>

        {/* Input */}
        <div className="flex gap-2">
          {adminMode && (
            <>
              <input ref={fileInputRef} type="file" accept="image/*,.pdf,.txt,.csv,.xlsx" className="hidden" onChange={handleOcrUpload} />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={ocrLoading}
                className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-all"
                style={{ background: 'rgba(167,139,250,0.15)', border: '1.5px solid rgba(167,139,250,0.4)' }}
                title="Upload file for OCR analysis (admin only)"
              >
                {ocrLoading ? <Loader2 className="w-5 h-5 text-purple-300 animate-spin" /> : <ScanText className="w-5 h-5 text-purple-300" />}
              </button>
            </>
          )}
          <button type="button" onClick={toggleVoiceInput}
            className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-all"
            style={isListening
              ? { background: 'rgba(220,38,38,0.8)', border: '1.5px solid rgba(220,38,38,0.6)' }
              : { background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.12)' }
            }>
            {isListening ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-white" />}
          </button>
          <input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            placeholder={isListening ? "Listening..." : `Ask ${agent.name}…`}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm text-white"
            style={{ background: 'rgba(255,255,255,0.07)', border: '1.5px solid rgba(255,255,255,0.12)', outline: 'none' }}
            disabled={isLoading || isListening}
          />
          <button onClick={sendMessage} disabled={!inputMessage.trim() || isLoading}
            className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-all disabled:opacity-40"
            style={{ background: agent.colorBg, border: `1.5px solid ${agent.colorBorder}` }}>
            <Send className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SoroChat({ vitals, profile, adminMode: adminModeProp = false }) {
  const [adminMode, setAdminMode] = useState(adminModeProp || localStorage.getItem('soro-role') === 'admin');
  const [activeAgent, setActiveAgent] = useState(0);

  // Re-check admin status reactively (custom event + polling fallback)
  useEffect(() => {
    const check = () => setAdminMode(adminModeProp || localStorage.getItem('soro-role') === 'admin');
    check();
    window.addEventListener('soro-role-changed', check);
    const interval = setInterval(check, 1000);
    return () => {
      window.removeEventListener('soro-role-changed', check);
      clearInterval(interval);
    };
  }, [adminModeProp]);

  const visibleAgents = AGENTS.filter(a => !a.adminOnly || adminMode);

  return (
    <div className="relative">
      <style>{`
        /* ── SORO ORGANIC ORB ANIMATIONS ── */

        /* Each tendril drifts independently — squid arms, each on its own life */

        @keyframes soroTendril1 {
          0%   { transform: translate(-90px, -14px) rotate(-10deg); }
          25%  { transform: translate(30px,  -60px) rotate(25deg); }
          50%  { transform: translate(80px,   20px) rotate(-8deg); }
          75%  { transform: translate(-40px,  55px) rotate(18deg); }
          100% { transform: translate(-90px, -14px) rotate(-10deg); }
        }
        @keyframes soroTendril2 {
          0%   { transform: translate(-11px, -80px) rotate(8deg); }
          30%  { transform: translate(70px,  -30px) rotate(-20deg); }
          60%  { transform: translate(15px,   80px) rotate(25deg); }
          80%  { transform: translate(-80px,  10px) rotate(-6deg); }
          100% { transform: translate(-11px, -80px) rotate(8deg); }
        }
        @keyframes soroTendril3 {
          0%   { transform: translate(25px,  40px) rotate(40deg); }
          25%  { transform: translate(-70px, -10px) rotate(-5deg); }
          50%  { transform: translate(60px,  -70px) rotate(55deg); }
          75%  { transform: translate(90px,   30px) rotate(25deg); }
          100% { transform: translate(25px,   40px) rotate(40deg); }
        }
        @keyframes soroTendril4 {
          0%   { transform: translate(60px,  -100px) rotate(-30deg); }
          35%  { transform: translate(-50px,  -50px) rotate(35deg); }
          65%  { transform: translate(100px,   30px) rotate(-45deg); }
          100% { transform: translate(60px,  -100px) rotate(-30deg); }
        }
        @keyframes soroTendril5 {
          0%   { transform: translate(-20px, -10px) scale(1); }
          40%  { transform: translate(40px,   45px) scale(1.2); }
          70%  { transform: translate(-55px,  20px) scale(0.85); }
          100% { transform: translate(-20px, -10px) scale(1); }
        }
        @keyframes soroTendril6 {
          0%   { transform: translate(40px,  70px) rotate(60deg); }
          30%  { transform: translate(-90px,  30px) rotate(-20deg); }
          60%  { transform: translate(70px,  -80px) rotate(80deg); }
          100% { transform: translate(40px,   70px) rotate(60deg); }
        }

        /* Listening ripple rings */
        @keyframes soroRippleRing {
          0%   { transform: translate(-50%,-50%) scale(1);   opacity: 0.5; }
          100% { transform: translate(-50%,-50%) scale(3);   opacity: 0; }
        }

        /* Send ripples */
        @keyframes soroRipple {
          0%   { transform: translate(-50%,-50%) scale(1);  opacity: 0.8; }
          100% { transform: translate(-50%,-50%) scale(14); opacity: 0; }
        }
      `}</style>

      <div className="rounded-2xl shadow-2xl overflow-hidden"
        style={{
          border: `1.5px solid ${AGENTS[activeAgent].colorBorder}`,
          boxShadow: `0 0 40px ${AGENTS[activeAgent].colorBg}, 0 20px 50px rgba(0,0,0,0.5)`,
          transition: 'border-color 0.3s, box-shadow 0.3s'
        }}>

        {/* Agent Tabs — Nelson & Poohbah admin only */}
        <div className="flex border-b border-white/10" style={{ background: 'rgb(8,12,32)' }}>
          {visibleAgents.map((agent, idx) => {
            const Icon = agent.icon;
            const isActive = activeAgent === idx;
            return (
              <button key={agent.key} onClick={() => setActiveAgent(idx)}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold transition-all"
                style={{
                  color: isActive ? agent.color : 'rgba(255,255,255,0.4)',
                  borderBottom: isActive ? `2px solid ${agent.color}` : '2px solid transparent',
                  background: isActive ? `${agent.colorBg}` : 'transparent'
                }}>
                <Icon className="w-3.5 h-3.5" />
                {agent.name}
              </button>
            );
          })}
        </div>

        <div style={{ background: 'rgba(10, 14, 39, 0.97)' }}>
          <AgentChat
            key={AGENTS[activeAgent].key}
            agent={AGENTS[activeAgent]}
            vitals={vitals}
            profile={profile}
            adminMode={adminMode}
          />
        </div>
      </div>
    </div>
  );
}