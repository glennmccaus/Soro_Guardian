import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createPageUrl } from "@/utils";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Shield, 
  User, 
  Bot, 
  Users,
  AlertTriangle,
  Lock,
  Unlock,
  Clock
} from "lucide-react";

export default function ChainOfCustody() {
  const navigate = useNavigate();
  const [chain, setChain] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [sessionValid, setSessionValid] = useState(false);

  useEffect(() => {
    verifySecuritySession();
  }, []);

  const verifySecuritySession = async () => {
    const sessionToken = localStorage.getItem('soro_security_session');
    if (!sessionToken) {
      navigate(createPageUrl('SecurityLogin'));
      return;
    }

    try {
      const { data } = await base44.functions.invoke('securityAuth', {
        action: 'verify',
        session_token: sessionToken
      });

      if (!data.valid) {
        navigate(createPageUrl('SecurityLogin'));
        return;
      }

      setSessionValid(true);
      loadChainOfCustody();
    } catch (err) {
      navigate(createPageUrl('SecurityLogin'));
    }
  };

  const loadChainOfCustody = async () => {
    setLoading(true);
    try {
      const user = await base44.auth.me();
      const sessionToken = localStorage.getItem('soro_security_session');
      
      const { data } = await base44.functions.invoke('securityUtils', {
        action: 'chain_of_custody',
        user_email: user.email,
        session_token: sessionToken
      });

      setChain(data.chain || []);
      
      // Calculate stats
      const stats = {
        total_changes: data.custody_changes,
        ai_disabled_count: data.chain.filter(c => c.action === 'handover_initiated').length,
        ai_resumed_count: data.chain.filter(c => c.action === 'ai_resumed').length,
        emergency_revokes: data.chain.filter(c => c.action === 'emergency_revoked').length,
        current_control: data.chain.length > 0 ? data.chain[0].control_actor : 'ai'
      };
      
      setStats(stats);
    } catch (error) {
      console.error('Error loading chain:', error);
    }
    setLoading(false);
  };

  const getActorIcon = (actor) => {
    switch (actor) {
      case 'ai': return <Bot className="w-4 h-4 text-blue-500" />;
      case 'user': return <User className="w-4 h-4 text-purple-500" />;
      case 'carer': return <Users className="w-4 h-4 text-green-500" />;
      case 'emergency_responder': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      default: return <Shield className="w-4 h-4 text-gray-500" />;
    }
  };

  const getActionIcon = (action) => {
    if (action.includes('handover') || action.includes('revoked')) {
      return <Lock className="w-5 h-5 text-red-500" />;
    }
    return <Unlock className="w-5 h-5 text-green-500" />;
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-AU', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  if (!sessionValid) {
    return null;
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white">Chain of Custody</h1>
          <p className="text-gray-400">Complete audit trail of who controlled what, when</p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="soro-card">
              <CardContent className="p-4">
                <p className="text-sm text-gray-400">Total Changes</p>
                <p className="text-2xl font-bold">{stats.total_changes}</p>
              </CardContent>
            </Card>
            
            <Card className="soro-card">
              <CardContent className="p-4">
                <p className="text-sm text-gray-400">AI Disabled</p>
                <p className="text-2xl font-bold text-red-500">{stats.ai_disabled_count}</p>
              </CardContent>
            </Card>
            
            <Card className="soro-card">
              <CardContent className="p-4">
                <p className="text-sm text-gray-400">AI Resumed</p>
                <p className="text-2xl font-bold text-green-500">{stats.ai_resumed_count}</p>
              </CardContent>
            </Card>
            
            <Card className="soro-card">
              <CardContent className="p-4">
                <p className="text-sm text-gray-400">Current Control</p>
                <div className="flex items-center gap-2 mt-1">
                  {getActorIcon(stats.current_control)}
                  <p className="text-lg font-bold">{stats.current_control?.toUpperCase()}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Explanation */}
        <Alert className="bg-blue-50 border-blue-200">
          <Shield className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-900">
            <strong>Legal Protection:</strong> Every control change is timestamped and logged. 
            This provides forensic-grade evidence of who had authority over the AI at any time. 
            Critical for liability protection and compliance.
          </AlertDescription>
        </Alert>

        {/* Chain Timeline */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              Authority Changes (Last 24 Hours)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center py-8 text-gray-400">Loading chain...</p>
            ) : chain.length === 0 ? (
              <p className="text-center py-8 text-gray-400">
                No authority changes in last 24 hours. AI has maintained continuous control.
              </p>
            ) : (
              <div className="space-y-4">
                {chain.map((step, i) => (
                  <div key={i} className="flex items-start gap-4 relative">
                    {/* Timeline line */}
                    {i < chain.length - 1 && (
                      <div className="absolute left-[22px] top-12 bottom-0 w-0.5 bg-blue-500/30" />
                    )}
                    
                    {/* Step indicator */}
                    <div className="w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold z-10 flex-shrink-0">
                      {step.step}
                    </div>
                    
                    {/* Event details */}
                    <div className="flex-1 bg-white/5 rounded-lg p-4">
                      <div className="flex items-center gap-3 mb-2">
                        {getActionIcon(step.action)}
                        <h4 className="font-semibold text-white text-lg">
                          {step.action.replace(/_/g, ' ').toUpperCase()}
                        </h4>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-400">Time</p>
                          <p className="text-white font-medium">{formatTime(step.timestamp)}</p>
                        </div>
                        
                        <div>
                          <p className="text-gray-400">Actor</p>
                          <div className="flex items-center gap-2">
                            {getActorIcon(step.actor)}
                            <p className="text-white font-medium">{step.actor}</p>
                          </div>
                        </div>
                        
                        <div>
                          <p className="text-gray-400">Control Handed To</p>
                          <div className="flex items-center gap-2">
                            {getActorIcon(step.control_actor)}
                            <p className="text-white font-medium">{step.control_actor || 'N/A'}</p>
                          </div>
                        </div>
                        
                        <div>
                          <p className="text-gray-400">Authority Level</p>
                          <Badge variant={step.authority_level === 'revoked' ? 'destructive' : 'default'}>
                            {step.authority_level}
                          </Badge>
                        </div>
                      </div>
                      
                      {step.details && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-blue-400 hover:text-blue-300 text-sm">
                            View Details
                          </summary>
                          <pre className="mt-2 text-xs bg-black/30 p-2 rounded overflow-x-auto">
                            {JSON.stringify(step.details, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Legal Notice */}
        <Alert className="bg-purple-50 border-purple-200">
          <Shield className="h-4 w-4 text-purple-600" />
          <AlertDescription className="text-purple-900 text-sm">
            <strong>Tamper-Proof Records:</strong> Each authority change is cryptographically hashed. 
            Any attempt to modify this history will be detected. This log can serve as legal evidence 
            in disputes about who had control of the AI system at any given time.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}