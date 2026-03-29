import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Info, ChevronDown, ChevronUp } from "lucide-react";

export default function MedicationSideEffects({ medication }) {
  const [sideEffects, setSideEffects] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    loadSideEffects();
  }, [medication.medication_name]);

  const loadSideEffects = async () => {
    setLoading(true);
    try {
      const { data } = await base44.functions.invoke('getMedicationSideEffects', {
        medication_name: medication.medication_name,
        dosage: medication.dosage
      });
      setSideEffects(data);
    } catch (error) {
      console.error('Error loading side effects:', error);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-sm text-blue-800">Loading side effects...</p>
      </div>
    );
  }

  if (!sideEffects) {
    return null;
  }

  const commonCount = sideEffects.common_side_effects?.length || 0;
  const seriousCount = sideEffects.serious_side_effects?.length || 0;

  return (
    <div className="space-y-3">
      {/* Quick Summary - Always Visible */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">
              {sideEffects.drug_class} for {sideEffects.what_it_treats}
            </p>
            <div className="flex gap-3 text-sm">
              {commonCount > 0 && (
                <span className="flex items-center gap-1 text-yellow-700">
                  <Info className="w-4 h-4" />
                  {commonCount} common side effects
                </span>
              )}
              {seriousCount > 0 && (
                <span className="flex items-center gap-1 text-red-700">
                  <AlertTriangle className="w-4 h-4" />
                  {seriousCount} serious side effects
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            {showDetails ? (
              <>
                <ChevronUp className="w-4 h-4" />
                Hide Details
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                View Details
              </>
            )}
          </button>
        </div>
      </div>

      {/* Detailed Side Effects - Expandable */}
      {showDetails && (
        <div className="space-y-4">
          {/* Common Side Effects */}
          {sideEffects.common_side_effects?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Info className="w-5 h-5 text-yellow-600" />
                  Common Side Effects
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {sideEffects.common_side_effects.map((effect, idx) => (
                  <div key={idx} className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div className="flex items-start justify-between mb-1">
                      <span className="font-semibold text-gray-900">{effect.effect}</span>
                      <div className="flex gap-2">
                        <Badge variant="outline">{effect.frequency}</Badge>
                        <Badge 
                          className={
                            effect.severity === 'severe' ? 'bg-red-100 text-red-800' :
                            effect.severity === 'moderate' ? 'bg-orange-100 text-orange-800' :
                            'bg-yellow-100 text-yellow-800'
                          }
                        >
                          {effect.severity}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700">{effect.description}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Serious Side Effects */}
          {sideEffects.serious_side_effects?.length > 0 && (
            <Card className="border-red-300 bg-red-50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-red-900">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                  Serious Side Effects - Seek Help If You Experience:
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {sideEffects.serious_side_effects.map((effect, idx) => (
                  <Alert key={idx} variant="destructive">
                    <AlertDescription>
                      <p className="font-bold text-lg mb-2">{effect.effect}</p>
                      <p className="mb-1"><strong>Symptoms:</strong> {effect.symptoms}</p>
                      <p className="text-red-900 font-semibold">
                        <strong>Action:</strong> {effect.action}
                      </p>
                    </AlertDescription>
                  </Alert>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Warnings */}
          {sideEffects.warnings?.length > 0 && (
            <Card className="border-orange-300">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  ⚠️ Warnings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {sideEffects.warnings.map((warning, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-gray-700">
                      <span className="text-orange-500 font-bold">•</span>
                      {warning}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Food Interactions */}
          {sideEffects.food_interactions?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">🍽️ Food Interactions</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1">
                  {sideEffects.food_interactions.map((interaction, idx) => (
                    <li key={idx} className="text-gray-700">{interaction}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* When to Seek Help */}
          {sideEffects.when_to_seek_help?.length > 0 && (
            <Alert className="bg-red-100 border-red-300">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <AlertDescription>
                <p className="font-bold text-red-900 mb-2">🆘 Seek Immediate Help If:</p>
                <ul className="space-y-1">
                  {sideEffects.when_to_seek_help.map((symptom, idx) => (
                    <li key={idx} className="text-red-900">{symptom}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Additional Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">ℹ️ Additional Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-gray-700">
              <p><strong>Storage:</strong> {sideEffects.storage}</p>
              <p><strong>Missed Dose:</strong> {sideEffects.missed_dose}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}