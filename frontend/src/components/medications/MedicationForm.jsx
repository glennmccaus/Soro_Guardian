import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, X, Save, Heart, AlertTriangle, Clock } from "lucide-react";

export default function MedicationForm({ medication, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(medication || {
    medication_name: '',
    dosage: '',
    frequency: '',
    prescribing_doctor: '',
    prescription_date: '',
    expiration_date: '',
    refills_remaining: '',
    is_critical: false,
    is_cardiac: false,
    timing_schedule: {
      morning: false,
      lunch: false,
      evening: false,
      night: false,
      specific_times: []
    },
    side_effects_warnings: '',
    interaction_warnings: '',
    emergency_instructions: '',
    notes: ''
  });

  const [newSpecificTime, setNewSpecificTime] = useState('');

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleTimingChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      timing_schedule: {
        ...prev.timing_schedule,
        [field]: value
      }
    }));
  };

  const addSpecificTime = () => {
    if (newSpecificTime) {
      const currentTimes = formData.timing_schedule.specific_times || [];
      if (!currentTimes.includes(newSpecificTime)) {
        handleTimingChange('specific_times', [...currentTimes, newSpecificTime]);
      }
      setNewSpecificTime('');
    }
  };

  const removeSpecificTime = (timeToRemove) => {
    const currentTimes = formData.timing_schedule.specific_times || [];
    handleTimingChange('specific_times', currentTimes.filter(time => time !== timeToRemove));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <Card className="soro-card shadow-lg border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-blue-600" />
          {medication ? 'Edit Medication' : 'Add New Medication'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="schedule">Schedule & Timing</TabsTrigger>
              <TabsTrigger value="warnings">Warnings & Notes</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="medication_name">Medication Name *</Label>
                  <Input
                    id="medication_name"
                    value={formData.medication_name}
                    onChange={(e) => handleInputChange('medication_name', e.target.value)}
                    placeholder="e.g., Metoprolol, Warfarin, Aspirin"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="dosage">Dosage *</Label>
                  <Input
                    id="dosage"
                    value={formData.dosage}
                    onChange={(e) => handleInputChange('dosage', e.target.value)}
                    placeholder="e.g., 25mg, 81mg, 5mg"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="frequency">Frequency</Label>
                  <Input
                    id="frequency"
                    value={formData.frequency}
                    onChange={(e) => handleInputChange('frequency', e.target.value)}
                    placeholder="e.g., Once daily, Twice daily, As needed"
                  />
                </div>

                <div>
                  <Label htmlFor="prescribing_doctor">Prescribing Doctor</Label>
                  <Input
                    id="prescribing_doctor"
                    value={formData.prescribing_doctor}
                    onChange={(e) => handleInputChange('prescribing_doctor', e.target.value)}
                    placeholder="Doctor's name"
                  />
                </div>

                <div>
                  <Label htmlFor="prescription_date">Prescription Date</Label>
                  <Input
                    id="prescription_date"
                    type="date"
                    value={formData.prescription_date}
                    onChange={(e) => handleInputChange('prescription_date', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="expiration_date">Expiration Date</Label>
                  <Input
                    id="expiration_date"
                    type="date"
                    value={formData.expiration_date}
                    onChange={(e) => handleInputChange('expiration_date', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="refills_remaining">Refills Remaining</Label>
                  <Input
                    id="refills_remaining"
                    type="number"
                    min="0"
                    value={formData.refills_remaining}
                    onChange={(e) => handleInputChange('refills_remaining', parseInt(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_critical"
                    checked={formData.is_critical}
                    onCheckedChange={(checked) => handleInputChange('is_critical', checked)}
                  />
                  <Label htmlFor="is_critical" className="font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    Critical for emergency situations
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_cardiac"
                    checked={formData.is_cardiac}
                    onCheckedChange={(checked) => handleInputChange('is_cardiac', checked)}
                  />
                  <Label htmlFor="is_cardiac" className="font-medium flex items-center gap-2">
                    <Heart className="w-4 h-4 text-red-600" />
                    Cardiac medication
                  </Label>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="schedule" className="space-y-4">
              <div>
                <Label className="text-base font-semibold mb-4 block">Daily Schedule</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="morning"
                      checked={formData.timing_schedule.morning}
                      onCheckedChange={(checked) => handleTimingChange('morning', checked)}
                    />
                    <Label htmlFor="morning">Morning</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="lunch"
                      checked={formData.timing_schedule.lunch}
                      onCheckedChange={(checked) => handleTimingChange('lunch', checked)}
                    />
                    <Label htmlFor="lunch">Lunch</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="evening"
                      checked={formData.timing_schedule.evening}
                      onCheckedChange={(checked) => handleTimingChange('evening', checked)}
                    />
                    <Label htmlFor="evening">Evening</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="night"
                      checked={formData.timing_schedule.night}
                      onCheckedChange={(checked) => handleTimingChange('night', checked)}
                    />
                    <Label htmlFor="night">Night</Label>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-base font-semibold mb-4 block">Specific Times</Label>
                <div className="flex gap-2 mb-3">
                  <Input
                    type="time"
                    value={newSpecificTime}
                    onChange={(e) => setNewSpecificTime(e.target.value)}
                    placeholder="Add specific time"
                  />
                  <Button type="button" onClick={addSpecificTime} variant="outline">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {formData.timing_schedule.specific_times?.map((time, index) => (
                    <Badge key={index} variant="outline" className="pr-1">
                      {time}
                      <button
                        type="button"
                        onClick={() => removeSpecificTime(time)}
                        className="ml-2 hover:bg-gray-200 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="warnings" className="space-y-4">
              <div>
                <Label htmlFor="side_effects_warnings">Side Effects & Warnings</Label>
                <Textarea
                  id="side_effects_warnings"
                  value={formData.side_effects_warnings}
                  onChange={(e) => handleInputChange('side_effects_warnings', e.target.value)}
                  placeholder="Important side effects or warnings to be aware of..."
                  className="h-20"
                />
              </div>

              <div>
                <Label htmlFor="interaction_warnings">Drug Interaction Warnings</Label>
                <Textarea
                  id="interaction_warnings"
                  value={formData.interaction_warnings}
                  onChange={(e) => handleInputChange('interaction_warnings', e.target.value)}
                  placeholder="Important drug interactions or contraindications..."
                  className="h-20"
                />
              </div>

              <div>
                <Label htmlFor="emergency_instructions">Emergency Instructions</Label>
                <Textarea
                  id="emergency_instructions"
                  value={formData.emergency_instructions}
                  onChange={(e) => handleInputChange('emergency_instructions', e.target.value)}
                  placeholder="Special instructions for emergency situations (e.g., 'Do not skip doses', 'Continue during surgery', etc.)..."
                  className="h-20"
                />
              </div>

              <div>
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  placeholder="Any additional notes about this medication..."
                  className="h-16"
                />
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" className="soro-gradient text-white">
              <Save className="w-4 h-4 mr-2" />
              {medication ? 'Update Medication' : 'Save Medication'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}