import React from 'react';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Clock, Heart } from "lucide-react";
import { format } from "date-fns";

export default function MedicationAlerts({ expiringMeds, criticalMeds }) {
  if (expiringMeds.length === 0 && criticalMeds.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* Expiring Medications Alert */}
      {expiringMeds.length > 0 && (
        <Alert className="border-orange-500/40" style={{background:'rgba(251,146,60,0.12)'}}>
          <Clock className="h-4 w-4 text-orange-400" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div>
                <strong className="text-white">Medications Expiring Soon:</strong>
                <div className="mt-1 space-x-2">
                  {expiringMeds.slice(0, 3).map((med) => (
                    <Badge key={med.id} variant="outline" className="border-orange-400 text-orange-300">
                      {med.medication_name} - Expires {format(new Date(med.expiration_date), 'MMM d')}
                    </Badge>
                  ))}
                  {expiringMeds.length > 3 && (
                    <span className="text-sm text-white">+{expiringMeds.length - 3} more</span>
                  )}
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Critical Medications Info */}
      {criticalMeds.length > 0 && (
        <Alert className="border-red-500/40" style={{background:'rgba(220,38,38,0.1)'}}>
          <Heart className="h-4 w-4 text-red-400" />
          <AlertDescription>
            <div>
              <strong className="text-white">You have {criticalMeds.length} critical medications</strong>
              <span className="text-white"> - these are included in your emergency QR code and alerts.</span>
              <div className="mt-1 space-x-2">
                {criticalMeds.slice(0, 4).map((med) => (
                  <Badge key={med.id} variant="destructive" className="text-xs">
                    {med.medication_name}
                  </Badge>
                ))}
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}