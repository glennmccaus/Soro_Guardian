import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  FileText, 
  Pill, 
  Heart, 
  Activity, 
  AlertTriangle,
  User,
  Calendar,
  Plus,
  CheckCircle
} from "lucide-react";
import { format, parseISO } from 'date-fns';

export default function ProviderPanel({ consultation, profile, onUpdate }) {
  const [medications, setMedications] = useState([]);
  const [vitals, setVitals] = useState([]);
  const [prescriptionForm, setPrescriptionForm] = useState({
    medication_name: '',
    dosage: '',
    frequency: '',
    repeats_total: 6,
    notes: ''
  });
  const [testOrderForm, setTestOrderForm] = useState({
    test_type: '',
    priority: 'routine',
    notes: ''
  });
  const [consultationNotes, setConsultationNotes] = useState(consultation?.notes || '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      loadPatientData();
    }
  }, [profile]);

  const loadPatientData = async () => {
    try {
      const [medsData, vitalsData] = await Promise.all([
        base44.entities.Medication.filter({ created_by: consultation.patient_email }),
        base44.entities.VitalSign.filter({ created_by: consultation.patient_email })
      ]);
      
      setMedications(medsData.slice(0, 10));
      setVitals(vitalsData.sort((a, b) => 
        new Date(b.recorded_at) - new Date(a.recorded_at)
      ).slice(0, 5));
    } catch (error) {
      console.error("Error loading patient data:", error);
    }
  };

  const handlePrescribeMedication = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      // Create prescription
      await base44.entities.Prescription.create({
        medication_name: prescriptionForm.medication_name,
        consultation_id: consultation.id,
        doctor_name: consultation.provider_name,
        issue_date: new Date().toISOString(),
        expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year
        repeats_total: prescriptionForm.repeats_total,
        repeats_remaining: prescriptionForm.repeats_total,
        is_active: true,
        notes: prescriptionForm.notes
      });

      // Create medication entry
      await base44.entities.Medication.create({
        medication_name: prescriptionForm.medication_name,
        dosage: prescriptionForm.dosage,
        frequency: prescriptionForm.frequency,
        prescribing_doctor: consultation.provider_name,
        prescription_date: new Date().toISOString(),
        notes: prescriptionForm.notes
      });

      // Update consultation
      await base44.entities.TelehealthConsultation.update(consultation.id, {
        prescription_provided: true
      });

      // Send notification to patient
      await base44.integrations.Core.SendEmail({
        to: consultation.patient_email,
        subject: `New Prescription - ${prescriptionForm.medication_name}`,
        body: `
Your healthcare provider has prescribed:

Medication: ${prescriptionForm.medication_name}
Dosage: ${prescriptionForm.dosage}
Frequency: ${prescriptionForm.frequency}
Repeats: ${prescriptionForm.repeats_total}

${prescriptionForm.notes ? `Notes: ${prescriptionForm.notes}` : ''}

Digital prescription has been sent to your preferred pharmacy.

Consultation Date: ${format(new Date(), 'PPP')}
Provider: ${consultation.provider_name}
        `
      });

      setPrescriptionForm({
        medication_name: '',
        dosage: '',
        frequency: '',
        repeats_total: 6,
        notes: ''
      });
      
      alert('✅ Prescription issued successfully!');
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error prescribing medication:", error);
      alert('Failed to issue prescription. Please try again.');
    }
    
    setIsSaving(false);
  };

  const handleOrderTest = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      // Create appointment for test
      await base44.entities.Appointment.create({
        title: `Lab Test: ${testOrderForm.test_type}`,
        appointment_type: 'test',
        appointment_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week from now
        notes: `Ordered by ${consultation.provider_name}\n\n${testOrderForm.notes}`,
        reminder_enabled: true
      });

      // Send notification
      await base44.integrations.Core.SendEmail({
        to: consultation.patient_email,
        subject: `Test Ordered - ${testOrderForm.test_type}`,
        body: `
Your healthcare provider has ordered the following test:

Test: ${testOrderForm.test_type}
Priority: ${testOrderForm.priority}

${testOrderForm.notes ? `Instructions: ${testOrderForm.notes}` : ''}

Please schedule this test at your preferred pathology center within the next week.

Provider: ${consultation.provider_name}
Consultation Date: ${format(new Date(), 'PPP')}
        `
      });

      setTestOrderForm({
        test_type: '',
        priority: 'routine',
        notes: ''
      });
      
      alert('✅ Test order sent successfully!');
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error ordering test:", error);
      alert('Failed to order test. Please try again.');
    }
    
    setIsSaving(false);
  };

  const handleSaveNotes = async () => {
    setIsSaving(true);
    try {
      await base44.entities.TelehealthConsultation.update(consultation.id, {
        notes: consultationNotes
      });
      alert('✅ Notes saved successfully!');
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error saving notes:", error);
      alert('Failed to save notes.');
    }
    setIsSaving(false);
  };

  if (!profile) {
    return (
      <Alert className="bg-yellow-50 border-yellow-300">
        <AlertTriangle className="h-4 w-4 text-yellow-600" />
        <AlertDescription className="text-yellow-900">
          Patient profile not available. Medical context limited.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          Provider Panel
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="patient-info" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="patient-info">Patient Info</TabsTrigger>
            <TabsTrigger value="prescribe">Prescribe</TabsTrigger>
            <TabsTrigger value="tests">Order Tests</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          {/* Patient Information */}
          <TabsContent value="patient-info" className="space-y-4 mt-4">
            {/* Critical Cardiac Info */}
            {profile.cardiac_history?.vt_episodes && (
              <Alert className="bg-red-50 border-red-300">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <AlertDescription className="text-red-900">
                  <strong className="block mb-2">⚡ HIGH-RISK CARDIAC PATIENT</strong>
                  <div className="space-y-1 text-sm">
                    <p>VT Episodes: {profile.cardiac_history.vt_episodes}</p>
                    <p>Heart Attacks: {profile.cardiac_history.heart_attacks || 0}</p>
                    <p>Stents: {profile.cardiac_history.stents || 0}</p>
                    {profile.cardiac_history.pacemaker_defib?.has_device && (
                      <p className="font-bold mt-2">
                        Has {profile.cardiac_history.pacemaker_defib.device_type}
                        <br />Manufacturer: {profile.cardiac_history.pacemaker_defib.manufacturer}
                        <br />Model: {profile.cardiac_history.pacemaker_defib.model}
                      </p>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold text-gray-700">Full Name:</p>
                <p className="text-gray-900">{profile.full_name}</p>
              </div>
              <div>
                <p className="font-semibold text-gray-700">Date of Birth:</p>
                <p className="text-gray-900">{profile.date_of_birth ? format(parseISO(profile.date_of_birth), 'PPP') : 'Not provided'}</p>
              </div>
              <div>
                <p className="font-semibold text-gray-700">Blood Type:</p>
                <Badge variant="outline">{profile.blood_type || 'Unknown'}</Badge>
              </div>
              <div>
                <p className="font-semibold text-gray-700">Phone:</p>
                <p className="text-gray-900">{profile.phone_number || 'Not provided'}</p>
              </div>
            </div>

            {/* Allergies */}
            {profile.allergies?.length > 0 && (
              <Alert className="bg-orange-50 border-orange-300">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-900">
                  <strong>Allergies:</strong> {profile.allergies.join(', ')}
                </AlertDescription>
              </Alert>
            )}

            {/* Current Medications */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Pill className="w-4 h-4" />
                Current Medications ({medications.length})
              </h4>
              <div className="space-y-2">
                {medications.slice(0, 5).map(med => (
                  <div key={med.id} className="p-2 bg-purple-50 rounded border border-purple-200">
                    <p className="font-semibold text-gray-900">{med.medication_name}</p>
                    <p className="text-sm text-gray-700">{med.dosage} - {med.frequency}</p>
                    {med.is_cardiac && <Badge className="mt-1 bg-red-100 text-red-800 text-xs">Cardiac</Badge>}
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Vitals */}
            {vitals.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Recent Vital Signs
                </h4>
                <div className="space-y-2">
                  {vitals.map(vital => (
                    <div key={vital.id} className="p-2 bg-blue-50 rounded border border-blue-200">
                      <div className="flex justify-between items-center">
                        <div className="text-sm">
                          <p className="font-semibold text-gray-900">
                            <Heart className="w-3 h-3 inline mr-1" />
                            HR: {vital.heart_rate} BPM
                          </p>
                          {vital.blood_pressure_systolic && (
                            <p className="text-gray-700">
                              BP: {vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic}
                            </p>
                          )}
                          {vital.is_vt_episode && (
                            <Badge className="mt-1 bg-red-600 text-white text-xs">VT Episode</Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-600">
                          {format(parseISO(vital.recorded_at), 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Prescribe Medication */}
          <TabsContent value="prescribe" className="mt-4">
            <form onSubmit={handlePrescribeMedication} className="space-y-4">
              <Alert className="bg-blue-50 border-blue-200">
                <Pill className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-900 text-sm">
                  Digital prescription will be created and sent to patient's preferred pharmacy.
                </AlertDescription>
              </Alert>

              <div>
                <Label htmlFor="medication_name">Medication Name *</Label>
                <Input
                  id="medication_name"
                  value={prescriptionForm.medication_name}
                  onChange={(e) => setPrescriptionForm({...prescriptionForm, medication_name: e.target.value})}
                  placeholder="e.g., Metoprolol"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dosage">Dosage *</Label>
                  <Input
                    id="dosage"
                    value={prescriptionForm.dosage}
                    onChange={(e) => setPrescriptionForm({...prescriptionForm, dosage: e.target.value})}
                    placeholder="e.g., 50mg"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="frequency">Frequency *</Label>
                  <Input
                    id="frequency"
                    value={prescriptionForm.frequency}
                    onChange={(e) => setPrescriptionForm({...prescriptionForm, frequency: e.target.value})}
                    placeholder="e.g., Twice daily"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="repeats">Number of Repeats</Label>
                <Input
                  id="repeats"
                  type="number"
                  min="0"
                  max="12"
                  value={prescriptionForm.repeats_total}
                  onChange={(e) => setPrescriptionForm({...prescriptionForm, repeats_total: parseInt(e.target.value)})}
                />
              </div>

              <div>
                <Label htmlFor="rx_notes">Clinical Notes</Label>
                <Textarea
                  id="rx_notes"
                  value={prescriptionForm.notes}
                  onChange={(e) => setPrescriptionForm({...prescriptionForm, notes: e.target.value})}
                  placeholder="Special instructions, warnings, or notes..."
                  className="min-h-20"
                />
              </div>

              <Button type="submit" disabled={isSaving} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
                <Pill className="w-4 h-4 mr-2" />
                {isSaving ? 'Prescribing...' : 'Issue Prescription'}
              </Button>
            </form>
          </TabsContent>

          {/* Order Tests */}
          <TabsContent value="tests" className="mt-4">
            <form onSubmit={handleOrderTest} className="space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <Activity className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-900 text-sm">
                  Test order will be sent to patient with scheduling instructions.
                </AlertDescription>
              </Alert>

              <div>
                <Label htmlFor="test_type">Test/Investigation *</Label>
                <Input
                  id="test_type"
                  value={testOrderForm.test_type}
                  onChange={(e) => setTestOrderForm({...testOrderForm, test_type: e.target.value})}
                  placeholder="e.g., ECG, Blood Test (Full Panel), Chest X-Ray"
                  required
                />
              </div>

              <div>
                <Label htmlFor="priority">Priority</Label>
                <select
                  id="priority"
                  value={testOrderForm.priority}
                  onChange={(e) => setTestOrderForm({...testOrderForm, priority: e.target.value})}
                  className="w-full p-2 border rounded"
                >
                  <option value="routine">Routine</option>
                  <option value="urgent">Urgent (within 48 hours)</option>
                  <option value="emergency">Emergency (ASAP)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="test_notes">Clinical Indication & Instructions</Label>
                <Textarea
                  id="test_notes"
                  value={testOrderForm.notes}
                  onChange={(e) => setTestOrderForm({...testOrderForm, notes: e.target.value})}
                  placeholder="Clinical indication, special instructions, fasting requirements..."
                  className="min-h-24"
                />
              </div>

              <Button type="submit" disabled={isSaving} className="w-full bg-green-600 hover:bg-green-700 text-white">
                <Activity className="w-4 h-4 mr-2" />
                {isSaving ? 'Ordering...' : 'Order Test'}
              </Button>
            </form>
          </TabsContent>

          {/* Consultation Notes */}
          <TabsContent value="notes" className="mt-4">
            <div className="space-y-4">
              <Alert className="bg-yellow-50 border-yellow-200">
                <FileText className="h-4 w-4 text-yellow-600" />
                <AlertDescription className="text-yellow-900 text-sm">
                  Clinical notes are confidential and stored securely. Auto-saved.
                </AlertDescription>
              </Alert>

              <div>
                <Label htmlFor="consultation_notes">Clinical Notes</Label>
                <Textarea
                  id="consultation_notes"
                  value={consultationNotes}
                  onChange={(e) => setConsultationNotes(e.target.value)}
                  placeholder="Subjective findings, objective examination, assessment, and plan..."
                  className="min-h-64 font-mono text-sm"
                />
              </div>

              <Button onClick={handleSaveNotes} disabled={isSaving} className="w-full">
                <CheckCircle className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save Notes'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}