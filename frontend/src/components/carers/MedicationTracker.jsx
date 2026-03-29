
import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Pill, AlertTriangle, Clock, TrendingUp, History } from "lucide-react";
import { format, formatDistanceToNow } from 'date-fns';
import MedicationLogger from "../medications/MedicationLogger";
import MedicationStateReview from './MedicationStateReview';

export default function MedicationTracker({ patientEmail, patientName }) {
  const [medications, setMedications] = useState([]);
  const [recentChanges, setRecentChanges] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadMedicationData();
  }, [patientEmail]);

  const loadMedicationData = async () => {
    setIsLoading(true);
    try {
      const [medsData, changesData] = await Promise.all([
        base44.entities.Medication.filter({ created_by: patientEmail }),
        base44.entities.MedicationChange.filter({ patient_email: patientEmail })
      ]);
      
      setMedications(medsData.sort((a, b) => {
        if (a.is_critical && !b.is_critical) return -1;
        if (!a.is_critical && b.is_critical) return 1;
        return 0;
      }));
      
      setRecentChanges(changesData
        .sort((a, b) => new Date(b.change_date) - new Date(a.change_date))
        .slice(0, 5)
      );
    } catch (error) {
      console.error("Error loading medication data:", error);
    }
    setIsLoading(false);
  };

  const getCriticalCount = () => medications.filter(m => m.is_critical || m.is_cardiac).length;
  const getTodaySchedule = () => {
    return medications.filter(m => {
      const schedule = m.timing_schedule;
      return schedule && (schedule.morning || schedule.lunch || schedule.evening || schedule.night);
    });
  };

  const changeTypeColors = {
    added: "bg-green-100 text-green-800 border-green-300",
    modified: "bg-blue-100 text-blue-800 border-blue-300",
    deleted: "bg-red-100 text-red-800 border-red-300",
    dosage_changed: "bg-orange-100 text-orange-800 border-orange-300"
  };

  if (isLoading) {
    return (
      <Card className="soro-card shadow-lg">
        <CardContent className="p-8 text-center">
          <Pill className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading medication information...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* NEW: Medication State Review - Safety Feature */}
      <MedicationStateReview 
        patientEmail={patientEmail}
        patientName={patientName}
      />

      {/* Medication Overview */}
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="w-5 h-5 text-green-600" />
            {patientName}'s Medications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-4 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{medications.length}</p>
              <p className="text-xs text-gray-600">Total Meds</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-700">{getCriticalCount()}</p>
              <p className="text-xs text-gray-600">Critical</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-700">{getTodaySchedule().length}</p>
              <p className="text-xs text-gray-600">Today</p>
            </div>
          </div>

          {/* All Medications List */}
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900">Complete Medication List</h4>
            {medications.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {medications.map((med) => (
                  <div 
                    key={med.id} 
                    className={`p-4 rounded-lg border ${
                      med.is_critical || med.is_cardiac 
                        ? 'bg-red-50 border-red-200' 
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{med.medication_name}</p>
                        <p className="text-sm text-gray-600">{med.dosage} - {med.frequency}</p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {med.is_critical && (
                          <Badge variant="destructive" className="text-xs">Critical</Badge>
                        )}
                        {med.is_cardiac && (
                          <Badge className="bg-red-600 text-white text-xs">Cardiac</Badge>
                        )}
                      </div>
                    </div>
                    
                    {med.timing_schedule && (
                      <div className="flex items-center gap-2 text-xs text-gray-600 mt-2">
                        <Clock className="w-3 h-3" />
                        {med.timing_schedule.morning && <span>Morning</span>}
                        {med.timing_schedule.lunch && <span>Lunch</span>}
                        {med.timing_schedule.evening && <span>Evening</span>}
                        {med.timing_schedule.night && <span>Night</span>}
                      </div>
                    )}
                    
                    {med.emergency_instructions && (
                      <Alert className="mt-2 py-2 bg-yellow-50 border-yellow-300">
                        <AlertDescription className="text-xs text-yellow-900">
                          <strong>Emergency:</strong> {med.emergency_instructions}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-center py-4">No medications listed</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Changes Alert */}
      {recentChanges.length > 0 && (
        <Card className="soro-card shadow-lg border-orange-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-orange-600" />
              Recent Medication Changes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Alert className="bg-orange-50 border-orange-200 mb-4">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-900">
                <strong>Carer Alert:</strong> {recentChanges.length} medication change(s) in the last 30 days. Review below.
              </AlertDescription>
            </Alert>
            
            <div className="space-y-3">
              {recentChanges.map((change) => (
                <div 
                  key={change.id}
                  className={`p-3 rounded-lg border ${changeTypeColors[change.change_type]}`}
                >
                  <div className="flex items-start justify-between mb-1">
                    <p className="font-semibold capitalize">
                      {change.medication_name}
                    </p>
                    <Badge variant="outline" className="capitalize text-xs">
                      {change.change_type.replace('_', ' ')}
                    </Badge>
                  </div>
                  
                  {change.previous_value && change.change_type !== 'added' && (
                    <p className="text-xs text-gray-600 line-through">
                      Was: {change.previous_value}
                    </p>
                  )}
                  {change.new_value && change.change_type !== 'deleted' && (
                    <p className="text-xs text-gray-900 font-medium">
                      Now: {change.new_value}
                    </p>
                  )}
                  
                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-2">
                    <Clock className="w-3 h-3" />
                    {formatDistanceToNow(new Date(change.change_date), { addSuffix: true })}
                  </div>
                  
                  {change.reason && (
                    <p className="text-xs text-gray-700 mt-1 italic">
                      Reason: {change.reason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Carer-Assisted Medication Logging */}
      <Card className="soro-card shadow-lg border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-purple-600" />
            Help Log Medications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="bg-purple-50 border-purple-200 mb-4">
            <AlertDescription className="text-purple-900 text-sm">
              <strong>Carer Assist:</strong> Help {patientName} log their medications. You'll be recorded as the person who assisted.
            </AlertDescription>
          </Alert>
          <MedicationLogger patientEmail={patientEmail} />
        </CardContent>
      </Card>

      {/* Monitoring Tips */}
      <Alert className="bg-blue-50 border-blue-200">
        <AlertDescription className="text-blue-900 text-sm">
          <strong>Medication Monitoring:</strong> Watch for any changes in medications, dosages, or schedules. If something looks unusual or was changed without your knowledge, follow up with {patientName}.
        </AlertDescription>
      </Alert>
    </div>
  );
}
