import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Heart, AlertTriangle, Clock, Pill, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import { format, isValid, parseISO } from "date-fns";
import MedicationSideEffects from "./MedicationSideEffects";
import MedicationInlineSummary from "./MedicationInlineSummary";
import RefillRequest from "./RefillRequest";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

export default function MedicationList({ medications, onEdit, onDelete }) {
  const [expandedMed, setExpandedMed] = useState(null);
  const [refillMed, setRefillMed] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const formatSafeDate = (dateValue, formatString) => {
    if (!dateValue) return 'No expiry date';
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

  const isExpiringSoon = (expiryDate) => {
    if (!expiryDate) return false;
    try {
      const date = typeof expiryDate === 'string' ? parseISO(expiryDate) : new Date(expiryDate);
      if (!isValid(date)) return false;
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      return date < thirtyDaysFromNow;
    } catch (e) {
      return false;
    }
  };

  if (medications.length === 0) {
    return (
      <div className="text-center py-12">
        <Pill className="w-16 h-16 mx-auto mb-4 text-gray-400" />
        <h3 className="text-xl font-semibold text-white mb-2">No medications found</h3>
        <p className="text-white opacity-60">Add your medications to track them and set reminders.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete Medication?"
        description="This will permanently remove this medication and all associated reminders. This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => { onDelete(deletingId); setConfirmOpen(false); }}
      />
      {medications.map((medication) => (
        <Card key={medication.id} className="border-l-4 border-l-blue-500">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-lg font-semibold text-white">
                    {medication.medication_name}
                  </h3>
                  <span className="text-white opacity-50">—</span>
                  <span className="font-medium text-blue-300">{medication.dosage}</span>
                  <MedicationInlineSummary medicationName={medication.medication_name} dosage={medication.dosage} />
                  
                  {medication.is_critical && (
                    <Badge variant="destructive" className="text-xs">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      Critical
                    </Badge>
                  )}
                  
                  {medication.is_cardiac && (
                    <Badge variant="outline" className="text-xs border-red-200 text-red-700">
                      <Heart className="w-3 h-3 mr-1" />
                      Cardiac
                    </Badge>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-4 text-sm text-white opacity-70">
                    {medication.frequency && (
                      <span><strong>Frequency:</strong> {medication.frequency}</span>
                    )}
                    {medication.prescribing_doctor && (
                      <span><strong>Doctor:</strong> {medication.prescribing_doctor}</span>
                    )}
                  </div>

                  {/* Timing Schedule */}
                  {medication.timing_schedule && (
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-gray-500" />
                      <span className="text-white opacity-70">Schedule:</span>
                      <div className="flex gap-1">
                        {medication.timing_schedule.morning && (
                          <Badge variant="outline" className="text-xs">Morning</Badge>
                        )}
                        {medication.timing_schedule.lunch && (
                          <Badge variant="outline" className="text-xs">Lunch</Badge>
                        )}
                        {medication.timing_schedule.evening && (
                          <Badge variant="outline" className="text-xs">Evening</Badge>
                        )}
                        {medication.timing_schedule.night && (
                          <Badge variant="outline" className="text-xs">Night</Badge>
                        )}
                        {medication.timing_schedule.specific_times?.map((time, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{time}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Remaining Supply */}
                  {(medication.remaining_doses !== undefined || medication.days_supply_remaining !== undefined) && (
                   <div className="flex items-center gap-2 text-sm">
                     <Clock className="w-4 h-4 text-gray-500" />
                     <span className="text-white opacity-70">Supply:</span>
                     <Badge 
                       variant="outline" 
                       className={`text-xs ${
                         medication.days_supply_remaining <= 3 
                           ? 'bg-red-50 text-red-700 border-red-300'
                           : medication.days_supply_remaining <= 7
                           ? 'bg-orange-50 text-orange-700 border-orange-300'
                           : 'bg-green-50 text-green-700 border-green-300'
                       }`}
                     >
                       {medication.remaining_doses} doses ({medication.days_supply_remaining} days)
                     </Badge>
                     {medication.days_supply_remaining <= 7 && (
                       <Button
                         size="sm"
                         variant="outline"
                         onClick={() => setRefillMed(medication)}
                         className="text-orange-600 hover:text-orange-700 text-xs h-7"
                       >
                         <RefreshCw className="w-3 h-3 mr-1" />
                         Request Refill
                       </Button>
                     )}
                   </div>
                  )}

                  {/* Expiration Warning */}
                  {medication.expiration_date && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-white opacity-70">Expires:</span>
                    <span className={`font-medium ${
                      isExpiringSoon(medication.expiration_date)
                        ? 'text-orange-400' 
                        : 'text-white opacity-80'
                    }`}>
                      {formatSafeDate(medication.expiration_date, 'MMM d, yyyy')}
                    </span>
                     {medication.refills_remaining > 0 && (
                       <Badge variant="outline" className="text-xs">
                         {medication.refills_remaining} refills left
                       </Badge>
                     )}
                   </div>
                  )}

                  {/* Emergency Instructions */}
                  {medication.emergency_instructions && (
                    <div className="mt-3 p-3 rounded-lg" style={{background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)'}}>
                      <p className="text-sm text-red-300">
                        <strong>Emergency:</strong> {medication.emergency_instructions}
                      </p>
                    </div>
                  )}

                  {/* Warnings */}
                  {(medication.side_effects_warnings || medication.interaction_warnings) && (
                    <div className="mt-3 p-3 rounded-lg" style={{background:'rgba(234,179,8,0.1)', border:'1px solid rgba(234,179,8,0.3)'}}>
                      {medication.side_effects_warnings && (
                        <p className="text-sm text-yellow-300 mb-1">
                          <strong>Side Effects:</strong> {medication.side_effects_warnings}
                        </p>
                      )}
                      {medication.interaction_warnings && (
                        <p className="text-sm text-yellow-300">
                          <strong>Interactions:</strong> {medication.interaction_warnings}
                        </p>
                      )}
                    </div>
                  )}

                  {medication.notes && (
                     <p className="text-sm text-white opacity-70 mt-2">
                       <strong>Notes:</strong> {medication.notes}
                     </p>
                   )}
                </div>
              </div>

              <div className="flex gap-2 ml-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onEdit(medication)}
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => { setDeletingId(medication.id); setConfirmOpen(true); }}
                  className="text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setExpandedMed(expandedMed === medication.id ? null : medication.id)}
                  className="text-blue-600 hover:bg-blue-50"
                >
                  {expandedMed === medication.id ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Side Effects - Always show when expanded */}
            {expandedMed === medication.id && (
              <div className="mt-4 pt-4 border-t">
                <MedicationSideEffects medication={medication} />
              </div>
            )}

            {/* Refill Request Form */}
            {refillMed?.id === medication.id && (
              <div className="mt-4 pt-4 border-t">
                <RefillRequest 
                  medication={medication} 
                  onClose={() => setRefillMed(null)} 
                />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}