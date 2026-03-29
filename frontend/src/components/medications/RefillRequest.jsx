import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Send, CheckCircle } from "lucide-react";

export default function RefillRequest({ medication, onClose }) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [notes, setNotes] = useState('');

  const handleSendRefillRequest = async () => {
    setSending(true);

    try {
      const pharmacies = await base44.entities.Pharmacy.filter({ is_preferred: true });
      const pharmacy = pharmacies[0];

      const emailBody = `MEDICATION REFILL REQUEST

Patient Information:
- Name: ${medication.created_by}
- Date: ${new Date().toLocaleDateString()}

Medication Details:
- Medication: ${medication.medication_name}
- Dosage: ${medication.dosage}
- Quantity: ${medication.refills_remaining || 'Same as last prescription'}
- Frequency: ${medication.frequency}
- Prescribing Doctor: ${medication.prescribing_doctor}
- Original Prescription Date: ${medication.prescription_date || 'N/A'}

Current Status:
- Remaining Doses: ${medication.remaining_doses || 'Unknown'}
- Days Supply Remaining: ${medication.days_supply_remaining || 'Unknown'}

${notes ? `Additional Notes:\n${notes}` : ''}

Please process this refill at your earliest convenience.

Thank you,
${medication.created_by}`;

      // Send to pharmacy
      if (pharmacy) {
        await base44.integrations.Core.SendEmail({
          to: pharmacy.email,
          subject: `Refill Request - ${medication.medication_name} - ${medication.created_by}`,
          body: emailBody
        });
      }

      // Send copy to prescribing doctor if available
      if (medication.prescribing_doctor) {
        const doctors = await base44.entities.DoctorSpecialist.filter({ 
          doctor_name: medication.prescribing_doctor 
        });
        
        if (doctors.length > 0 && doctors[0].email) {
          await base44.integrations.Core.SendEmail({
            to: doctors[0].email,
            subject: `Refill Request - ${medication.medication_name}`,
            body: emailBody
          });
        }
      }

      // Log event
      await base44.entities.SOROEvent.create({
        event_id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        timestamp: new Date().toISOString(),
        epoch_ms: Date.now(),
        timezone: 'Australia/Sydney',
        source: {
          system: 'refill_request',
          user_initiated: true
        },
        event_type: 'refill_request_sent',
        category: 'medical',
        severity: 4,
        priority: 'medium',
        data: {
          medication_name: medication.medication_name,
          pharmacy: pharmacy?.pharmacy_name,
          remaining_doses: medication.remaining_doses
        },
        user_email: medication.created_by
      });

      setSent(true);
      setTimeout(() => {
        onClose();
      }, 2000);

    } catch (error) {
      console.error('Error sending refill request:', error);
      alert('Failed to send refill request. Please try again.');
    }

    setSending(false);
  };

  if (sent) {
    return (
      <Card className="border-green-300 bg-green-50">
        <CardContent className="p-6 text-center">
          <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-600" />
          <h3 className="text-xl font-bold text-green-900 mb-2">Refill Request Sent!</h3>
          <p className="text-green-800">Your pharmacy will process this shortly.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-orange-300">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-orange-600" />
          Request Refill
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
          <h4 className="font-semibold mb-2">Medication Details</h4>
          <div className="space-y-1 text-sm">
            <p><strong>Name:</strong> {medication.medication_name}</p>
            <p><strong>Dosage:</strong> {medication.dosage}</p>
            <p><strong>Frequency:</strong> {medication.frequency}</p>
            <p><strong>Doctor:</strong> {medication.prescribing_doctor}</p>
            {medication.remaining_doses !== undefined && (
              <div className="mt-2 pt-2 border-t border-orange-300">
                <Badge variant="outline" className="bg-white">
                  {medication.remaining_doses} doses remaining ({medication.days_supply_remaining} days)
                </Badge>
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Additional Notes (Optional)</label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any special instructions for the pharmacy..."
            rows={3}
          />
        </div>

        <div className="flex gap-2">
          <Button
            onClick={handleSendRefillRequest}
            disabled={sending}
            className="flex-1 bg-orange-600 hover:bg-orange-700"
          >
            {sending ? (
              'Sending...'
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send Refill Request
              </>
            )}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>

        <p className="text-xs text-gray-600">
          This will be sent to your preferred pharmacy{medication.prescribing_doctor && ' and prescribing doctor'}.
        </p>
      </CardContent>
    </Card>
  );
}