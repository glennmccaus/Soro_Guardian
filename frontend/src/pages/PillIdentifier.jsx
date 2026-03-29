import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Camera, 
  Upload, 
  Pill, 
  AlertTriangle, 
  CheckCircle,
  Loader2,
  X,
  Info
} from "lucide-react";

export default function PillIdentifier() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setError(null);
      setResult(null);
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzePill = async () => {
    if (!selectedImage) return;

    setIsAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      // First upload the image
      const blob = await fetch(selectedImage).then(r => r.blob());
      const file = new File([blob], 'pill.jpg', { type: 'image/jpeg' });
      
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // Analyze with AI
      const analysisResult = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a pharmaceutical expert. Analyze this pill/medication image and identify it.

Look at:
- Shape (round, oval, capsule, etc.)
- Color
- Imprint/markings (numbers, letters)
- Size estimate
- Any distinctive features

Then identify:
1. Likely medication name(s)
2. Common dosages for that appearance
3. What it's used for
4. Common side effects
5. Important warnings
6. Whether it's a prescription or over-the-counter medication

If you cannot confidently identify the pill, say so and explain what information would help (e.g., "I can see it's a white round pill with '20' imprinted, but this is common for many medications. Knowing more context would help.")

Be clear if identification is uncertain. Patient safety is paramount.`,
        file_urls: file_url,
        response_json_schema: {
          type: "object",
          properties: {
            confidence: {
              type: "string",
              enum: ["high", "medium", "low", "cannot_identify"],
              description: "Confidence level in identification"
            },
            medication_name: {
              type: "string",
              description: "Name of identified medication"
            },
            dosage: {
              type: "string",
              description: "Likely dosage based on appearance"
            },
            description: {
              type: "string",
              description: "Physical description of the pill"
            },
            uses: {
              type: "string",
              description: "What this medication is used for"
            },
            side_effects: {
              type: "array",
              items: { type: "string" },
              description: "Common side effects"
            },
            warnings: {
              type: "array",
              items: { type: "string" },
              description: "Important warnings"
            },
            prescription_required: {
              type: "boolean",
              description: "Is prescription required"
            },
            alternative_possibilities: {
              type: "array",
              items: { type: "string" },
              description: "Other possible medications if uncertain"
            },
            recommendation: {
              type: "string",
              description: "Recommendation for user"
            }
          }
        }
      });

      setResult(analysisResult);

    } catch (err) {
      console.error("Error analyzing pill:", err);
      setError("Failed to analyze the image. Please try again or consult a pharmacist.");
    }

    setIsAnalyzing(false);
  };

  const clearImage = () => {
    setSelectedImage(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getConfidenceColor = (confidence) => {
    const colors = {
      high: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-orange-100 text-orange-800',
      cannot_identify: 'bg-red-100 text-red-800'
    };
    return colors[confidence] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            💊 Pill Identifier
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            Take a photo of any pill - AI will identify it instantly
          </p>
        </div>

        {/* Upload Card */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-600" />
              Take or Upload Photo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!selectedImage ? (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    className="h-32 text-xl bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Camera className="w-8 h-8 mr-3" />
                    Take Photo
                  </Button>
                  
                  <Button
                    onClick={() => {
                      const input = fileInputRef.current;
                      if (input) {
                        input.removeAttribute('capture');
                        input.click();
                      }
                    }}
                    variant="outline"
                    className="h-32 text-xl"
                  >
                    <Upload className="w-8 h-8 mr-3" />
                    Upload Image
                  </Button>
                </div>

                <Alert className="bg-blue-50 border-blue-200">
                  <Info className="w-4 h-4 text-blue-600" />
                  <AlertDescription className="text-blue-900">
                    <strong>Tips for best results:</strong>
                    <ul className="list-disc ml-5 mt-2 space-y-1 text-sm">
                      <li>Place pill on a plain white surface</li>
                      <li>Ensure good lighting (no shadows)</li>
                      <li>Capture any text/numbers clearly</li>
                      <li>Show both sides if possible</li>
                    </ul>
                  </AlertDescription>
                </Alert>
              </>
            ) : (
              <div className="space-y-4">
                {/* Image Preview */}
                <div className="relative">
                  <img
                    src={selectedImage}
                    alt="Selected pill"
                    className="w-full rounded-lg border-4 border-gray-300"
                  />
                  <Button
                    onClick={clearImage}
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                {/* Analyze Button */}
                <Button
                  onClick={analyzePill}
                  disabled={isAnalyzing}
                  className="w-full h-16 text-xl bg-green-600 hover:bg-green-700 text-white"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-6 h-6 mr-3 animate-spin" />
                      AI is analyzing...
                    </>
                  ) : (
                    <>
                      <Pill className="w-6 h-6 mr-3" />
                      Identify This Pill
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Error */}
        {error && (
          <Alert className="border-red-500 bg-red-50">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <AlertDescription className="text-red-900">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {/* Results */}
        {result && (
          <Card className="soro-card shadow-lg border-2 border-blue-300">
            <CardHeader className="bg-blue-50">
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-6 h-6 text-blue-600" />
                  <span className="text-blue-900">Identification Results</span>
                </div>
                <Badge className={getConfidenceColor(result.confidence)}>
                  {result.confidence.replace('_', ' ').toUpperCase()}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Main Info */}
              <div className="bg-white p-4 rounded-lg border-2 border-blue-200">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{result.medication_name}</h3>
                {result.dosage && (
                  <p className="text-lg text-gray-700 mb-2">
                    <strong>Dosage:</strong> {result.dosage}
                  </p>
                )}
                {result.description && (
                  <p className="text-sm text-gray-600 mb-2">
                    <strong>Description:</strong> {result.description}
                  </p>
                )}
                {result.prescription_required !== undefined && (
                  <Badge className={result.prescription_required ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'}>
                    {result.prescription_required ? '⚠️ Prescription Required' : '✓ Over-the-Counter'}
                  </Badge>
                )}
              </div>

              {/* Uses */}
              {result.uses && (
                <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
                  <h4 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
                    <Info className="w-4 h-4" />
                    What It's Used For
                  </h4>
                  <p className="text-blue-800">{result.uses}</p>
                </div>
              )}

              {/* Side Effects */}
              {result.side_effects && result.side_effects.length > 0 && (
                <div className="bg-yellow-50 p-4 rounded-lg border-2 border-yellow-200">
                  <h4 className="font-bold text-yellow-900 mb-2">Common Side Effects</h4>
                  <ul className="list-disc ml-5 space-y-1 text-yellow-800">
                    {result.side_effects.map((effect, i) => (
                      <li key={i}>{effect}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {result.warnings && result.warnings.length > 0 && (
                <div className="bg-red-50 p-4 rounded-lg border-2 border-red-300">
                  <h4 className="font-bold text-red-900 mb-2 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    Important Warnings
                  </h4>
                  <ul className="list-disc ml-5 space-y-1 text-red-800">
                    {result.warnings.map((warning, i) => (
                      <li key={i}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Alternative Possibilities */}
              {result.alternative_possibilities && result.alternative_possibilities.length > 0 && (
                <div className="bg-gray-50 p-4 rounded-lg border-2 border-gray-200">
                  <h4 className="font-bold text-gray-900 mb-2">Other Possibilities</h4>
                  <ul className="list-disc ml-5 space-y-1 text-gray-700">
                    {result.alternative_possibilities.map((alt, i) => (
                      <li key={i}>{alt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommendation */}
              {result.recommendation && (
                <div className="bg-green-50 p-4 rounded-lg border-2 border-green-200">
                  <h4 className="font-bold text-green-900 mb-2">💡 Recommendation</h4>
                  <p className="text-green-800">{result.recommendation}</p>
                </div>
              )}

              {/* Try Another */}
              <Button
                onClick={clearImage}
                variant="outline"
                className="w-full"
              >
                Identify Another Pill
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Disclaimer */}
        <Alert className="border-red-300 bg-red-50">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <AlertDescription className="text-red-900">
            <strong>Important:</strong> This tool uses AI and may not be 100% accurate. 
            Always verify pill identification with your pharmacist or doctor before taking any medication. 
            If in doubt, don't take it - consult a healthcare professional first.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}