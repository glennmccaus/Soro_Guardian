import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, FileText, Star } from "lucide-react";
import { format, parseISO } from 'date-fns';

export default function ConsultationHistory({ consultations }) {
  if (consultations.length === 0) {
    return (
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            Consultation History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-2 text-gray-400" />
            <p>No past consultations yet</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          Recent Consultation History
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {consultations.map(consultation => (
            <div 
              key={consultation.id}
              className="p-4 rounded-lg border bg-gray-50"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-gray-900">
                      {consultation.provider_name}
                    </h4>
                    <Badge variant="outline" className="text-xs capitalize">
                      {consultation.provider_type}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{consultation.reason}</p>
                </div>
                {consultation.patient_satisfaction && (
                  <div className="flex items-center gap-1 text-yellow-500">
                    {Array.from({ length: consultation.patient_satisfaction }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {format(parseISO(consultation.scheduled_time || consultation.created_date), 'MMM d, yyyy')}
                </div>
                {consultation.duration_minutes && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {consultation.duration_minutes} minutes
                  </div>
                )}
              </div>

              {consultation.notes && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs font-semibold text-gray-700 mb-1">Provider Notes:</p>
                  <p className="text-sm text-gray-600">{consultation.notes}</p>
                </div>
              )}

              {consultation.follow_up_required && (
                <div className="mt-3 flex items-center gap-2 text-sm text-orange-700">
                  <Clock className="w-4 h-4" />
                  <span>Follow-up recommended</span>
                  {consultation.follow_up_date && (
                    <span>by {format(parseISO(consultation.follow_up_date), 'MMM d')}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}