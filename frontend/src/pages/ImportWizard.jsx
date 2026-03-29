import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Camera,
  Pill,
  CreditCard,
  Users,
  CheckCircle,
  Upload,
  Wand2,
  Loader2,
  ArrowRight,
  FileText,
  AlertTriangle
} from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function ImportWizard() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [completedSteps, setCompletedSteps] = useState([]);

  const steps = [
    {
      title: "Welcome! Let's Set You Up",
      icon: <Wand2 className="w-16 h-16 text-blue-600" />,
      description: "We'll scan your documents and fill everything in automatically. No typing needed!",
      color: "bg-blue-50",
      action: () => setCurrentStep(1)
    },
    {
      title: "📱 Scan Your Medicare Card",
      icon: <CreditCard className="w-16 h-16 text-green-600" />,
      description: "Take a photo of your Medicare card. We'll extract your details automatically.",
      documentType: "medicare_card",
      color: "bg-green-50"
    },
    {
      title: "💊 Scan Your Webster Pack",
      icon: <Pill className="w-16 h-16 text-purple-600" />,
      description: "Photo your weekly medication organizer. We'll add all your meds with times!",
      documentType: "webster_pack",
      color: "bg-purple-50"
    },
    {
      title: "📋 Scan Your Prescriptions",
      icon: <FileText className="w-16 h-16 text-orange-600" />,
      description: "Photo any prescription scripts you have. We'll track refills for you.",
      documentType: "prescription",
      color: "bg-orange-50"
    },
    {
      title: "🪪 Scan Your Driver's License",
      icon: <CreditCard className="w-16 h-16 text-blue-600" />,
      description: "Your license for ID verification. We'll save your name and DOB.",
      documentType: "drivers_license",
      color: "bg-blue-50"
    },
    {
      title: "💳 Scan Other Cards",
      icon: <CreditCard className="w-16 h-16 text-teal-600" />,
      description: "Pension card, private health insurance, healthcare card - scan them all!",
      documentType: "other_cards",
      color: "bg-teal-50"
    },
    {
      title: "✅ You're All Set!",
      icon: <CheckCircle className="w-16 h-16 text-green-600" />,
      description: "Your profile is complete! You can always add more later.",
      color: "bg-green-50",
      action: () => navigate(createPageUrl('Dashboard'))
    }
  ];

  const handleFileUpload = async (file, documentType) => {
    setUploading(true);
    setUploadStatus('Uploading your document...');

    try {
      // Upload file
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      setUploadStatus('AI is reading your document...');

      // Detect and extract based on type
      if (documentType === 'webster_pack') {
        await processWebsterPack(file_url);
      } else if (documentType === 'medicare_card') {
        await processMedicareCard(file_url);
      } else if (documentType === 'drivers_license') {
        await processDriversLicense(file_url);
      } else if (documentType === 'prescription') {
        await processPrescription(file_url);
      } else if (documentType === 'other_cards') {
        await processOtherCard(file_url);
      }

      setCompletedSteps([...completedSteps, currentStep]);
      setUploadStatus(`✅ Done! Moving to next step...`);
      
      setTimeout(() => {
        setCurrentStep(currentStep + 1);
        setUploading(false);
        setUploadStatus('');
      }, 1500);

    } catch (error) {
      console.error("Upload error:", error);
      setUploadStatus('❌ Error - but you can skip and try again later');
      setUploading(false);
    }
  };

  const processWebsterPack = async (file_url) => {
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `This is a photo of a Webster Pack (blister pack medication organizer). 
Extract ALL medications visible. For each medication include:
- medication_name (exact name on pack)
- dosage (e.g. "50mg")
- frequency (e.g. "Once daily")
- timing_schedule: which times it appears in (morning, lunch, evening, night as true/false)

Return ALL medications you can see, even partial ones.`,
      file_urls: [file_url],
      response_json_schema: {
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
                    morning: { type: "boolean" },
                    lunch: { type: "boolean" },
                    evening: { type: "boolean" },
                    night: { type: "boolean" }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (result?.medications?.length > 0) {
      await base44.entities.Medication.bulkCreate(
        result.medications.map(med => ({ ...med, is_critical: true }))
      );
    }

    await base44.entities.MedicalDocument.create({
      document_name: "Webster Pack",
      document_type: "webster_pack",
      file_url,
      extracted_text: `Imported ${result?.medications?.length || 0} medications`
    });
  };

  const processMedicareCard = async (file_url) => {
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `This is a photo of an Australian Medicare card. Extract:
- card_number: the Medicare card number (10 digits, may have spaces)
- holder_name: the full name of the card holder
- expiry_date: expiry date in YYYY-MM-DD format (e.g. if card shows 08/2028, use 2028-08-01)
- date_of_birth: date of birth if visible, in YYYY-MM-DD format

Read carefully, Medicare numbers are typically like: 1234 56789 0`,
      file_urls: [file_url],
      response_json_schema: {
        type: "object",
        properties: {
          card_number: { type: "string" },
          holder_name: { type: "string" },
          expiry_date: { type: "string" },
          date_of_birth: { type: "string" }
        }
      }
    });

    if (result) {
      const data = result.output || result;
      await base44.entities.ImportantCard.create({
        card_type: "medicare",
        card_name: "Medicare Card",
        card_number: data.card_number,
        holder_name: data.holder_name,
        expiry_date: data.expiry_date,
        front_image_url: file_url,
        is_primary: true
      });

      const user = await base44.auth.me();
      const profiles = await base44.entities.MedicalProfile.filter({ created_by: user.email });
      
      const profileData = {};
      if (data.holder_name) profileData.full_name = data.holder_name;
      if (data.date_of_birth) profileData.date_of_birth = data.date_of_birth;
      if (data.card_number) profileData.insurance_number = data.card_number;

      if (Object.keys(profileData).length > 0) {
        if (profiles.length > 0) {
          await base44.entities.MedicalProfile.update(profiles[0].id, profileData);
        } else {
          await base44.entities.MedicalProfile.create(profileData);
        }
      }
    }
  };

  const processDriversLicense = async (file_url) => {
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `This is a photo of an Australian Driver's Licence. Extract:
- license_number: the licence/card number
- full_name: the full name exactly as shown
- date_of_birth: date of birth in YYYY-MM-DD format
- expiry_date: expiry date in YYYY-MM-DD format
- address: the full residential address shown on the licence

Read every field carefully.`,
      file_urls: [file_url],
      response_json_schema: {
        type: "object",
        properties: {
          license_number: { type: "string" },
          full_name: { type: "string" },
          date_of_birth: { type: "string" },
          expiry_date: { type: "string" },
          address: { type: "string" }
        }
      }
    });

    if (result) {
      const data = result.output || result;
      await base44.entities.ImportantCard.create({
        card_type: "drivers_license",
        card_name: "Driver's License",
        card_number: data.license_number,
        holder_name: data.full_name,
        expiry_date: data.expiry_date,
        front_image_url: file_url,
        is_primary: true
      });

      const user = await base44.auth.me();
      const profiles = await base44.entities.MedicalProfile.filter({ created_by: user.email });
      
      const profileData = {};
      if (data.full_name) profileData.full_name = data.full_name;
      if (data.date_of_birth) profileData.date_of_birth = data.date_of_birth;
      if (data.address) profileData.address = data.address;

      if (Object.keys(profileData).length > 0) {
        if (profiles.length > 0) {
          await base44.entities.MedicalProfile.update(profiles[0].id, profileData);
        } else {
          await base44.entities.MedicalProfile.create(profileData);
        }
      }
    }
  };

  const processPrescription = async (file_url) => {
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `This is a photo of a medical prescription. Extract ALL medications prescribed. For each medication:
- medication_name: exact drug name
- dosage: strength/amount (e.g. "50mg", "10mg/5ml")
- frequency: how often to take (e.g. "Once daily", "Twice daily")
- prescribing_doctor: doctor's name if visible
- prescription_date: date of prescription in YYYY-MM-DD format if visible

Extract every medication on the script.`,
      file_urls: [file_url],
      response_json_schema: {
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
                prescription_date: { type: "string" }
              }
            }
          }
        }
      }
    });

    const meds = result?.medications || result?.output?.medications;
    if (meds?.length > 0) {
      await base44.entities.Medication.bulkCreate(meds);
    }

    await base44.entities.MedicalDocument.create({
      document_name: "Prescription",
      document_type: "prescription",
      file_url,
      extracted_text: `Imported ${meds?.length || 0} medications`
    });
  };

  const processOtherCard = async (file_url) => {
    // Let AI detect what type of card it is
    const detectionResult = await base44.integrations.Core.InvokeLLM({
      prompt: `Look at this card image and tell me:
1. What type of card is it? (pension, private health insurance, healthcare card, seniors card, concession card, or other)
2. What is the card number?
3. What is the holder's name?
4. When does it expire?

Return the information in a structured format.`,
      file_urls: file_url,
      response_json_schema: {
        type: "object",
        properties: {
          card_type: { type: "string" },
          card_number: { type: "string" },
          holder_name: { type: "string" },
          expiry_date: { type: "string" },
          provider: { type: "string" }
        }
      }
    });

    if (detectionResult) {
      const cardTypeMap = {
        'pension': 'pension_card',
        'private health': 'private_health_insurance',
        'healthcare': 'healthcare_card',
        'seniors': 'seniors_card',
        'concession': 'concession_card'
      };

      const mappedType = cardTypeMap[detectionResult.card_type?.toLowerCase()] || 'other';

      await base44.entities.ImportantCard.create({
        card_type: mappedType,
        card_name: detectionResult.card_type || 'Card',
        card_number: detectionResult.card_number,
        holder_name: detectionResult.holder_name,
        expiry_date: detectionResult.expiry_date,
        provider: detectionResult.provider,
        front_image_url: file_url
      });
    }
  };

  const skipStep = () => {
    setCurrentStep(currentStep + 1);
  };

  const step = steps[currentStep];

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Progress */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">Step {currentStep + 1} of {steps.length}</span>
            <span className="text-sm text-gray-400">{Math.round(((currentStep + 1) / steps.length) * 100)}%</span>
          </div>
          <Progress value={((currentStep + 1) / steps.length) * 100} className="h-2" />
        </div>

        {/* Main Card */}
        <Card className={`soro-card shadow-2xl ${step.color} border-4 border-blue-500`}>
          <CardContent className="p-8 md:p-12 text-center space-y-8">
            <div className="flex justify-center">
              {step.icon}
            </div>

            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                {step.title}
              </h1>
              <p className="text-xl text-gray-700">
                {step.description}
              </p>
            </div>

            {uploading && (
              <Alert className="bg-blue-50 border-blue-300">
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                <AlertDescription className="text-blue-900 text-lg font-semibold">
                  {uploadStatus}
                </AlertDescription>
              </Alert>
            )}

            {!uploading && step.documentType && (
              <div className="space-y-4">
                {/* Camera capture */}
                <input
                  type="file"
                  id={`camera-${currentStep}`}
                  className="hidden"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) handleFileUpload(file, step.documentType);
                  }}
                />
                {/* Gallery upload */}
                <input
                  type="file"
                  id={`gallery-${currentStep}`}
                  className="hidden"
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) handleFileUpload(file, step.documentType);
                  }}
                />
                
                <Button
                  onClick={() => document.getElementById(`camera-${currentStep}`).click()}
                  className="h-24 w-full text-2xl font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
                >
                  <Camera className="w-8 h-8 mr-4" />
                  Take Photo Now
                </Button>

                <Button
                  onClick={() => document.getElementById(`gallery-${currentStep}`).click()}
                  variant="outline"
                  className="h-16 w-full text-lg"
                >
                  <Upload className="w-6 h-6 mr-3" />
                  Choose from Gallery / Files
                </Button>

                <Button
                  onClick={skipStep}
                  variant="ghost"
                  className="w-full text-gray-400"
                >
                  Skip for Now
                </Button>
              </div>
            )}

            {!uploading && step.action && (
              <Button
                onClick={step.action}
                className="h-24 w-full text-2xl font-bold bg-green-600 hover:bg-green-700 text-white shadow-lg"
              >
                {currentStep === 0 ? "Let's Start!" : "Go to Dashboard"}
                <ArrowRight className="w-8 h-8 ml-4" />
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Tips */}
        {step.documentType && (
          <Alert className="bg-white border-2 border-blue-200">
            <AlertTriangle className="w-5 h-5 text-blue-600" />
            <AlertDescription className="text-gray-900">
              <strong>📸 Tips for Best Results:</strong>
              <ul className="list-disc ml-6 mt-2 space-y-1">
                <li>Make sure the card/document is well-lit</li>
                <li>Hold your phone steady</li>
                <li>Capture the entire card in the frame</li>
                <li>Avoid glare from lights</li>
              </ul>
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}