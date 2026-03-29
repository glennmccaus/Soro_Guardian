import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { QrCode, Download, Printer } from 'lucide-react';

export default function EmergencyQRGenerator({ patientEmail, emergencyId, autoGenerate = true }) {
  const [qrCodeUrl, setQrCodeUrl] = useState(null);
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (autoGenerate) {
      generateQRCode();
    }
  }, [patientEmail, emergencyId, autoGenerate]);

  const generateQRCode = async () => {
    setLoading(true);
    
    try {
      // Gather all patient data
      const profiles = await base44.entities.MedicalProfile.filter({ created_by: patientEmail });
      const profile = profiles[0];
      
      const medications = await base44.entities.Medication.filter({ created_by: patientEmail });
      const contacts = await base44.entities.EmergencyContact.filter({ 
        created_by: patientEmail,
        is_primary: true 
      });
      const doctors = await base44.entities.DoctorSpecialist.filter({ created_by: patientEmail });
      
      // Build comprehensive emergency data package
      const emergencyData = {
        // CRITICAL INFO - FIRST PAGE
        photo: profile?.photo_url || null,
        name: profile?.full_name || 'Unknown',
        address: profile?.address || 'Not provided',
        phone: profile?.phone_number || 'Not provided',
        medicare: profile?.insurance_number || 'Not provided',
        privateHealth: profile?.pension_card_number || 'None',
        nextOfKin: contacts[0] ? {
          name: contacts[0].name,
          phone: contacts[0].phone_number,
          relationship: contacts[0].relationship
        } : null,
        
        // MEDICATIONS & ALLERGIES
        medications: medications.map(m => ({
          name: m.medication_name,
          dosage: m.dosage,
          times: m.timing_schedule?.specific_times || [],
          critical: m.is_critical
        })),
        allergies: profile?.allergies || [],
        
        // IMPLANTS & DEVICES
        implants: profile?.cardiac_history?.pacemaker_defib?.has_device ? {
          type: profile.cardiac_history.pacemaker_defib.device_type,
          manufacturer: profile.cardiac_history.pacemaker_defib.manufacturer,
          model: profile.cardiac_history.pacemaker_defib.model,
          implantDate: profile.cardiac_history.pacemaker_defib.implant_date
        } : null,
        
        // MEDICAL HISTORY
        conditions: profile?.medical_conditions || [],
        bloodType: profile?.blood_type || 'Unknown',
        cardiacHistory: profile?.cardiac_history ? {
          heartAttacks: profile.cardiac_history.heart_attacks,
          stents: profile.cardiac_history.stents,
          vtEpisodes: profile.cardiac_history.vt_episodes,
          lastEpisode: profile.cardiac_history.last_episode_date
        } : null,
        
        // DOCTOR INFO
        primaryDoctor: doctors[0] ? {
          name: doctors[0].doctor_name,
          specialty: doctors[0].specialty,
          phone: doctors[0].phone_number,
          hospital: doctors[0].hospital_affiliation
        } : null,
        
        // EMERGENCY METADATA
        emergencyId: emergencyId,
        generatedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };
      
      setQrData(emergencyData);
      
      // Create public profile URL for QR code
      const publicProfiles = await base44.entities.UserPublicProfile.filter({ user_email: patientEmail });
      let publicId;
      
      if (publicProfiles.length > 0) {
        publicId = publicProfiles[0].public_id;
        await base44.entities.UserPublicProfile.update(publicProfiles[0].id, {
          emergency_activated: true,
          emergency_activated_at: new Date().toISOString(),
          emergency_expires_at: emergencyData.expiresAt
        });
      } else {
        const newProfile = await base44.entities.UserPublicProfile.create({
          user_email: patientEmail,
          public_id: Math.random().toString(36).substring(2, 15),
          emergency_activated: true,
          emergency_activated_at: new Date().toISOString(),
          emergency_expires_at: emergencyData.expiresAt
        });
        publicId = newProfile.public_id;
      }
      
      // Generate QR code URL (using Google Charts API as fallback)
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(
        `${window.location.origin}/emergency/${publicId}`
      )}`;
      
      setQrCodeUrl(qrUrl);
      
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
    
    setLoading(false);
  };

  const downloadQR = () => {
    if (!qrCodeUrl) return;
    
    const link = document.createElement('a');
    link.href = qrCodeUrl;
    link.download = `emergency-qr-${qrData?.name || 'patient'}.png`;
    link.click();
  };

  const printQR = () => {
    if (!qrCodeUrl) return;
    
    const printWindow = window.open('', '', 'width=600,height=800');
    printWindow.document.write(`
      <html>
        <head>
          <title>Emergency QR Code - ${qrData?.name}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              text-align: center; 
              padding: 20px;
            }
            .header {
              background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
              color: white;
              padding: 20px;
              margin: -20px -20px 20px -20px;
              font-size: 24px;
              font-weight: bold;
            }
            img { 
              width: 400px; 
              height: 400px; 
              margin: 20px 0;
              border: 4px solid #dc2626;
            }
            .info {
              background: #fef2f2;
              border: 2px solid #dc2626;
              padding: 15px;
              margin: 20px 0;
              text-align: left;
            }
            .critical {
              color: #dc2626;
              font-weight: bold;
              font-size: 18px;
            }
          </style>
        </head>
        <body>
          <div class="header">🚨 EMERGENCY MEDICAL QR CODE</div>
          <h2>${qrData?.name || 'Patient'}</h2>
          <img src="${qrCodeUrl}" alt="Emergency QR Code" />
          <div class="info">
            <p><strong>Medicare:</strong> ${qrData?.medicare || 'N/A'}</p>
            <p><strong>Blood Type:</strong> ${qrData?.bloodType || 'Unknown'}</p>
            <p class="critical">⚠️ SCAN FOR FULL MEDICAL DETAILS</p>
            <p><small>Valid for 24 hours from generation</small></p>
          </div>
          <p><small>Generated: ${new Date().toLocaleString()}</small></p>
          <script>
            window.onload = function() { 
              window.print(); 
              setTimeout(() => window.close(), 500);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!qrCodeUrl && !loading) {
    return (
      <Button onClick={generateQRCode} className="bg-red-600 hover:bg-red-700">
        <QrCode className="w-4 h-4 mr-2" />
        Generate Emergency QR
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      {loading ? (
        <div className="text-center py-4">
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto" />
          <p className="text-xs text-gray-500 mt-2">Generating QR code...</p>
        </div>
      ) : (
        <>
          <div className="bg-white p-3 rounded-lg border-4 border-red-500">
            <img src={qrCodeUrl} alt="Emergency QR Code" className="w-full h-auto" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={downloadQR} size="sm" variant="outline" className="bg-blue-600 text-white hover:bg-blue-700">
              <Download className="w-3 h-3 mr-1" />
              Download
            </Button>
            <Button onClick={printQR} size="sm" variant="outline" className="bg-green-600 text-white hover:bg-green-700">
              <Printer className="w-3 h-3 mr-1" />
              Print
            </Button>
          </div>
          <p className="text-xs text-center text-gray-500">
            Valid until: {new Date(qrData?.expiresAt).toLocaleString()}
          </p>
        </>
      )}
    </div>
  );
}