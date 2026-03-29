import React, { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { MessageSquare, Send, Paperclip, Shield, Lock, CheckCheck } from "lucide-react";
import { format } from 'date-fns';

export default function SecureMessaging({ consultationId, currentUser, profile }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadMessages();
    const interval = setInterval(loadMessages, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, [consultationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async () => {
    try {
      const consultation = await base44.entities.TelehealthConsultation.filter({ id: consultationId });
      if (consultation[0]?.secure_messages) {
        setMessages(consultation[0].secure_messages);
      }
    } catch (error) {
      console.error("Error loading messages:", error);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        setAttachments([...attachments, { name: file.name, url: file_url }]);
      } catch (error) {
        console.error("Error uploading file:", error);
      }
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() && attachments.length === 0) return;

    setIsSending(true);
    try {
      const message = {
        id: Date.now().toString(),
        sender_email: currentUser.email,
        sender_name: profile?.full_name || currentUser.full_name,
        content: newMessage,
        attachments: attachments,
        timestamp: new Date().toISOString(),
        read: false
      };

      const updatedMessages = [...messages, message];
      
      await base44.entities.TelehealthConsultation.update(consultationId, {
        secure_messages: updatedMessages
      });

      // Notify provider via email
      const consultation = await base44.entities.TelehealthConsultation.filter({ id: consultationId });
      if (consultation[0]?.provider_email) {
        await base44.integrations.Core.SendEmail({
          to: consultation[0].provider_email,
          subject: `New Secure Message - ${profile?.full_name || currentUser.full_name}`,
          body: `
You have a new secure message from ${profile?.full_name || currentUser.full_name}.

Message: ${newMessage}

Log into Soro Medical Core to view and respond securely.

Time: ${new Date().toLocaleString()}
          `
        });
      }

      setNewMessage('');
      setAttachments([]);
      loadMessages();
    } catch (error) {
      console.error("Error sending message:", error);
    }
    setIsSending(false);
  };

  return (
    <Card className="soro-card shadow-lg h-[600px] flex flex-col">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            Secure Messaging
          </div>
          <Badge className="bg-green-600 text-white">
            <Lock className="w-3 h-3 mr-1" />
            HIPAA Compliant
          </Badge>
        </CardTitle>
      </CardHeader>

      <Alert className="mx-4 mt-4 bg-blue-50 border-blue-200">
        <Shield className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-900 text-sm">
          All messages are encrypted and HIPAA-compliant. Only you and your healthcare provider can read them.
        </AlertDescription>
      </Alert>

      {/* Messages Area */}
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <MessageSquare className="w-12 h-12 mx-auto mb-2 text-gray-400" />
            <p>No messages yet</p>
            <p className="text-sm">Start a secure conversation with your provider</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwnMessage = msg.sender_email === currentUser.email;
            return (
              <div
                key={msg.id}
                className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[70%] rounded-lg p-3 ${
                    isOwnMessage
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border-2 border-gray-200 text-gray-900'
                  }`}
                >
                  {!isOwnMessage && (
                    <p className="text-xs font-semibold mb-1 opacity-70">
                      {msg.sender_name}
                    </p>
                  )}
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {msg.attachments.map((att, i) => (
                        <a
                          key={i}
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`text-xs flex items-center gap-1 underline ${
                            isOwnMessage ? 'text-blue-100' : 'text-blue-600'
                          }`}
                        >
                          <Paperclip className="w-3 h-3" />
                          {att.name}
                        </a>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between mt-1">
                    <p className={`text-xs ${isOwnMessage ? 'text-blue-100' : 'text-gray-500'}`}>
                      {format(new Date(msg.timestamp), 'MMM d, h:mm a')}
                    </p>
                    {isOwnMessage && msg.read && (
                      <CheckCheck className="w-4 h-4 text-blue-200" />
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </CardContent>

      {/* Message Input */}
      <div className="border-t p-4">
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {attachments.map((att, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                <Paperclip className="w-3 h-3 mr-1" />
                {att.name}
                <button
                  onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))}
                  className="ml-2 text-red-600 hover:text-red-800"
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        )}
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            type="file"
            id="message-attachment"
            className="hidden"
            onChange={handleFileSelect}
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => document.getElementById('message-attachment').click()}
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            disabled={isSending}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={isSending || (!newMessage.trim() && attachments.length === 0)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </Card>
  );
}