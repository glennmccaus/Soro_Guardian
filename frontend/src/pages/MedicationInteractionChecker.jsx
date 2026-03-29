import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  AlertTriangle, 
  CheckCircle, 
  Pill,
  XCircle,
  Loader2,
  Shield
} from "lucide-react";

export default function MedicationInteractionChecker() {
  const [medications, setMedications] = useState([]);
  const [selectedMeds, setSelectedMeds] = useState([]);
  const [isChecking, setIsChecking] = useState(false);
  const [interactions, setInteractions] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadMedications();
  }, []);

  const loadMedications = async () => {
    try {
      const meds = await base44.entities.Medication.list('-created_date');
      setMedications(meds);
      // Auto-select all by default
      setSelectedMeds(meds.map(m => m.id));
    } catch (error) {
      console.error("Error loading medications:", error);
    }
    setIsLoading(false);
  };

  const toggleMedication = (medId) => {
    setSelectedMeds(prev => 
      prev.includes(medId) 
        ? prev.filter(id => id !== medId)
        : [...prev, medId]
    );
  };

  const checkInteractions = async () => {
    if (selectedMeds.length < 2) {
      alert('Please select at least 2 medications to check for interactions');
      return;
    }

    setIsChecking(true);
    setInteractions(null);

    try {
      const selectedMedications = medications.filter(m => selectedMeds.includes(m.id));
      const medList = selectedMedications.map(m => `${m.medication_name} (${m.dosage})`).join(', ');

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a pharmaceutical safety expert. Analyze these medications for potential drug interactions:

${medList}

For each potential interaction, provide:
1. Which medications interact
2. Severity level (Critical/High/Moderate/Low)
3. What the interaction does (e.g., increases bleeding risk, reduces effectiveness)
4. Symptoms to watch for
5. Recommended action (e.g., consult doctor, monitor closely, avoid combination)

Be thorough and err on the side of caution. If there are no significant interactions, clearly state that.

IMPORTANT: This is for educational purposes only - always consult a healthcare professional.`,
        response_json_schema: {
          type: "object",
          properties: {
            has_interactions: {
              type: "boolean",
              description: "Are there any interactions found"
            },
            interaction_count: {
              type: "number",
              description: "Number of interactions found"
            },
            overall_risk: {
              type: "string",
              enum: ["safe", "low", "moderate", "high", "critical"],
              description: "Overall interaction risk level"
            },
            interactions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  medications: {
                    type: "array",
                    items: { type: "string" },
                    description: "Which medications interact"
                  },
                  severity: {
                    type: "string",
                    enum: ["critical", "high", "moderate", "low"],
                    description: "Severity of interaction"
                  },
                  description: {
                    type: "string",
                    description: "What the interaction does"
                  },
                  symptoms: {
                    type: "array",
                    items: { type: "string" },
                    description: "Symptoms to watch for"
                  },
                  action: {
                    type: "string",
                    description: "Recommended action"
                  }
                }
              }
            },
            summary: {
              type: "string",
              description: "Overall summary and recommendation"
            },
            disclaimer: {
              type: "string",
              description: "Medical disclaimer"
            }
          }
        }
      });

      setInteractions(result);

    } catch (error) {
      console.error("Error checking interactions:", error);
      alert('Error checking interactions. Please try again.');
    }

    setIsChecking(false);
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'bg-red-100 border-red-500 text-red-900',
      high: 'bg-orange-100 border-orange-500 text-orange-900',
      moderate: 'bg-yellow-100 border-yellow-500 text-yellow-900',
      low: 'bg-blue-100 border-blue-500 text-blue-900',
      safe: 'bg-green-100 border-green-500 text-green-900'
    };
    return colors[severity] || colors.moderate;
  };

  const getSeverityIcon = (severity) => {
    if (severity === 'critical' || severity === 'high') return <AlertTriangle className="w-5 h-5" />;
    if (severity === 'safe') return <CheckCircle className="w-5 h-5" />;
    return <Shield className="w-5 h-5" />;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <Pill className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading medications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            ⚠️ Medication Interaction Checker
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            AI-powered analysis of potential drug interactions
          </p>
        </div>

        {medications.length === 0 && (
          <Card className="soro-card shadow-lg">
            <CardContent className="text-center py-12">
              <Pill className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold text-white mb-2">No Medications Found</h3>
              <p className="text-gray-400 mb-6">
                Add your medications first to check for interactions
              </p>
              <Button
                onClick={() => window.location.href = '/Medications'}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Add Medications
              </Button>
            </CardContent>
          </Card>
        )}

        {medications.length > 0 && (
          <>
            {/* Medication Selection */}
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Pill className="w-5 h-5 text-blue-600" />
                  Select Medications to Check ({selectedMeds.length}/{medications.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {medications.map(med => (
                  <div
                    key={med.id}
                    className="flex items-center gap-3 p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-blue-300 cursor-pointer"
                    onClick={() => toggleMedication(med.id)}
                  >
                    <Checkbox
                      checked={selectedMeds.includes(med.id)}
                      onCheckedChange={() => toggleMedication(med.id)}
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{med.medication_name}</p>
                      <p className="text-sm text-gray-600">{med.dosage} - {med.frequency}</p>
                    </div>
                    {(med.is_critical || med.is_cardiac) && (
                      <Badge variant="destructive" className="text-xs">
                        {med.is_cardiac ? 'Cardiac' : 'Critical'}
                      </Badge>
                    )}
                  </div>
                ))}

                <Button
                  onClick={checkInteractions}
                  disabled={selectedMeds.length < 2 || isChecking}
                  className="w-full h-16 text-xl bg-blue-600 hover:bg-blue-700 text-white mt-6"
                >
                  {isChecking ? (
                    <>
                      <Loader2 className="w-6 h-6 mr-3 animate-spin" />
                      AI is Analyzing Interactions...
                    </>
                  ) : (
                    <>
                      <Shield className="w-6 h-6 mr-3" />
                      Check for Interactions
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Results */}
            {interactions && (
              <>
                {/* Overall Risk */}
                <Card className={`soro-card shadow-lg border-4 ${getSeverityColor(interactions.overall_risk)}`}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {getSeverityIcon(interactions.overall_risk)}
                      Overall Risk: {interactions.overall_risk.toUpperCase()}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-lg">
                      {interactions.has_interactions ? (
                        <p><strong>{interactions.interaction_count}</strong> potential interaction{interactions.interaction_count > 1 ? 's' : ''} found</p>
                      ) : (
                        <p className="text-green-900">✓ No significant interactions detected</p>
                      )}
                    </div>
                    <p className="text-gray-900">{interactions.summary}</p>
                  </CardContent>
                </Card>

                {/* Individual Interactions */}
                {interactions.interactions && interactions.interactions.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-2xl font-bold soro-gold-text">Detected Interactions</h2>
                    {interactions.interactions.map((interaction, index) => (
                      <Card key={index} className={`soro-card shadow-lg border-2 ${getSeverityColor(interaction.severity)}`}>
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-lg flex items-center gap-2">
                                {getSeverityIcon(interaction.severity)}
                                {interaction.medications.join(' + ')}
                              </CardTitle>
                              <Badge className={`mt-2 ${getSeverityColor(interaction.severity)}`}>
                                {interaction.severity.toUpperCase()} Risk
                              </Badge>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <h4 className="font-bold text-gray-900 mb-2">⚠️ What Happens:</h4>
                            <p className="text-gray-800">{interaction.description}</p>
                          </div>

                          {interaction.symptoms && interaction.symptoms.length > 0 && (
                            <div>
                              <h4 className="font-bold text-gray-900 mb-2">🔍 Symptoms to Watch For:</h4>
                              <ul className="list-disc ml-5 space-y-1 text-gray-800">
                                {interaction.symptoms.map((symptom, i) => (
                                  <li key={i}>{symptom}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          <div className="bg-white p-4 rounded-lg border-2 border-gray-300">
                            <h4 className="font-bold text-gray-900 mb-2">💡 Recommended Action:</h4>
                            <p className="text-gray-900">{interaction.action}</p>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Disclaimer */}
                <Alert className="border-gray-500 bg-gray-50">
                  <AlertTriangle className="w-5 h-5 text-gray-600" />
                  <AlertDescription className="text-gray-900">
                    <strong>Medical Disclaimer:</strong> {interactions.disclaimer || 
                      'This tool uses AI for educational purposes only. Always consult your doctor or pharmacist before making any changes to your medications. Do not stop or start medications without professional medical advice.'}
                  </AlertDescription>
                </Alert>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}