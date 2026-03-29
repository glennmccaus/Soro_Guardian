import React from 'react';
import { Button } from '@/components/ui/button';
import { MessageSquare } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function SMSButton({ phoneNumber, message, priority = 'routine', label = 'Send SMS' }) {
  const [loading, setLoading] = React.useState(false);

  const handleSMS = async () => {
    setLoading(true);
    try {
      const { data } = await base44.functions.invoke('smartSMS', {
        to: phoneNumber,
        message: message,
        priority: priority // 'emergency', 'critical', or 'routine'
      });

      if (data.method === 'twilio_automatic') {
        alert('✅ Emergency SMS sent automatically!');
      } else {
        // Open SMS app with pre-filled message
        window.location.href = data.sms_link;
      }
    } catch (error) {
      console.error('SMS error:', error);
      alert('❌ Failed to send SMS: ' + error.message);
    }
    setLoading(false);
  };

  return (
    <Button
      onClick={handleSMS}
      disabled={loading}
      className={priority === 'emergency' ? 'soro-btn-emergency' : 'soro-btn-blue'}
    >
      <MessageSquare className="w-4 h-4 mr-2" />
      {loading ? 'Sending...' : label}
    </Button>
  );
}