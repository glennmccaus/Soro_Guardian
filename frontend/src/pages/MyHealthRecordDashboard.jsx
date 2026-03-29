import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Upload, 
  FileText, 
  Shield, 
  AlertTriangle,
  CheckCircle,
  ExternalLink,
  Image as ImageIcon
} from "lucide-react";

export default function MyHealthRecordDashboard() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [consentSignature, setConsentSignature] = useState('');
  const [consentDate, setConsentDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSavingConsent, setIsSavingConsent] = useState(false);
  const [consentStatus, setConsentStatus] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    setUploadStatus(null);

    try {
      // Upload to secure storage
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // Try to extract data if it's a supported format
      let extractedData = null;
      if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
        try {
          const extraction = await base44.integrations.Core.ExtractDataFromUploadedFile({
            file_url,
            json_schema: {
              type: "object",
              properties: {
                document_type: { type: "string" },
                medications: { type: "array", items: { type: "string" } },
                allergies: { type: "array", items: { type: "string" } },
                conditions: { type: "array", items: { type: "string" } },
                test_results: { type: "string" }
              }
            }
          });

          if (extraction.status === 'success' && extraction.output) {
            extractedData = extraction.output;
          }
        } catch (err) {
          console.log("Extraction not available:", err);
        }
      }

      // Save as medical document
      await base44.entities.MedicalDocument.create({
        document_name: file.name,
        document_type: 'other',
        file_url,
        extracted_text: extractedData ? JSON.stringify(extractedData) : null,
        is_emergency_relevant: true
      });

      setUploadStatus({ 
        success: true, 
        message: `✅ Uploaded ${file.name} successfully!` + (extractedData ? ' Data extracted.' : '')
      });

    } catch (error) {
      console.error("Upload error:", error);
      setUploadStatus({ 
        success: false, 
        message: `❌ Failed to upload: ${error.message}` 
      });
    }

    setIsUploading(false);
    e.target.value = '';
  };

  const handleSignConsent = async () => {
    if (!consentSignature.trim()) {
      setConsentStatus({ success: false, message: 'Please type your full name to sign' });
      return;
    }

    setIsSavingConsent(true);
    setConsentStatus(null);

    try {
      const user = await base44.auth.me();
      
      // Check if config already exists
      const existingConfigs = await base44.entities.EmergencyAccessConfig.filter({
        patient_email: user.email
      });

      if (existingConfigs.length > 0) {
        // Update existing
        await base44.entities.EmergencyAccessConfig.update(existingConfigs[0].id, {
          fingerprint_consent_signed: true,
          fingerprint_consent_signature: consentSignature,
          fingerprint_consent_date: consentDate,
          fingerprint_which_finger: 'RIGHT FOREFINGER',
          last_updated: new Date().toISOString()
        });
      } else {
        // Create new
        await base44.entities.EmergencyAccessConfig.create({
          patient_email: user.email,
          fingerprint_consent_signed: true,
          fingerprint_consent_signature: consentSignature,
          fingerprint_consent_date: consentDate,
          fingerprint_which_finger: 'RIGHT FOREFINGER',
          last_updated: new Date().toISOString()
        });
      }

      setConsentStatus({ 
        success: true, 
        message: '✅ Emergency access consent signed and saved successfully!' 
      });
    } catch (error) {
      console.error("Error saving consent:", error);
      setConsentStatus({ 
        success: false, 
        message: `❌ Failed to save consent: ${error.message}` 
      });
    }

    setIsSavingConsent(false);
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(10, 14, 39)'}}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold soro-gold-text mb-2">
            🏥 My Health Record Import
          </h1>
          <p className="text-gray-400">
            Upload documents from your My Health Record or enter data manually
          </p>
        </div>

        {/* Important Notice */}
        <Alert className="border-blue-300 bg-blue-50">
          <Shield className="w-5 h-5 text-blue-600" />
          <AlertDescription className="text-blue-900">
            <strong>Why Manual Import?</strong> My Health Record requires healthcare provider authentication (PRODA) 
            and cannot be automatically scraped. This keeps your data secure and SORO legally compliant as a health coordinator, not a medical device.
          </AlertDescription>
        </Alert>

        {/* How to Access My Health Record */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-6 h-6 text-blue-600" />
              How to Get Your My Health Record Data
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-white rounded-lg">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-700 font-bold">1</span>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Log into My Health Record</p>
                  <p className="text-sm text-gray-600">Visit <a href="https://www.myhealthrecord.gov.au/" target="_blank" className="text-blue-600 underline">myhealthrecord.gov.au</a> and sign in with myGov</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-white rounded-lg">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-700 font-bold">2</span>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">View Your Documents</p>
                  <p className="text-sm text-gray-600">Navigate to "My Documents" or "Health Summary"</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-white rounded-lg">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-700 font-bold">3</span>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Download or Screenshot</p>
                  <p className="text-sm text-gray-600">Download PDFs or take screenshots of your records</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-white rounded-lg">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-700 font-bold">4</span>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Upload Below</p>
                  <p className="text-sm text-gray-600">Upload the files to SORO for secure storage and AI extraction</p>
                </div>
              </div>
            </div>

            <Button 
              onClick={() => window.open('https://www.myhealthrecord.gov.au/', '_blank')}
              className="w-full soro-btn"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Open My Health Record
            </Button>
          </CardContent>
        </Card>

        {/* Upload Area */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-6 h-6 text-green-600" />
              Upload Health Records
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
              <input
                type="file"
                onChange={handleFileUpload}
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                id="file-upload"
                disabled={isUploading}
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <div className="flex flex-col items-center gap-3">
                  {isUploading ? (
                    <>
                      <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-gray-600">Uploading and extracting data...</p>
                    </>
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                        <ImageIcon className="w-8 h-8 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-gray-900">Click to upload</p>
                        <p className="text-sm text-gray-600">PDF, JPG, or PNG up to 10MB</p>
                      </div>
                      <Button type="button" className="soro-btn">
                        Select File
                      </Button>
                    </>
                  )}
                </div>
              </label>
            </div>

            {uploadStatus && (
              <Alert className={uploadStatus.success ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'}>
                {uploadStatus.success ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                )}
                <AlertDescription className={uploadStatus.success ? 'text-green-900' : 'text-red-900'}>
                  {uploadStatus.message}
                </AlertDescription>
              </Alert>
            )}

            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                <strong>🤖 AI Extraction:</strong> SORO will automatically try to extract medications, allergies, and conditions from your documents using AI OCR.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Emergency Access - myGov Fingerprint */}
        <Card className="soro-card shadow-lg border-red-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-6 h-6" />
              🚨 Emergency Access Setup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="bg-red-50 border-red-300">
              <Shield className="w-5 h-5 text-red-600" />
              <AlertDescription className="text-red-900">
                <strong>Emergency Responders:</strong> In the event of a medical emergency, first responders 
                can use the patient's <strong>RIGHT FOREFINGER</strong> to unlock their phone and access My Health Record via myGov.
              </AlertDescription>
            </Alert>

            <div className="bg-white rounded-lg p-6 space-y-4">
              <div className="text-center">
                <div className="text-6xl mb-3">👆</div>
                <p className="text-xl font-bold text-gray-900">RIGHT FOREFINGER</p>
                <p className="text-sm text-gray-600">Use this finger to unlock phone in emergency</p>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-900 mb-3">Emergency Access Instructions:</h3>
                <ol className="space-y-2 text-sm text-gray-700">
                  <li><strong>1.</strong> Use patient's RIGHT FOREFINGER to unlock phone</li>
                  <li><strong>2.</strong> Open myGov app or visit <a href="https://my.gov.au" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">my.gov.au</a></li>
                  <li><strong>3.</strong> Navigate to My Health Record</li>
                  <li><strong>4.</strong> Access critical medical information</li>
                </ol>
              </div>

              <Button 
                onClick={() => window.open('https://my.gov.au', '_blank')}
                className="w-full bg-red-600 hover:bg-red-700 text-white"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Open myGov
              </Button>
            </div>

            <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-6">
              <h3 className="font-bold text-gray-900 mb-3">📋 Emergency Access Consent</h3>
              <div className="bg-white rounded p-4 mb-4 text-sm text-gray-800 leading-relaxed border border-gray-300">
                <p className="mb-3">
                  <strong>I, the undersigned,</strong> hereby grant permission to authorized emergency responders, 
                  paramedics, and healthcare providers to use my <strong>RIGHT FOREFINGER</strong> to unlock my 
                  mobile device and access my My Health Record through myGov in the event of a medical emergency 
                  where I am unable to provide consent.
                </p>
                <p className="mb-3">
                  This authorization includes access to:
                </p>
                <ul className="list-disc ml-6 mb-3 space-y-1">
                  <li>My Health Record information</li>
                  <li>Current medications and allergies</li>
                  <li>Medical conditions and history</li>
                  <li>Emergency contact information</li>
                </ul>
                <p>
                  I understand this access is limited to emergency situations only and is intended to 
                  facilitate appropriate medical care when I cannot communicate my medical information.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name (Signature)</label>
                  <Input 
                    placeholder="Type your full name to sign"
                    className="bg-white"
                    value={consentSignature}
                    onChange={(e) => setConsentSignature(e.target.value)}
                    disabled={isSavingConsent}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Date</label>
                  <Input 
                    type="date"
                    value={consentDate}
                    onChange={(e) => setConsentDate(e.target.value)}
                    className="bg-white"
                    disabled={isSavingConsent}
                  />
                </div>
                <Button 
                  onClick={handleSignConsent}
                  disabled={isSavingConsent || !consentSignature.trim()}
                  className="w-full soro-btn-gold"
                >
                  {isSavingConsent ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Sign Emergency Access Consent
                    </>
                  )}
                </Button>
                
                {consentStatus && (
                  <Alert className={consentStatus.success ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'}>
                    {consentStatus.success ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                    )}
                    <AlertDescription className={consentStatus.success ? 'text-green-900' : 'text-red-900'}>
                      {consentStatus.message}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* What Gets Imported */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle>What SORO Can Import</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-lg">
                <h3 className="font-bold text-gray-900 mb-2">✅ Supported</h3>
                <ul className="space-y-1 text-sm text-gray-700">
                  <li>• Prescription summaries</li>
                  <li>• Pathology reports</li>
                  <li>• Discharge summaries</li>
                  <li>• Specialist letters</li>
                  <li>• Immunization records</li>
                  <li>• Medicare/PBS records</li>
                </ul>
              </div>
              <div className="bg-white p-4 rounded-lg">
                <h3 className="font-bold text-gray-900 mb-2">📋 What's Extracted</h3>
                <ul className="space-y-1 text-sm text-gray-700">
                  <li>• Current medications</li>
                  <li>• Allergies and reactions</li>
                  <li>• Medical conditions</li>
                  <li>• Test results</li>
                  <li>• Doctor information</li>
                  <li>• Appointment dates</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}