import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useCommonGround } from '@/components/commonground/CommonGroundContext';
import {
  MessageSquare,
  Send,
  User,
  Stethoscope,
  Users,
  Clock,
  CheckCircle2
} from 'lucide-react';

export default function SecureMessageCenter({ userRole = 'patient' }) {
  const { logEvent } = useCommonGround();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    loadMessages();
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    const user = await base44.auth.me();
    setCurrentUser(user);
  };

  const loadMessages = async () => {
    try {
      const events = await base44.entities.SOROEvent.filter({
        event_type: 'SECURE_MESSAGE'
      });
      
      setMessages(events.sort((a, b) => 
        new Date(a.timestamp) - new Date(b.timestamp)
      ));
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim()) return;

    setLoading(true);
    
    try {
      await logEvent({
        event_type: 'SECURE_MESSAGE',
        category: 'user',
        source_system: userRole === 'patient' ? 'patient_app' : 'family_dashboard',
        user_initiated: true,
        priority: 'medium',
        [`${userRole}_perspective`]: {
          message: newMessage,
          sender_role: userRole,
          sender_name: currentUser?.full_name || currentUser?.email
        }
      });

      setNewMessage('');
      await loadMessages();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    }
    
    setLoading(false);
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'doctor':
      case 'medical':
        return <Stethoscope className="w-4 h-4 text-blue-500" />;
      case 'family':
      case 'carer':
        return <Users className="w-4 h-4 text-orange-500" />;
      default:
        return <User className="w-4 h-4 text-green-500" />;
    }
  };

  const getRoleBadge = (role) => {
    const colors = {
      doctor: 'bg-blue-100 text-blue-800',
      medical: 'bg-blue-100 text-blue-800',
      family: 'bg-orange-100 text-orange-800',
      carer: 'bg-orange-100 text-orange-800',
      patient: 'bg-green-100 text-green-800'
    };
    
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-t-xl">
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="w-6 h-6" />
          Secure Messages
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-0">
        {/* Messages Area */}
        <div className="h-96 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-16 h-16 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">No messages yet</p>
            </div>
          ) : (
            messages.map((msg) => {
              const data = msg.data || {};
              const perspective = data.perspectives?.patient || 
                                 data.perspectives?.doctor || 
                                 data.perspectives?.family || {};
              const isOwn = msg.created_by === currentUser?.email;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] ${isOwn ? 'order-1' : ''}`}>
                    <div className={`rounded-lg p-3 ${
                      isOwn 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-gray-100 text-gray-900'
                    }`}>
                      <div className="flex items-center gap-2 mb-1">
                        {getRoleIcon(perspective.sender_role)}
                        <Badge className={getRoleBadge(perspective.sender_role)}>
                          {perspective.sender_name || 'Unknown'}
                        </Badge>
                      </div>
                      <p className="text-sm">{perspective.message}</p>
                    </div>
                    <div className="flex items-center gap-1 mt-1 px-2">
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span className="text-xs text-gray-500">
                        {new Date(msg.timestamp).toLocaleString()}
                      </span>
                      {isOwn && <CheckCircle2 className="w-3 h-3 text-green-500 ml-1" />}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input Area */}
        <div className="border-t p-4 bg-gray-50">
          <div className="flex gap-2">
            <Textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 resize-none"
              rows={2}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <Button
              onClick={sendMessage}
              disabled={loading || !newMessage.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            🔒 All messages are encrypted and logged to Common Ground
          </p>
        </div>
      </CardContent>
    </Card>
  );
}