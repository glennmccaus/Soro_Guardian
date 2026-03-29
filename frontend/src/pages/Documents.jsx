import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Upload,
  CheckCircle,
  XCircle,
  Loader2,
  Trash2,
  ExternalLink,
  Wand2
} from "lucide-react";
import { format } from "date-fns";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadingFile, setUploadingFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('idle');
  const [uploadStatusMessage, setUploadStatusMessage] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [documentDetails, setDocumentDetails] = useState({
    document_name: '',
    document_type: 'other'
  });
  const [extractedData, setExtractedData] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setIsLoading(true);
    try {
      const docs = await base44.entities.MedicalDocument.list('-created_date');
      setDocuments(docs);
    } catch (error) {
      console.error("Error loading documents:", error);
    }
    setIsLoading(false);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadingFile(file);
      setDocumentDetails(prev => ({ ...prev, document_name: file.name.split('.').slice(0, -1).join('.') }));
      setUploadStatus('idle');
      setUploadError('');
      setUploadStatusMessage('');
      setExtractedData(null);
    }
  };

  const detectDocumentType = async (file_url) => {
    try {
      const detectionSchema = {
        type: "object",
        properties: {
          document_type: {
            type: "string",
            enum: ["webster_pack", "prescription", "medicare_card", "drivers_license", "medical_report", "health_card", "insurance_card", "other"],
            description: "The type of document detected"
          },
          confidence: {
            type: "string",
            enum: ["high", "medium", "low"],
            description: "Confidence level of detection"
          }
        }
      };

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this document image and determine what type of medical/personal document it is. Look for:
- Webster Pack: Weekly medication organizer with days/times
- Prescription: Doctor's prescription for medications
- Medicare/Health Card: Government health insurance card
- Driver's License: Photo ID with name, DOB, address
- Medical Report: Lab results, doctor's notes, test results
- Insurance Card: Private health insurance

Respond with the document type and your confidence level.`,
        file_urls: file_url,
        response_json_schema: detectionSchema
      });

      return result;
    } catch (error) {
      console.error("Error detecting document type:", error);
      return { document_type: "other", confidence: "low" };
    }
  };

  const extractDataFromDocument = async (file_url, doc_type) => {
    const schemas = {
      webster_pack: {
        type: "object",
        properties: {
          medications: {
            type: "array",
            items: {
              type: "object",
              properties: {
                medication_name: { type: "string" },
                dosage: { type: "string" },
                frequency: { type: "string" },
                timing_schedule: {
                  type: "object",
                  properties: {
                    morning: { type: "boolean", default: false },
                    lunch: { type: "boolean", default: false },
                    evening: { type: "boolean", default: false },
                    night: { type: "boolean", default: false }
                  }
                }
              }
            }
          }
        }
      },
      prescription: {
        type: "object",
        properties: {
          medications: {
            type: "array",
            items: {
              type: "object",
              properties: {
                medication_name: { type: "string" },
                dosage: { type: "string" },
                frequency: { type: "string" },
                prescribing_doctor: { type: "string" },
                prescription_date: { type: "string", format: "date" }
              }
            }
          }
        }
      },
      medicare_card: {
        type: "object",
        properties: {
          profile_data: {
            type: "object",
            properties: {
              full_name: { type: "string" },
              date_of_birth: { type: "string", format: "date" },
              insurance_number: { type: "string" }
            }
          }
        }
      },
      drivers_license: {
        type: "object",
        properties: {
          profile_data: {
            type: "object",
            properties: {
              full_name: { type: "string" },
              date_of_birth: { type: "string", format: "date" }
            }
          }
        }
      },
      medical_report: {
        type: "object",
        properties: {
          profile_data: {
            type: "object",
            properties: {
              medical_conditions: { type: "array", items: { type: "string" } },
              allergies: { type: "array", items: { type: "string" } },
              test_results: { type: "string" }
            }
          }
        }
      }
    };

    const schema = schemas[doc_type] || {
      type: "object",
      properties: {
        extracted_text: { type: "string" }
      }
    };

    try {
      const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: schema
      });

      return result;
    } catch (error) {
      console.error("Error extracting data:", error);
      return null;
    }
  };

  const handleUpload = async () => {
    if (!uploadingFile || !documentDetails.document_name) {
      setUploadError("Please select a file and provide a name.");
      return;
    }

    setUploadStatus('uploading');
    setUploadError('');
    setUploadStatusMessage('Uploading your document...');

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: uploadingFile });
      if (!file_url) throw new Error("File upload failed.");

      setUploadStatus('analyzing');
      setUploadStatusMessage('AI is analyzing your document...');

      // Detect document type
      const detection = await detectDocumentType(file_url);
      const detectedType = detection.document_type || documentDetails.document_type;

      setUploadStatusMessage(`Detected: ${detectedType}. Extracting information...`);

      // Extract data based on type
      const extractionResult = await extractDataFromDocument(file_url, detectedType);

      if (extractionResult?.status === 'success' && extractionResult.output) {
        setExtractedData({
          file_url,
          document_type: detectedType,
          ...extractionResult.output
        });
        setShowReviewModal(true);
        setUploadStatus('review');
        setUploadStatusMessage('Please review the extracted information');
      } else {
        // Save document without auto-population
        await base44.entities.MedicalDocument.create({
          ...documentDetails,
          document_type: detectedType,
          file_url,
          issue_date: new Date().toISOString()
        });

        setUploadStatus('success');
        setUploadStatusMessage('Document saved successfully');
        resetUploadState();
        loadDocuments();
      }

    } catch (error) {
      console.error("Upload failed:", error);
      setUploadStatus('error');
      setUploadError(error.message || "An error occurred");
    }
  };

  const handleApplyExtractedData = async () => {
    if (!extractedData) return;

    try {
      setUploadStatus('saving');
      setUploadStatusMessage('Saving information to your profile...');

      // Save medications
      if (extractedData.medications?.length > 0) {
        await base44.entities.Medication.bulkCreate(extractedData.medications);
      }

      // Update profile
      if (extractedData.profile_data) {
        const user = await base44.auth.me();
        const profiles = await base44.entities.MedicalProfile.filter({ created_by: user.email });
        
        if (profiles.length > 0) {
          await base44.entities.MedicalProfile.update(profiles[0].id, extractedData.profile_data);
        } else {
          await base44.entities.MedicalProfile.create(extractedData.profile_data);
        }
      }

      // Save document reference
      await base44.entities.MedicalDocument.create({
        document_name: documentDetails.document_name,
        document_type: extractedData.document_type,
        file_url: extractedData.file_url,
        issue_date: new Date().toISOString(),
        extracted_text: `Automatically imported: ${
          extractedData.medications?.length || 0
        } medications, profile updated`
      });

      setUploadStatus('success');
      setUploadStatusMessage(`Success! ${extractedData.medications?.length || 0} items added to your profile`);
      setShowReviewModal(false);
      resetUploadState();
      loadDocuments();

    } catch (error) {
      console.error("Error applying data:", error);
      setUploadError("Failed to save extracted data");
    }
  };

  const resetUploadState = () => {
    setUploadingFile(null);
    setExtractedData(null);
    setDocumentDetails({ document_name: '', document_type: 'other' });
    setTimeout(() => {
      setUploadStatus('idle');
      setUploadStatusMessage('');
    }, 3000);
  };

  const handleDelete = async (docId) => {
    if (confirm("Delete this document? This cannot be undone.")) {
      try {
        await base44.entities.MedicalDocument.delete(docId);
        loadDocuments();
      } catch (error) {
        console.error("Error deleting document:", error);
      }
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-blue-900 mb-2">📄 Smart Document Scanner</h1>
          <p className="text-gray-600">Upload any medical document - AI will extract and fill in your details automatically</p>
        </div>

        {/* Review Modal */}
        {showReviewModal && extractedData && (
          <Card className="soro-card shadow-2xl border-4 border-blue-500">
            <CardHeader className="bg-blue-50">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Wand2 className="w-6 h-6 text-blue-600" />
                AI Found This Information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {extractedData.medications?.length > 0 && (
                <div className="bg-green-50 p-4 rounded-lg">
                  <h3 className="font-bold text-green-900 mb-3">✓ {extractedData.medications.length} Medications Found</h3>
                  <div className="space-y-2">
                    {extractedData.medications.map((med, i) => (
                      <div key={i} className="bg-white p-3 rounded border">
                        <p className="font-semibold">{med.medication_name}</p>
                        <p className="text-sm text-gray-600">{med.dosage} - {med.frequency}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {extractedData.profile_data && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-bold text-blue-900 mb-3">✓ Profile Information</h3>
                  <div className="space-y-1 text-sm">
                    {Object.entries(extractedData.profile_data).map(([key, value]) => (
                      <p key={key}><strong>{key}:</strong> {Array.isArray(value) ? value.join(', ') : value}</p>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleApplyExtractedData}
                  className="flex-1 h-16 text-xl bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="w-6 h-6 mr-2" />
                  Add All To My Profile
                </Button>
                <Button
                  onClick={() => {
                    setShowReviewModal(false);
                    resetUploadState();
                  }}
                  variant="outline"
                  className="h-16 text-lg"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Uploader Card */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-blue-600" />
              Upload Medical Document
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="bg-blue-50 border-blue-200">
              <Wand2 className="w-4 h-4 text-blue-600" />
              <AlertDescription className="text-blue-900">
                <strong>AI-Powered Scanning:</strong> Upload Webster packs, prescriptions, Medicare cards, driver's licenses, or medical reports. AI will automatically detect and extract your information.
              </AlertDescription>
            </Alert>

            <div>
              <Label htmlFor="doc-name">Give it a name (e.g., "My Webster Pack") *</Label>
              <Input
                id="doc-name"
                value={documentDetails.document_name}
                onChange={(e) => setDocumentDetails({...documentDetails, document_name: e.target.value})}
                placeholder="What is this document?"
                className="text-lg"
              />
            </div>

            <div className="border-2 border-dashed border-blue-300 rounded-lg p-8 text-center bg-blue-50">
              <input
                type="file"
                id="file-upload"
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileSelect}
              />
              <Button 
                type="button" 
                onClick={() => document.getElementById('file-upload').click()}
                className="h-16 text-lg soro-gradient text-white"
              >
                <Upload className="w-6 h-6 mr-2" />
                {uploadingFile ? 'Change Document' : 'Choose Document to Scan'}
              </Button>
              {uploadingFile && (
                <p className="mt-4 text-lg font-semibold text-gray-700">
                  Selected: {uploadingFile.name}
                </p>
              )}
            </div>

            {uploadStatus !== 'idle' && (
              <Alert className={
                uploadStatus === 'error' ? 'border-red-500 bg-red-50' :
                uploadStatus === 'success' ? 'border-green-500 bg-green-50' :
                'border-blue-500 bg-blue-50'
              }>
                {uploadStatus === 'uploading' && <Loader2 className="w-5 h-5 animate-spin text-blue-600" />}
                {uploadStatus === 'analyzing' && <Loader2 className="w-5 h-5 animate-spin text-blue-600" />}
                {uploadStatus === 'saving' && <Loader2 className="w-5 h-5 animate-spin text-blue-600" />}
                {uploadStatus === 'success' && <CheckCircle className="w-5 h-5 text-green-600" />}
                {uploadStatus === 'error' && <XCircle className="w-5 h-5 text-red-600" />}
                <AlertDescription className="text-lg font-semibold">
                  {uploadStatusMessage || (uploadStatus === 'error' ? uploadError : '')}
                </AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleUpload}
              disabled={!uploadingFile || ['uploading', 'analyzing', 'saving'].includes(uploadStatus)}
              className="w-full h-16 text-xl font-bold soro-gradient text-white shadow-lg"
            >
              {['uploading', 'analyzing', 'saving'].includes(uploadStatus) ? (
                <>
                  <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                  Processing with AI...
                </>
              ) : (
                <>
                  <Wand2 className="w-6 h-6 mr-2" />
                  Scan with AI & Auto-Fill My Profile
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Document List */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              My Scanned Documents
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p>Loading documents...</p>
            ) : documents.length > 0 ? (
              <div className="space-y-4">
                {documents.map(doc => (
                  <div key={doc.id} className="border p-4 rounded-lg flex items-start justify-between hover:bg-gray-50">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-semibold text-gray-900 text-lg">{doc.document_name}</h4>
                        <Badge variant="outline" className="capitalize">{doc.document_type.replace('_', ' ')}</Badge>
                      </div>
                      <p className="text-sm text-gray-500">
                        Uploaded {format(new Date(doc.created_date), 'MMM d, yyyy')}
                      </p>
                      {doc.extracted_text && (
                        <p className="text-sm text-gray-600 mt-2 italic">
                          {doc.extracted_text.substring(0, 150)}...
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="icon">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </a>
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="text-red-600 hover:bg-red-50" 
                        onClick={() => handleDelete(doc.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-gray-600">No documents uploaded yet.</p>
                <p className="text-sm text-gray-500 mt-2">Upload your first document above to get started!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}