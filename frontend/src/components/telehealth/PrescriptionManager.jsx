import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Pill, FileText, Download, AlertTriangle, CheckCircle, Clock, Plus } from "lucide-react";
import { format, isAfter, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function PrescriptionManager({ consultationId, currentUser }) {
  const [prescriptions, setPrescriptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadPrescriptions();
  }, [consultationId]);

  const loadPrescriptions = async () => {
    setIsLoading(true);
    try {
      // Get consultation to see if any prescriptions were provided
      const consultation = await base44.entities.TelehealthConsultation.filter({ 
        id: consultationId 
      });

      // Get all user's prescriptions
      const allPrescriptions = await base44.entities.Prescription.list();
      
      // Filter prescriptions related to this consultation
      const consultPrescriptions = allPrescriptions.filter(p => 
        p.consultation_id === consultationId ||
        (consultation[0]?.prescription_provided && 
         isAfter(parseISO(p.issue_date), parseISO(consultation[0].scheduled_time)))
      );

      setPrescriptions(consultPrescriptions);
    } catch (error) {
      console.error("Error loading prescriptions:", error);
    }
    setIsLoading(false);
  };

  const downloadPrescription = async (prescription) => {
    if (prescription.digital_copy_url) {
      window.open(prescription.digital_copy_url, '_blank');
    } else {
      alert('Digital copy not available. Please contact your pharmacy.');
    }
  };

  const getStatusColor = (prescription) => {
    if (!prescription.is_active) return 'bg-gray-100 text-gray-800';
    if (prescription.repeats_remaining === 0) return 'bg-red-100 text-red-800';
    if (prescription.repeats_remaining <= 2) return 'bg-yellow-100 text-yellow-800';
    return 'bg-green-100 text-green-800';
  };

  const getStatusText = (prescription) => {
    if (!prescription.is_active) return 'Expired';
    if (prescription.repeats_remaining === 0) return 'No Repeats';
    if (prescription.repeats_remaining <= 2) return 'Low Repeats';
    return 'Active';
  };

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pill className="w-5 h-5 text-purple-600" />
            Prescriptions
          </div>
          <Link to={createPageUrl('Medications')}>
            <Button variant="outline" size="sm">
              <Plus className="w-4 h-4 mr-1" />
              View All Medications
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8 text-gray-500">
            <Clock className="w-8 h-8 mx-auto mb-2 animate-spin text-blue-600" />
            <p>Loading prescriptions...</p>
          </div>
        ) : prescriptions.length > 0 ? (
          <>
            <Alert className="bg-blue-50 border-blue-200">
              <CheckCircle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900">
                Prescriptions from this consultation. Digital copies have been sent to your pharmacy.
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              {prescriptions.map((prescription) => (
                <div
                  key={prescription.id}
                  className="p-4 rounded-lg border-2 border-purple-200 bg-purple-50 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-bold text-gray-900">{prescription.medication_name}</h4>
                        <Badge className={getStatusColor(prescription)}>
                          {getStatusText(prescription)}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 text-sm text-gray-700">
                        <div>
                          <p className="font-semibold">Prescriber:</p>
                          <p>{prescription.doctor_name}</p>
                        </div>
                        <div>
                          <p className="font-semibold">Pharmacy:</p>
                          <p>{prescription.pharmacy_name || 'Not specified'}</p>
                        </div>
                        <div>
                          <p className="font-semibold">Issue Date:</p>
                          <p>{format(parseISO(prescription.issue_date), 'MMM d, yyyy')}</p>
                        </div>
                        <div>
                          <p className="font-semibold">Repeats:</p>
                          <p>{prescription.repeats_remaining} of {prescription.repeats_total} left</p>
                        </div>
                      </div>

                      {prescription.script_number && (
                        <div className="mt-2">
                          <Badge variant="outline" className="text-xs font-mono">
                            Script: {prescription.script_number}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-purple-200">
                    {prescription.digital_copy_url && (
                      <Button
                        onClick={() => downloadPrescription(prescription)}
                        size="sm"
                        variant="outline"
                        className="flex-1"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Download Copy
                      </Button>
                    )}
                    <Link to={createPageUrl('Medications')} className="flex-1">
                      <Button size="sm" variant="outline" className="w-full">
                        <FileText className="w-4 h-4 mr-1" />
                        View Details
                      </Button>
                    </Link>
                  </div>

                  {prescription.repeats_remaining <= 2 && prescription.is_active && (
                    <Alert className="bg-yellow-50 border-yellow-300 mt-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-600" />
                      <AlertDescription className="text-yellow-900 text-sm">
                        <strong>Low on repeats!</strong> Contact your doctor soon for renewal.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Pill className="w-12 h-12 mx-auto mb-2 text-gray-400" />
            <p>No prescriptions from this consultation yet</p>
            <p className="text-sm mt-1">Prescriptions will appear here when provided</p>
          </div>
        )}

        <div className="pt-4 border-t">
          <Link to={createPageUrl('Medications')}>
            <Button variant="outline" className="w-full">
              <Pill className="w-4 h-4 mr-2" />
              Manage All Medications
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}