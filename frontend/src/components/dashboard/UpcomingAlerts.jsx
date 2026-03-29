import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Pill, Calendar, Clock } from "lucide-react";
import { format, isValid, parseISO } from "date-fns";

export default function UpcomingAlerts({ expiringMeds, upcomingAppointments }) {
  const formatSafeDate = (dateValue, formatString) => {
    if (!dateValue) return 'No date';
    try {
      const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
      if (isValid(date)) {
        return format(date, formatString);
      }
      return 'Invalid date';
    } catch (e) {
      return 'Invalid date';
    }
  };

  if (expiringMeds.length === 0 && upcomingAppointments.length === 0) {
    return (
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-green-600" />
            All Clear
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-white p-4 rounded-lg">
            <p className="text-gray-900">No upcoming medication expirations or appointments.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-orange-600" />
          Upcoming Alerts
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Expiring Medications */}
        {expiringMeds.length > 0 && (
          <div>
            <h4 className="font-semibold text-[rgb(212,175,55)] mb-2 flex items-center gap-2">
              <Pill className="w-4 h-4" />
              Expiring Medications ({expiringMeds.length})
            </h4>
            <div className="space-y-2">
              {expiringMeds.slice(0, 3).map((med) => (
                <div key={med.id} className="flex items-center justify-between p-3 bg-white rounded-lg border-2 border-red-200">
                  <div>
                    <p className="font-medium text-gray-900">{med.medication_name}</p>
                    <p className="text-sm text-gray-700">{med.dosage}</p>
                  </div>
                  <Badge variant="destructive" className="text-xs">
                    Expires {formatSafeDate(med.expiration_date, 'MMM d')}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upcoming Appointments */}
        {upcomingAppointments.length > 0 && (
          <div>
            <h4 className="font-semibold text-[rgb(212,175,55)] mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Upcoming Appointments ({upcomingAppointments.length})
            </h4>
            <div className="space-y-2">
              {upcomingAppointments.map((apt) => (
                <div key={apt.id} className="flex items-center justify-between p-3 bg-white rounded-lg border-2 border-blue-200">
                  <div>
                    <p className="font-medium text-gray-900">{apt.title}</p>
                    <p className="text-sm text-gray-700">{apt.doctor_name}</p>
                  </div>
                  <Badge variant="outline" className="text-xs border-blue-300 text-blue-800 bg-blue-50">
                    {formatSafeDate(apt.appointment_date, 'MMM d, h:mm a')}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}