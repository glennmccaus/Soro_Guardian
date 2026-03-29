import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import MobileSelect from "@/components/ui/MobileSelect";
import { FileText, Save, X } from "lucide-react";

export default function PrescriptionForm({ prescription, pharmacies, doctors, medications, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(prescription || {
    medication_name: '',
    medication_id: '',
    doctor_id: '',
    doctor_name: '',
    pharmacy_id: '',
    pharmacy_name: '',
    script_number: '',
    issue_date: '',
    expiry_date: '',
    repeats_total: 0,
    repeats_remaining: 0,
    is_active: true,
    notes: ''
  });

  const handleMedicationSelect = (medId) => {
    const med = medications.find(m => m.id === medId);
    setFormData({
      ...formData,
      medication_id: medId,
      medication_name: med?.medication_name || ''
    });
  };

  const handleDoctorSelect = (docId) => {
    const doc = doctors.find(d => d.id === docId);
    setFormData({
      ...formData,
      doctor_id: docId,
      doctor_name: doc?.doctor_name || ''
    });
  };

  const handlePharmacySelect = (pharmId) => {
    const pharm = pharmacies.find(p => p.id === pharmId);
    setFormData({
      ...formData,
      pharmacy_id: pharmId,
      pharmacy_name: pharm?.pharmacy_name || ''
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <Card className="soro-card shadow-lg border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          {prescription ? 'Edit Prescription' : 'Add New Prescription'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="medication">Medication *</Label>
              <MobileSelect
                value={formData.medication_id}
                onValueChange={handleMedicationSelect}
                placeholder="Select medication"
                className="w-full"
                options={[
                  ...medications.map(med => ({ value: med.id, label: `${med.medication_name} - ${med.dosage}` })),
                  { value: 'custom', label: 'Custom (enter manually)' }
                ]}
              />
              {(!formData.medication_id || formData.medication_id === 'custom') && (
                <Input
                  className="mt-2"
                  value={formData.medication_name}
                  onChange={(e) => setFormData({...formData, medication_name: e.target.value})}
                  placeholder="Medication name"
                  required
                />
              )}
            </div>

            <div>
              <Label>Prescribing Doctor</Label>
              <MobileSelect
                value={formData.doctor_id}
                onValueChange={handleDoctorSelect}
                placeholder="Select doctor"
                className="w-full"
                options={doctors.map(doc => ({ value: doc.id, label: doc.doctor_name }))}
              />
            </div>

            <div>
              <Label>Pharmacy Holding Script</Label>
              <MobileSelect
                value={formData.pharmacy_id}
                onValueChange={handlePharmacySelect}
                placeholder="Select pharmacy"
                className="w-full"
                options={pharmacies.map(pharm => ({ value: pharm.id, label: pharm.pharmacy_name }))}
              />
            </div>

            <div>
              <Label htmlFor="script_number">Script Number</Label>
              <Input
                id="script_number"
                value={formData.script_number}
                onChange={(e) => setFormData({...formData, script_number: e.target.value})}
                placeholder="e.g., PBS12345"
              />
            </div>

            <div>
              <Label htmlFor="issue_date">Issue Date *</Label>
              <Input
                id="issue_date"
                type="date"
                value={formData.issue_date}
                onChange={(e) => setFormData({...formData, issue_date: e.target.value})}
                required
              />
            </div>

            <div>
              <Label htmlFor="expiry_date">Expiry Date *</Label>
              <Input
                id="expiry_date"
                type="date"
                value={formData.expiry_date}
                onChange={(e) => setFormData({...formData, expiry_date: e.target.value})}
                required
              />
            </div>

            <div>
              <Label htmlFor="repeats_total">Total Repeats</Label>
              <Input
                id="repeats_total"
                type="number"
                min="0"
                value={formData.repeats_total}
                onChange={(e) => setFormData({...formData, repeats_total: parseInt(e.target.value) || 0})}
              />
            </div>

            <div>
              <Label htmlFor="repeats_remaining">Repeats Remaining</Label>
              <Input
                id="repeats_remaining"
                type="number"
                min="0"
                value={formData.repeats_remaining}
                onChange={(e) => setFormData({...formData, repeats_remaining: parseInt(e.target.value) || 0})}
              />
            </div>

            <div className="md:col-span-2 bg-white p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                  className="w-4 h-4"
                />
                <Label htmlFor="is_active" className="text-gray-900">Prescription is active</Label>
              </div>
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Additional notes..."
                className="w-full p-2 rounded-lg border bg-white text-gray-900"
                rows={2}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel} className="soro-btn">
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button type="submit" className="soro-btn-gold">
              <Save className="w-4 h-4 mr-2" />
              {prescription ? 'Update' : 'Save'} Prescription
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}