import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calendar, Clock, User, AlertTriangle } from "lucide-react";
import { format, addDays } from 'date-fns';

export default function ConsultationScheduler({ profile, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    provider_name: '',
    provider_email: '',
    provider_type: 'doctor',
    consultation_type: 'scheduled',
    scheduled_time: '',
    reason: '',
    is_emergency: false,
    recording_consent: false
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      scheduled_time: new Date(formData.scheduled_time).toISOString()
    });
  };

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getSuggestedTimes = () => {
    const times = [];
    for (let i = 1; i <= 7; i++) {
      const date = addDays(new Date(), i);
      times.push({
        label: format(date, 'EEEE, MMM d @ 10:00 AM'),
        value: new Date(date.setHours(10, 0, 0, 0)).toISOString().slice(0, 16)
      });
      times.push({
        label: format(date, 'EEEE, MMM d @ 2:00 PM'),
        value: new Date(date.setHours(14, 0, 0, 0)).toISOString().slice(0, 16)
      });
    }
    return times.slice(0, 10);
  };

  return (
    <Card className="soro-card shadow-2xl border-4 border-blue-200">
      <CardHeader className="bg-blue-50">
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          Request Telehealth Consultation
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Emergency Toggle */}
          <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg border-2 border-orange-200">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
              <div>
                <Label htmlFor="is_emergency" className="font-semibold text-gray-900">
                  Emergency Consultation
                </Label>
                <p className="text-sm text-gray-600">Request immediate availability</p>
              </div>
            </div>
            <Switch
              id="is_emergency"
              checked={formData.is_emergency}
              onCheckedChange={(checked) => updateField('is_emergency', checked)}
            />
          </div>

          {formData.is_emergency && (
            <Alert className="bg-red-50 border-red-200">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-900">
                <strong>Emergency consultations</strong> are prioritized and providers will be notified immediately. For life-threatening emergencies, call 000.
              </AlertDescription>
            </Alert>
          )}

          {/* Provider Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="provider_name">Healthcare Provider Name *</Label>
              <Input
                id="provider_name"
                value={formData.provider_name}
                onChange={(e) => updateField('provider_name', e.target.value)}
                placeholder="Dr. Sarah Johnson"
                required
              />
            </div>
            <div>
              <Label htmlFor="provider_email">Provider Email *</Label>
              <Input
                id="provider_email"
                type="email"
                value={formData.provider_email}
                onChange={(e) => updateField('provider_email', e.target.value)}
                placeholder="doctor@clinic.com"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="provider_type">Provider Type</Label>
              <Select
                value={formData.provider_type}
                onValueChange={(value) => updateField('provider_type', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="doctor">General Practitioner</SelectItem>
                  <SelectItem value="cardiologist">Cardiologist</SelectItem>
                  <SelectItem value="nurse">Nurse Practitioner</SelectItem>
                  <SelectItem value="carer">Professional Carer</SelectItem>
                  <SelectItem value="therapist">Therapist</SelectItem>
                  <SelectItem value="pharmacist">Pharmacist</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="consultation_type">Consultation Type</Label>
              <Select
                value={formData.consultation_type}
                onValueChange={(value) => updateField('consultation_type', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">General Checkup</SelectItem>
                  <SelectItem value="follow_up">Follow-up Visit</SelectItem>
                  <SelectItem value="medication_review">Medication Review</SelectItem>
                  <SelectItem value="post_vt_check">Post-VT Episode Check</SelectItem>
                  <SelectItem value="mental_health">Mental Health</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Scheduling */}
          <div>
            <Label htmlFor="scheduled_time">Preferred Date & Time *</Label>
            <Input
              id="scheduled_time"
              type="datetime-local"
              value={formData.scheduled_time}
              onChange={(e) => updateField('scheduled_time', e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              required
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <p className="text-xs text-gray-600 w-full">Quick select:</p>
              {getSuggestedTimes().slice(0, 4).map((time, i) => (
                <Button
                  key={i}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => updateField('scheduled_time', time.value)}
                  className="text-xs"
                >
                  {time.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Reason */}
          <div>
            <Label htmlFor="reason">Reason for Consultation *</Label>
            <Textarea
              id="reason"
              value={formData.reason}
              onChange={(e) => updateField('reason', e.target.value)}
              placeholder="Please describe your symptoms or reason for consultation..."
              className="min-h-24"
              required
            />
          </div>

          {/* Medical Context Auto-Share Notice */}
          {profile && (
            <Alert className="bg-blue-50 border-blue-200">
              <User className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900 text-sm">
                <strong>Medical Context:</strong> Your medical profile, cardiac history, and current medications will be automatically shared with the provider for this consultation.
                {profile.cardiac_history?.vt_episodes && (
                  <span className="block mt-1 text-red-700 font-semibold">
                    ⚡ Provider will be informed of your VT episode history
                  </span>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Recording Consent */}
          <div className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
            <Switch
              id="recording_consent"
              checked={formData.recording_consent}
              onCheckedChange={(checked) => updateField('recording_consent', checked)}
            />
            <Label htmlFor="recording_consent" className="text-sm cursor-pointer">
              I consent to this consultation being recorded for medical records (optional)
            </Label>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button 
              type="submit" 
              className={`flex-1 ${formData.is_emergency ? 'bg-red-600 hover:bg-red-700' : 'soro-gradient'} text-white`}
            >
              <Calendar className="w-4 h-4 mr-2" />
              {formData.is_emergency ? 'Request Emergency Call' : 'Schedule Consultation'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}