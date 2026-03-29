import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle } from "lucide-react";

export default function MedicationSchedule({ medications }) {
  const getTodaysSchedule = () => {
    const schedule = {
      morning: [],
      lunch: [],
      evening: [],
      night: [],
      specific: []
    };

    medications.forEach(med => {
      if (med.timing_schedule) {
        if (med.timing_schedule.morning) schedule.morning.push(med);
        if (med.timing_schedule.lunch) schedule.lunch.push(med);
        if (med.timing_schedule.evening) schedule.evening.push(med);
        if (med.timing_schedule.night) schedule.night.push(med);
        
        if (med.timing_schedule.specific_times && med.timing_schedule.specific_times.length > 0) {
          med.timing_schedule.specific_times.forEach(time => {
            schedule.specific.push({...med, specific_time: time});
          });
        }
      }
    });

    return schedule;
  };

  const schedule = getTodaysSchedule();
  const hasSchedule = Object.values(schedule).some(timeSlot => timeSlot.length > 0);

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-600" />
          Today's Schedule
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!hasSchedule ? (
          <p className="text-white opacity-60 text-center py-4">
            No medications scheduled for specific times
          </p>
        ) : (
          <div className="space-y-4">
            {schedule.morning.length > 0 && (
              <div>
                <h4 className="font-semibold text-white mb-2">Morning</h4>
                <div className="space-y-1">
                  {schedule.morning.map((med) => (
                    <div key={med.id} className="flex items-center justify-between text-sm">
                      <span>{med.medication_name}</span>
                      <Badge variant="outline" className="text-xs">{med.dosage}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {schedule.lunch.length > 0 && (
              <div>
                <h4 className="font-semibold text-white mb-2">Lunch</h4>
                <div className="space-y-1">
                  {schedule.lunch.map((med) => (
                    <div key={med.id} className="flex items-center justify-between text-sm">
                      <span>{med.medication_name}</span>
                      <Badge variant="outline" className="text-xs">{med.dosage}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {schedule.evening.length > 0 && (
              <div>
                <h4 className="font-semibold text-white mb-2">Evening</h4>
                <div className="space-y-1">
                  {schedule.evening.map((med) => (
                    <div key={med.id} className="flex items-center justify-between text-sm">
                      <span>{med.medication_name}</span>
                      <Badge variant="outline" className="text-xs">{med.dosage}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {schedule.night.length > 0 && (
              <div>
                <h4 className="font-semibold text-white mb-2">Night</h4>
                <div className="space-y-1">
                  {schedule.night.map((med) => (
                    <div key={med.id} className="flex items-center justify-between text-sm">
                      <span>{med.medication_name}</span>
                      <Badge variant="outline" className="text-xs">{med.dosage}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {schedule.specific.length > 0 && (
              <div>
                <h4 className="font-semibold text-white mb-2">Specific Times</h4>
                <div className="space-y-1">
                  {schedule.specific.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span>{item.medication_name}</span>
                      <div className="flex gap-2">
                        <Badge variant="outline" className="text-xs">{item.specific_time}</Badge>
                        <Badge variant="outline" className="text-xs">{item.dosage}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}