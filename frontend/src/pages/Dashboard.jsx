import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Heart, AlertTriangle, Pill, QrCode, Activity, Users, Lock } from "lucide-react";
import { isAfter, addDays } from "date-fns";

import EmergencyPanel from "../components/dashboard/EmergencyPanel";
import ErrorBoundary from "../components/ErrorBoundary";
import EmergencyCacheManager from "../components/emergency/EmergencyCacheManager";
import SoroChat from "../components/dashboard/SoroChat";
import CollapsibleVitals from "../components/dashboard/CollapsibleVitals";
import VitalsChart from "../components/dashboard/VitalsChart";
import NearbyHospitals from "../components/dashboard/NearbyHospitals";
import PreventativeCare from "../components/dashboard/PreventativeCare";
import EmergencyBeacon from "../components/emergency/EmergencyBeacon";
import { useMode } from "@/components/modes/ModeContext";

const API = process.env.REACT_APP_BACKEND_URL;

export default function Dashboard() {
  const navigate = useNavigate();
  const { operatingMode, calculateRisk, currentRisk } = useMode();
  const [profile, setProfile] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [medications, setMedications] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [vitals, setVitals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [emergencyMode, setEmergencyMode] = useState(false);

  // Emergency Beacon state
  const [beaconActive, setBeaconActive] = useState(false);
  const [beaconToken, setBeaconToken] = useState(null);
  const [beaconUrl, setBeaconUrl] = useState(null);
  const [currentBpm, setCurrentBpm] = useState(80);

  useEffect(() => {
    loadDashboardData();
    checkEmergencyStatus();
    const interval = setInterval(checkEmergencyStatus, 15000);
    return () => clearInterval(interval);
  }, []); // eslint-disable-line

  const checkEmergencyStatus = async () => {
    try {
      const res = await fetch(`${API}/api/patient/status`);
      const status = await res.json();
      if (status.level === 'red' && status.emergency_id) {
        // Emergency is active — show beacon if not already showing
        setBeaconActive(true);
        // Get QR token from the active emergency
        const qrRes = await fetch(`${API}/api/emergency-qr/${status.emergency_id}`).catch(() => null);
        // emergency_id is the QR id, not token — fetch from separate endpoint
        const activeQr = await fetch(`${API}/api/entities/emergency_qr?sort=-created_at&limit=1`).then(r => r.json()).catch(() => []);
        if (activeQr[0]?.token) {
          setBeaconToken(activeQr[0].token);
          setBeaconUrl(`/emergency/${activeQr[0].token}`);
        }
      } else {
        setBeaconActive(false);
      }
    } catch (e) { /* silent */ }
  };

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [profileData, contactsData, medsData, appointmentsData, vitalsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.EmergencyContact.list(),
        base44.entities.Medication.list(),
        base44.entities.Appointment.list('-appointment_date'),
        base44.entities.VitalSign.list('-recorded_at', 10)
      ]);

      setProfile(profileData[0] || null);
      setContacts(contactsData);
      setMedications(medsData);
      setAppointments(appointmentsData);
      setVitals(vitalsData);

      // Calculate risk silently
      if (profileData[0]) {
        calculateRisk(profileData[0], vitalsData);
      }
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    }
    setIsLoading(false);
  };

  const getExpiringMedications = () => {
    const thirtyDaysFromNow = addDays(new Date(), 30);
    return medications.filter(med =>
      med.expiration_date && isAfter(new Date(med.expiration_date), new Date()) && isAfter(thirtyDaysFromNow, new Date(med.expiration_date))
    );
  };

  const getUpcomingAppointments = () => {
    const now = new Date();
    return appointments
      .filter(apt => apt.appointment_date && isAfter(new Date(apt.appointment_date), now) && !apt.is_completed)
      .slice(0, 3);
  };

  const handleVoiceEmergency = async (type, command) => {
    try {
      // Send email notification to contacts
      for (const contact of contacts.filter(c => c.is_primary)) {
        await base44.integrations.Core.SendEmail({
          to: contact.email || contact.phone_number + '@sms.gateway',
          subject: '🚨 EMERGENCY ALERT - Soro Medical Core',
          body: `
🚨 EMERGENCY ALERT

${profile?.full_name || 'Medical user'} has activated emergency via voice command: "${command}"

CRITICAL MEDICAL INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Blood Type: ${profile?.blood_type || 'Unknown'}
Allergies: ${profile?.allergies?.join(', ') || 'None listed'}
Medical Conditions: ${profile?.medical_conditions?.join(', ') || 'None listed'}

Emergency Contact: ${contact.name} (${contact.relationship})
Phone: ${contact.phone_number}

Time: ${new Date().toLocaleString()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
IMMEDIATE ACTION REQUIRED
          `
        });
      }

      alert('Emergency alert sent via voice command! Your emergency contacts have been notified.');

    } catch (error) {
      console.error("Error handling voice emergency:", error);
    }
  };

  const handleConnectionLost = async (data) => {
    console.log('Connection lost - emergency data:', data);
  };

  const handleBatteryEmergency = async (data) => {
    console.log('Battery critical emergency triggered:', data);
  };

  const handleRookEmergency = async (data) => {
    console.log('Rook auto-trigger emergency:', data);
  };

  const handleFallDetected = async (data) => {
    console.log('Fall detected:', data);
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        {[1,2,3].map(i => (
          <div key={i} className="h-24 rounded-2xl animate-pulse" style={{background:'rgba(255,255,255,0.05)'}} />
        ))}
      </div>
    );
  }

  // Live BPM from latest vital
  const latestBpm = vitals[0]?.heart_rate ? parseInt(vitals[0].heart_rate) : currentBpm;

  return (
    <div className="p-4 pb-8" style={{backgroundColor: 'rgb(10, 14, 39)'}}>
      {/* Emergency Beacon — takes over the screen when emergency is active */}
      {beaconActive && (
        <EmergencyBeacon
          qrToken={beaconToken}
          qrUrl={beaconUrl}
          bpm={latestBpm}
          photoUrl={profile?.photo_url || null}
          onDismiss={() => setBeaconActive(false)}
        />
      )}

      {/* Background Protection Systems */}
      <EmergencyCacheManager />
      
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Mode Indicator */}
        {currentRisk && currentRisk.score >= 0.6 && operatingMode === 'wellness' && (
          <Alert className="border-orange-500/40 rounded-2xl" style={{background:'rgba(251,146,60,0.08)'}}>
            <AlertTriangle className="w-5 h-5 text-orange-400" />
            <AlertDescription>
              <p className="font-semibold text-orange-300 mb-1">Advanced Monitoring Recommended</p>
              <p className="text-sm text-gray-400 mb-3">{currentRisk.recommendation?.message}</p>
              <Button 
                onClick={() => navigate(createPageUrl('ModeSettings'))}
                size="sm"
                style={{background:'rgb(212,175,55)', color:'rgb(10,14,39)', fontWeight:700}}
              >
                View Risk Assessment
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* NEW USER ONBOARDING — prominent scan banner if no profile */}
        {!profile && (
          <div
            className="rounded-2xl p-5 text-center space-y-3"
            style={{ background: 'rgba(197,158,80,0.12)', border: '2px solid rgba(197,158,80,0.5)' }}
          >
            <div className="text-4xl">📷</div>
            <h2 className="text-xl font-bold" style={{ color: 'rgb(197,158,80)' }}>Set Up In 2 Minutes — No Typing!</h2>
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '1rem', lineHeight: '1.7', fontWeight: 300, letterSpacing: '0.02em', fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
              Just take photos of your <strong style={{color:'white', fontWeight:500}}>Medicare card, pension card, Webster pack & prescriptions</strong> — we fill everything in automatically.
            </p>
            <Button
              onClick={() => navigate(createPageUrl('ImportWizard'))}
              className="w-full text-lg font-bold py-6 rounded-xl"
              style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)' }}
            >
              📸 Scan My Cards Now
            </Button>
            <p className="text-xs text-gray-500">Medicare • Pension Card • Webster Pack • Prescriptions • Driver's Licence</p>
          </div>
        )}

        {/* SORO Chat — Nelson & Poohbah tabs admin only */}
        <ErrorBoundary>
          <SoroChat vitals={vitals} profile={profile} adminMode={localStorage.getItem('soro-role') === 'admin'} />
        </ErrorBoundary>

        {/* Health Readings */}
        <CollapsibleVitals vitals={vitals} emergencyMode={emergencyMode} />

        {/* Health Trend Chart */}
        <VitalsChart />

        {/* Preventative Care — early trend warnings */}
        <ErrorBoundary>
          <PreventativeCare />
        </ErrorBoundary>

        {/* Emergency Panel with QR */}
        <ErrorBoundary>
          <EmergencyPanel profile={profile} contacts={contacts} />
        </ErrorBoundary>

        {/* Nearby Hospitals with wait times */}
        <ErrorBoundary>
          <NearbyHospitals />
        </ErrorBoundary>

        {/* Quick Access Tools */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Medications', icon: Pill, page: 'Medications', color: 'rgba(139,92,246,0.15)', border: 'rgba(139,92,246,0.4)' },
            { label: 'Emergency QR', icon: QrCode, page: 'EmergencyQRView', color: 'rgba(220,38,38,0.12)', border: 'rgba(220,38,38,0.4)' },
            { label: 'Secure Vault', icon: Lock, page: 'SecureVault', color: 'rgba(212,175,55,0.12)', border: 'rgba(212,175,55,0.4)' },
            { label: 'Family', icon: Users, page: 'FamilyDataHub', color: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.35)' },
          ].map(({ label, icon: Icon, page, color, border }) => (
            <button
              key={page}
              onClick={() => navigate(createPageUrl(page))}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl transition-all active:scale-95"
              style={{ height: '80px', background: color, border: `1.5px solid ${border}` }}
            >
              <Icon className="w-6 h-6" style={{color:'white'}} />
              <span className="text-xs font-medium text-white">{label}</span>
            </button>
          ))}
        </div>

        {/* Test Emergency Beacon — for setup and testing only */}
        <div className="rounded-2xl p-4" style={{ background: 'rgba(220,38,38,0.06)', border: '1px solid rgba(220,38,38,0.2)' }}>
          <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'rgba(220,38,38,0.6)' }}>
            Emergency Beacon Test
          </p>
          <p className="text-xs mb-3" style={{ color: 'rgba(255,255,255,0.35)' }}>
            Tests the screen takeover and heartbeat audio. In a real emergency this activates automatically.
          </p>
          <button
            onClick={async () => {
              // Generate a test QR and show beacon
              try {
                const res = await fetch(`${API}/api/emergency-qr/generate`, { method: 'POST' });
                const qr = await res.json();
                setBeaconToken(qr.token);
                setBeaconUrl(`/emergency/${qr.token}`);
                setBeaconActive(true);
              } catch (e) {
                // Show beacon without QR if backend unavailable
                setBeaconActive(true);
              }
            }}
            className="rounded-xl px-4 py-2 text-sm font-bold"
            style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', color: 'rgb(252,165,165)' }}
          >
            Test Emergency Beacon
          </button>
        </div>
      </div>
    </div>
  );
}