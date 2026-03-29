import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import MobileSelect from "@/components/ui/MobileSelect";
import { Save, Calendar, ExternalLink, Sparkles, Bell } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from 'date-fns';
import { base44 } from "@/api/base44Client";
import { Alert, AlertDescription } from "@/components/ui/alert";

// HotDoc helper functions
const isHotDocUrl = (url) => {
  if (!url) return false;
  const hotdocPatterns = ['hotdoc.com.au', 'www.hotdoc.com.au', 'app.hotdoc.com.au'];
  return hotdocPatterns.some(pattern => url.toLowerCase().includes(pattern));
};

const formatHotDocUrl = (url) => {
  if (!url) return 'Book Online';
  return isHotDocUrl(url) ? 'Book via HotDoc' : 'Book Online';
};

const openHotDocBooking = (url) => {
  if (!url) return;
  let bookingUrl = url;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    bookingUrl = 'https://' + url;
  }
  window.open(bookingUrl, '_blank', 'noopener,noreferrer');
};

export default function AppointmentForm({ appointment, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(appointment ? {
    ...appointment,
    appointment_date: appointment.appointment_date ? format(new Date(appointment.appointment_date), "yyyy-MM-dd'T'HH:mm") : '',
    reminder_enabled: appointment.reminder_enabled !== false,
    reminder_times: appointment.reminder_times || ['24_hours', '1_hour'],
    reminder_methods: appointment.reminder_methods || ['email', 'in_app']
  } : {
    title: '',
    doctor_name: '',
    appointment_date: '',
    location: '',
    appointment_type: 'checkup',
    notes: '',
    reminder_enabled: true,
    reminder_times: ['24_hours', '1_hour'],
    reminder_methods: ['email', 'in_app']
  });

  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  useEffect(() => {
    loadDoctors();
  }, []);

  useEffect(() => {
    // Find matching doctor when doctor_name changes
    if (formData.doctor_name && doctors.length > 0) {
      const matchingDoctor = doctors.find(d =>
        d.doctor_name.toLowerCase() === formData.doctor_name.toLowerCase()
      );
      setSelectedDoctor(matchingDoctor || null);
    } else {
      setSelectedDoctor(null);
    }
  }, [formData.doctor_name, doctors]);

  const loadDoctors = async () => {
    try {
      const allDoctors = await base44.entities.DoctorSpecialist.list();
      setDoctors(allDoctors);
    } catch (error) {
      console.error("Error loading doctors:", error);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      appointment_date: new Date(formData.appointment_date).toISOString()
    });
  };

  const hasHotDocBooking = selectedDoctor && selectedDoctor.booking_url && isHotDocUrl(selectedDoctor.booking_url);

  return (
    <Card className="soro-card shadow-lg border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          {appointment ? 'Edit Appointment' : 'Add New Appointment'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {hasHotDocBooking && (
          <Alert className="mb-4 bg-purple-50 border-purple-200">
            <Sparkles className="h-4 w-4 text-purple-600" />
            <AlertDescription className="text-purple-900">
              <strong>HotDoc Booking Available!</strong> {selectedDoctor.doctor_name} uses online booking.
              <Button
                type="button"
                onClick={() => openHotDocBooking(selectedDoctor.booking_url)}
                className="ml-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                size="sm"
              >
                {formatHotDocUrl(selectedDoctor.booking_url)}
                <ExternalLink className="w-3 h-3 ml-2" />
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="title">Appointment Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="e.g., Annual Checkup"
                required
              />
            </div>
            <div>
              <Label htmlFor="appointment_date">Date & Time *</Label>
              <Input
                id="appointment_date"
                type="datetime-local"
                value={formData.appointment_date}
                onChange={(e) => handleInputChange('appointment_date', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="doctor_name">Doctor / Specialist</Label>
              <Input
                id="doctor_name"
                value={formData.doctor_name}
                onChange={(e) => handleInputChange('doctor_name', e.target.value)}
                placeholder="Dr. Smith"
                list="doctors-list"
              />
              <datalist id="doctors-list">
                {doctors.map(d => (
                  <option key={d.id} value={d.doctor_name} />
                ))}
              </datalist>
              {selectedDoctor && selectedDoctor.clinic_name && (
                <p className="text-xs text-gray-400 mt-1">
                  {selectedDoctor.clinic_name} • {selectedDoctor.specialty || 'General Practice'}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                placeholder="e.g., General Hospital, Room 302"
              />
            </div>
            <div className="md:col-span-2">
              <Label>Appointment Type</Label>
              <MobileSelect
                value={formData.appointment_type}
                onValueChange={(value) => handleInputChange('appointment_type', value)}
                placeholder="Select type"
                className="w-full"
                options={[
                  { value: 'checkup', label: 'Checkup' },
                  { value: 'specialist', label: 'Specialist Visit' },
                  { value: 'test', label: 'Lab/Test' },
                  { value: 'surgery', label: 'Surgery' },
                  { value: 'follow_up', label: 'Follow-up' },
                  { value: 'other', label: 'Other' },
                ]}
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="e.g., Discuss recent VT episodes, bring list of medications..."
              />
            </div>
          </div>

          {/* Reminder Settings */}
          <Card className="bg-blue-50 border-blue-200 mt-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-blue-900">
                <Bell className="w-5 h-5" />
                Appointment Reminders
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="reminder_enabled"
                  checked={formData.reminder_enabled}
                  onCheckedChange={(checked) => handleInputChange('reminder_enabled', checked)}
                />
                <Label htmlFor="reminder_enabled" className="text-sm font-normal cursor-pointer text-gray-700">
                  Send me automatic reminders for this appointment
                </Label>
              </div>

              {formData.reminder_enabled && (
                <>
                  <div>
                    <Label className="text-sm font-semibold mb-2 block text-gray-700">⏰ When to remind me:</Label>
                    <div className="space-y-2 pl-2">
                      {[
                        { value: '24_hours', label: '24 hours before appointment' },
                        { value: '12_hours', label: '12 hours before appointment' },
                        { value: '6_hours', label: '6 hours before appointment' },
                        { value: '1_hour', label: '1 hour before appointment' },
                        { value: '30_minutes', label: '30 minutes before appointment' }
                      ].map(time => (
                        <div key={time.value} className="flex items-center gap-2">
                          <Checkbox
                            id={`time_${time.value}`}
                            checked={formData.reminder_times.includes(time.value)}
                            onCheckedChange={(checked) => {
                              const times = checked 
                                ? [...formData.reminder_times, time.value]
                                : formData.reminder_times.filter(t => t !== time.value);
                              handleInputChange('reminder_times', times);
                            }}
                          />
                          <Label htmlFor={`time_${time.value}`} className="text-sm font-normal cursor-pointer text-gray-700">
                            {time.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-semibold mb-2 block text-gray-700">📧 How to remind me:</Label>
                    <div className="space-y-2 pl-2">
                      {[
                        { value: 'email', label: 'Email notification (recommended)' },
                        { value: 'in_app', label: 'In-app notification' }
                      ].map(method => (
                        <div key={method.value} className="flex items-center gap-2">
                          <Checkbox
                            id={`method_${method.value}`}
                            checked={formData.reminder_methods.includes(method.value)}
                            onCheckedChange={(checked) => {
                              const methods = checked 
                                ? [...formData.reminder_methods, method.value]
                                : formData.reminder_methods.filter(m => m !== method.value);
                              handleInputChange('reminder_methods', methods);
                            }}
                          />
                          <Label htmlFor={`method_${method.value}`} className="text-sm font-normal cursor-pointer text-gray-700">
                            {method.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Alert className="bg-white border-blue-300">
                    <Bell className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-900 text-xs">
                      Your reminders will include: appointment time, doctor name, location, and any notes you've added.
                    </AlertDescription>
                  </Alert>
                </>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" className="soro-gradient text-white">
              <Save className="w-4 h-4 mr-2" />
              {appointment ? 'Update Appointment' : 'Save Appointment'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}