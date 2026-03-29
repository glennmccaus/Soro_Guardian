import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  WifiOff, 
  Download,
  CheckCircle,
  AlertTriangle,
  Heart,
  Phone,
  User,
  Pill,
  FileText,
  Shield
} from "lucide-react";

export default function OfflineEmergencyMode() {
  const [profile, setProfile] = useState(null);
  const [offlineData, setOfflineData] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSync, setLastSync] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    loadData();
    loadOfflineData();
    
    // Listen for online/offline events
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleOnline = () => setIsOnline(true);
  const handleOffline = () => setIsOnline(false);

  const loadData = async () => {
    try {
      const profileData = await base44.entities.MedicalProfile.list();
      setProfile(profileData[0]);
    } catch (error) {
      console.error("Error loading profile:", error);
    }
  };

  const loadOfflineData = () => {
    const saved = localStorage.getItem('soroOfflineData');
    if (saved) {
      const data = JSON.parse(saved);
      setOfflineData(data);
      setLastSync(new Date(data.lastSync));
    }
  };

  const downloadOfflineData = async () => {
    setIsDownloading(true);
    
    try {
      // Load all critical data
      const [profileData, contacts, medications, appointments, doctors, cards] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.EmergencyContact.list(),
        base44.entities.Medication.filter({ is_critical: true }),
        base44.entities.Appointment.filter({ is_completed: false }),
        base44.entities.DoctorSpecialist.list(),
        base44.entities.ImportantCard.list()
      ]);

      const offlinePackage = {
        lastSync: new Date().toISOString(),
        profile: profileData[0],
        contacts: contacts,
        medications: medications,
        appointments: appointments,
        doctors: doctors,
        cards: cards,
        version: '1.0'
      };

      // Save to localStorage
      localStorage.setItem('soroOfflineData', JSON.stringify(offlinePackage));
      
      // Also download as JSON file for backup
      const blob = new Blob([JSON.stringify(offlinePackage, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soro-offline-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setOfflineData(offlinePackage);
      setLastSync(new Date());
      
      alert('✓ Offline emergency data downloaded successfully!');
    } catch (error) {
      console.error("Error downloading offline data:", error);
      alert('Error downloading offline data. Please try again.');
    }
    
    setIsDownloading(false);
  };

  const printOfflineCard = () => {
    const p = offlineData?.profile;
    if (!p) return;

    const printWindow = window.open('', '_blank');
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Offline Emergency Card</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .card { border: 4px solid #DC2626; padding: 20px; max-width: 800px; }
          .header { background: #DC2626; color: white; padding: 15px; margin: -20px -20px 20px; text-align: center; }
          .section { margin: 15px 0; padding: 10px; border-left: 4px solid #2563EB; background: #EFF6FF; }
          .critical { background: #FEE2E2; border-left-color: #DC2626; }
          .label { font-weight: bold; color: #1F2937; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <h1>📵 OFFLINE EMERGENCY CARD</h1>
            <p>FOR USE WHEN PHONE IS DEAD / NO INTERNET</p>
          </div>

          <div class="section">
            <p><span class="label">NAME:</span> ${p.full_name}</p>
            <p><span class="label">DOB:</span> ${p.date_of_birth ? new Date(p.date_of_birth).toLocaleDateString() : 'N/A'}</p>
            <p><span class="label">PHONE:</span> ${p.phone_number || 'N/A'}</p>
          </div>

          <div class="section critical">
            <p style="font-size: 18px;"><span class="label">BLOOD TYPE:</span> <strong style="font-size: 24px;">${p.blood_type || 'Unknown'}</strong></p>
          </div>

          ${p.cardiac_history ? `
            <div class="section critical">
              <p class="label">⚡ CARDIAC PATIENT - HIGH RISK</p>
              <p>Heart Attacks: ${p.cardiac_history.heart_attacks || 0}</p>
              <p>Stents: ${p.cardiac_history.stents || 0}</p>
              <p>VT Episodes: ${p.cardiac_history.vt_episodes || 'Unknown'}</p>
              ${p.cardiac_history.pacemaker_defib?.has_device ? `
                <p style="margin-top: 10px;"><strong>⚡ HAS CARDIAC DEVICE</strong></p>
                <p>${p.cardiac_history.pacemaker_defib.device_type}</p>
              ` : ''}
            </div>
          ` : ''}

          ${p.allergies && p.allergies.length > 0 ? `
            <div class="section critical">
              <p class="label">⚠️ ALLERGIES:</p>
              <p>${p.allergies.join(', ')}</p>
            </div>
          ` : ''}

          ${offlineData.contacts.length > 0 ? `
            <div class="section">
              <p class="label">📞 EMERGENCY CONTACTS:</p>
              ${offlineData.contacts.map(c => `
                <p>${c.name} (${c.relationship}): ${c.phone_number}</p>
              `).join('')}
            </div>
          ` : ''}

          ${offlineData.medications.length > 0 ? `
            <div class="section">
              <p class="label">💊 CRITICAL MEDICATIONS:</p>
              ${offlineData.medications.map(m => `
                <p>${m.medication_name} - ${m.dosage} (${m.frequency})</p>
              `).join('')}
            </div>
          ` : ''}

          <div class="section">
            <p style="font-size: 12px;">Downloaded: ${new Date().toLocaleString()}</p>
            <p style="font-size: 12px;">Keep this card in your wallet for offline emergencies</p>
          </div>
        </div>
        <script>window.print(); window.onafterprint = () => window.close();</script>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            📵 Offline Emergency Mode
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            Critical medical info that works without internet
          </p>
        </div>

        {/* Connection Status */}
        <Card className={`shadow-lg border-4 ${isOnline ? 'border-green-500 bg-green-50' : 'border-orange-500 bg-orange-50'}`}>
          <CardContent className="p-6 text-center">
            {isOnline ? (
              <>
                <CheckCircle className="w-16 h-16 mx-auto mb-3 text-green-600" />
                <h2 className="text-2xl font-bold text-green-900 mb-2">✓ You're Online</h2>
                <p className="text-green-800">Full app features available</p>
              </>
            ) : (
              <>
                <WifiOff className="w-16 h-16 mx-auto mb-3 text-orange-600" />
                <h2 className="text-2xl font-bold text-orange-900 mb-2">⚠️ You're Offline</h2>
                <p className="text-orange-800">Using saved emergency data</p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Download Section */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="w-5 h-5 text-blue-600" />
              Download Emergency Data
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-white p-4 rounded-lg">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="font-bold text-gray-900 mb-1">Offline Emergency Package</p>
                  <p className="text-sm text-gray-700">
                    Download your critical medical info to use when your phone is dead or has no signal
                  </p>
                </div>
                {offlineData && (
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Downloaded
                  </Badge>
                )}
              </div>

              {lastSync && (
                <p className="text-sm text-gray-600 mb-4">
                  Last synced: {lastSync.toLocaleString()}
                </p>
              )}

              <Button
                onClick={downloadOfflineData}
                disabled={isDownloading}
                className="w-full h-16 text-lg bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isDownloading ? (
                  <>
                    <Download className="w-6 h-6 mr-3 animate-bounce" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download className="w-6 h-6 mr-3" />
                    {offlineData ? 'Update Offline Data' : 'Download Offline Data'}
                  </>
                )}
              </Button>
            </div>

            {offlineData && (
              <Alert className="border-blue-300 bg-blue-50">
                <AlertDescription className="text-blue-900">
                  <strong>✓ Offline data ready!</strong> Your emergency info is saved and can be accessed without internet.
                  A backup file has been downloaded to your device.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Offline Data Preview */}
        {offlineData && (
          <>
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <CardTitle>📦 What's Included Offline</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white p-4 rounded-lg text-center">
                    <User className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                    <p className="font-bold text-gray-900">Medical Profile</p>
                    <Badge variant="outline" className="mt-1">
                      {offlineData.profile ? '1 profile' : 'None'}
                    </Badge>
                  </div>

                  <div className="bg-white p-4 rounded-lg text-center">
                    <Phone className="w-8 h-8 mx-auto mb-2 text-green-600" />
                    <p className="font-bold text-gray-900">Emergency Contacts</p>
                    <Badge variant="outline" className="mt-1">
                      {offlineData.contacts?.length || 0} contacts
                    </Badge>
                  </div>

                  <div className="bg-white p-4 rounded-lg text-center">
                    <Pill className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                    <p className="font-bold text-gray-900">Critical Meds</p>
                    <Badge variant="outline" className="mt-1">
                      {offlineData.medications?.length || 0} medications
                    </Badge>
                  </div>

                  <div className="bg-white p-4 rounded-lg text-center">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-orange-600" />
                    <p className="font-bold text-gray-900">Important Cards</p>
                    <Badge variant="outline" className="mt-1">
                      {offlineData.cards?.length || 0} cards
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-red-600" />
                  Offline Emergency Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  onClick={printOfflineCard}
                  variant="outline"
                  className="w-full h-14 text-lg"
                >
                  <FileText className="w-5 h-5 mr-3" />
                  Print Wallet Card (No Phone Needed)
                </Button>

                <Button
                  onClick={() => window.location.href = 'tel:000'}
                  className="w-full h-14 text-lg soro-btn-emergency text-white"
                >
                  <Phone className="w-5 h-5 mr-3" />
                  Call 000 Emergency
                </Button>

                <div className="bg-white p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-700">
                    <strong>Emergency contacts can call:</strong>
                  </p>
                  {offlineData.contacts.slice(0, 3).map((contact, i) => (
                    <p key={i} className="text-gray-900 font-medium mt-2">
                      {contact.name}: {contact.phone_number}
                    </p>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Info Card */}
        <Card className="soro-card shadow-lg bg-blue-50 border-2 border-blue-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-blue-900 text-lg mb-3">
              📵 Why Offline Mode Matters
            </h3>
            <ul className="space-y-2 text-blue-800">
              <li>• <strong>Dead Phone Battery:</strong> Printed card works when phone is dead</li>
              <li>• <strong>No Signal:</strong> Critical info accessible without internet</li>
              <li>• <strong>Remote Areas:</strong> Emergency data available anywhere</li>
              <li>• <strong>System Failure:</strong> Backup if Soro servers are down</li>
              <li>• <strong>Multiple Formats:</strong> Digital file + printed card for maximum reliability</li>
              <li>• <strong>Always Updated:</strong> Re-download anytime your medical info changes</li>
            </ul>
          </CardContent>
        </Card>

        {/* Usage Instructions */}
        <Card className="soro-card shadow-lg border-2 border-green-300">
          <CardHeader>
            <CardTitle className="text-green-900">✓ How to Use Offline Mode</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="bg-white p-4 rounded-lg">
              <p className="font-bold text-gray-900 mb-2">1️⃣ Download Now (While Online)</p>
              <p className="text-gray-700 text-sm">Click "Download Offline Data" to save your emergency info</p>
            </div>

            <div className="bg-white p-4 rounded-lg">
              <p className="font-bold text-gray-900 mb-2">2️⃣ Print Wallet Card</p>
              <p className="text-gray-700 text-sm">Print and carry in your wallet, car, or home</p>
            </div>

            <div className="bg-white p-4 rounded-lg">
              <p className="font-bold text-gray-900 mb-2">3️⃣ Use When Needed</p>
              <p className="text-gray-700 text-sm">Access critical info even without phone or internet</p>
            </div>

            <div className="bg-white p-4 rounded-lg">
              <p className="font-bold text-gray-900 mb-2">4️⃣ Update Regularly</p>
              <p className="text-gray-700 text-sm">Re-download whenever your medical info changes</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}