import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Pill, Calendar, AlertTriangle } from "lucide-react";
import { format } from 'date-fns';

export default function PatientSummary({ profile, medications, appointments, canViewMedications, canViewAppointments }) {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      {/* Critical Medical Info */}
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-600" />
            Critical Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-sm text-gray-600">Blood Type</p>
            <p className="text-lg font-semibold text-red-700">{profile.blood_type || 'Unknown'}</p>
          </div>
          
          {profile.allergies && profile.allergies.length > 0 && (
            <div>
              <p className="text-sm text-gray-600 mb-2">Allergies</p>
              <div className="flex flex-wrap gap-1">
                {profile.allergies.map((allergy, i) => (
                  <Badge key={i} variant="destructive" className="text-xs">
                    {allergy}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {profile.medical_conditions && profile.medical_conditions.length > 0 && (
            <div>
              <p className="text-sm text-gray-600 mb-2">Medical Conditions</p>
              <ul className="text-sm space-y-1">
                {profile.medical_conditions.slice(0, 3).map((condition, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-3 h-3 text-orange-500 mt-0.5" />
                    {condition}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {profile.cardiac_history?.pacemaker_defib?.has_device && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="font-semibold text-blue-900 text-sm mb-1">
                Cardiac Device: {profile.cardiac_history.pacemaker_defib.device_type}
              </p>
              <p className="text-xs text-blue-700">
                {profile.cardiac_history.pacemaker_defib.manufacturer} {profile.cardiac_history.pacemaker_defib.model}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Medications */}
      {canViewMedications && (
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-green-600" />
              Critical Medications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {medications.length > 0 ? (
              <ul className="space-y-3">
                {medications.map((med) => (
                  <li key={med.id} className="pb-3 border-b last:border-0">
                    <p className="font-semibold text-gray-900">{med.medication_name}</p>
                    <p className="text-sm text-gray-600">{med.dosage} - {med.frequency}</p>
                    {med.emergency_instructions && (
                      <p className="text-xs text-red-600 mt-1 font-medium">
                        ⚠️ {med.emergency_instructions}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-600 text-sm">No critical medications listed</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Upcoming Appointments */}
      {canViewAppointments && appointments.length > 0 && (
        <Card className="soro-card shadow-lg md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Upcoming Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {appointments.map((apt) => (
                <div key={apt.id} className="flex items-start justify-between p-3 bg-blue-50 rounded-lg">
                  <div>
                    <p className="font-semibold text-gray-900">{apt.title}</p>
                    <p className="text-sm text-gray-600">{apt.doctor_name}</p>
                    <p className="text-xs text-gray-500 mt-1">{apt.location}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-blue-700">
                      {format(new Date(apt.appointment_date), 'MMM d')}
                    </p>
                    <p className="text-xs text-gray-600">
                      {format(new Date(apt.appointment_date), 'h:mm a')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}