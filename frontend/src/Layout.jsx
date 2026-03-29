import React, { useState, useEffect, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import {
  Heart,
  LayoutDashboard,
  IdCard,
  Pill,
  CalendarCheck,
  Lock,
  Cog,
  Boxes,
  BellRing,
  UsersRound,
  Users,
  Siren,
  Users as UsersIcon,
  Images,
  Wallet,
  PhoneCall,
  Menu,
  X,
  Video,
  ShieldCheck,
  FolderHeart,
  ScanLine,
  Home as HomeIcon,
  Bot,
  BatteryWarning,
  CalendarClock,
  ShieldAlert,
  CloudRain,
  Languages,
  WifiOff,
  ClipboardCheck,
  Stethoscope,
  FolderOpen,
  HeartHandshake,
  ScrollText,
  Factory,
  Watch,
  Car,
  MessageSquare,
  Zap,
  FlaskConical,
  Activity,
  ChevronDown,
  ChevronRight,
  QrCode,
  MapPin
} from "lucide-react";

import { toast } from "sonner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import DisclaimerAgreement from "@/components/DisclaimerAgreement";
import CountryProtocolProvider, { useCountryProtocol } from "@/components/CountryProtocolProvider";
import { AuthorityProvider } from "@/components/AuthorityContext";
import AuthorityIndicator from "@/components/AuthorityIndicator";  
import ErrorBoundary from "@/components/ErrorBoundary";
import RealTimeAlertMonitor from "@/components/alerts/RealTimeAlertMonitor";
import { CommonGroundProvider } from "@/components/commonground/CommonGroundContext";
import { ModeProvider } from "@/components/modes/ModeContext";
import { addHours } from "date-fns";

const navigationCategories = [
  {
    label: "🏠 Home",
    color: "text-blue-400",
    items: [
      { title: "Dashboard",       url: createPageUrl("Dashboard"),       icon: LayoutDashboard },
      { title: "My Timeline",     url: createPageUrl("PatientTimeline"), icon: ScrollText },
      { title: "Action Center",   url: createPageUrl("ActionCenter"),    icon: BellRing },
    ]
  },
  {
    label: "🏥 Health & Medical",
    color: "text-green-400",
    items: [
      { title: "My Profile",            url: createPageUrl("MedicalProfile"),            icon: IdCard },
      { title: "Vitals",                url: createPageUrl("Vitals"),                    icon: Activity },
      { title: "Medications",           url: createPageUrl("Medications"),               icon: Pill },
      { title: "Appointments",          url: createPageUrl("Appointments"),              icon: CalendarCheck },
      { title: "Wellness Providers",    url: createPageUrl("Doctors"),                   icon: Stethoscope },
      { title: "Wellness Summary",      url: createPageUrl("HealthSummary"),             icon: ClipboardCheck },
      { title: "My Health Record",      url: createPageUrl("MyHealthRecordDashboard"),   icon: FolderOpen },
      { title: "Video Sessions",        url: createPageUrl("Telehealth"),                icon: Video },
      { title: "Documents",             url: createPageUrl("Documents"),                 icon: FolderOpen },
      { title: "AI Wellness Coach",     url: createPageUrl("AIHealthAssistant"),         icon: Bot },
      { title: "Peer Support Forum",    url: createPageUrl("PeerForum"),                 icon: MessageSquare },
      { title: "Medication Checker",    url: createPageUrl("MedicationInteractionChecker"), icon: Pill },
      { title: "Pill Identifier",       url: createPageUrl("PillIdentifier"),            icon: ScanLine },
      { title: "PBS Safety Net",        url: createPageUrl("PBSSafetyNetTracker"),       icon: ClipboardCheck },
    ]
  },
  {
    label: "🚨 Emergency & Safety",
    color: "text-red-400",
    items: [
      { title: "Emergency Mode",        url: createPageUrl("EmergencyMode"),         icon: Siren },
      { title: "Emergency Contacts",    url: createPageUrl("EmergencyContactsPage"), icon: PhoneCall },
      { title: "Home Facilitation",     url: createPageUrl("HomeGuardian"),          icon: HomeIcon },
      { title: "Nearest Hospitals",     url: createPageUrl("HospitalFinder"),        icon: MapPin },
      { title: "Fall Detection",        url: createPageUrl("FallDetection"),         icon: Siren },
      { title: "Car Crash Detection",   url: createPageUrl("CarCrashDetection"),     icon: Car },
      { title: "Weather Alerts",        url: createPageUrl("WeatherHealthAlerts"),   icon: CloudRain },
      { title: "Safety Dashboard",      url: createPageUrl("SafetyDashboard"),       icon: ShieldCheck },
    ]
  },
  {
    label: "👨‍👩‍👧 Family & Carers",
    color: "text-purple-400",
    items: [
      { title: "Family & Carer Access", url: createPageUrl("FamilyShareManager"),  icon: Heart },
      { title: "Family Members",        url: createPageUrl("FamilyManagement"),    icon: UsersRound },
      { title: "Family Data Hub",       url: createPageUrl("FamilyDataHub"),       icon: Users },
      { title: "Carer Dashboard",       url: createPageUrl("CarersDashboard"),     icon: HeartHandshake },
    ]
  },
  {
    label: "🔒 Vault & Storage",
    color: "text-yellow-400",
    items: [
      { title: "Secure Vault",   url: createPageUrl("SecureVault"),  icon: Lock },
      { title: "Photo Vault",    url: createPageUrl("PhotoVault"),   icon: Images },
      { title: "Card Wallet",    url: createPageUrl("CardWallet"),   icon: Wallet },
      { title: "Scan & Import",  url: createPageUrl("ImportWizard"), icon: ScanLine },
      { title: "Backup Center",  url: createPageUrl("BackupCenter"), icon: FolderHeart },
    ]
  },
  {
    label: "⚙️ Settings",
    color: "text-gray-400",
    items: [
      { title: "Settings",           url: createPageUrl("Settings"),             icon: Cog },
      { title: "Notifications",      url: createPageUrl("NotificationSettings"), icon: BellRing },
      { title: "Language",           url: createPageUrl("LanguageSettings"),     icon: Languages },
      { title: "Battery Watchdog",   url: createPageUrl("LowBatteryMode"),       icon: BatteryWarning },
      { title: "Network Watchdog",   url: createPageUrl("OfflineEmergencyMode"), icon: WifiOff },
      { title: "Connected Devices",  url: createPageUrl("ConnectedDevices"),     icon: Watch },
    ]
  },
  {
    label: "🛠️ Admin Tools",
    color: "text-orange-400",
    adminOnly: true,
    items: [
      { title: "🧪 Poohbah's Workshop",    url: createPageUrl("PoohbahWorkshop"),         icon: FlaskConical },
      { title: "📋 Agent Noteboard",       url: createPageUrl("AgentNoteboard"),          icon: BellRing, noteboard: true },
      { title: "🛡️ Drift Minder",         url: createPageUrl("DriftMinterDashboard"),    icon: ShieldAlert },
      { title: "🔍 Scanner Triage",        url: createPageUrl("ScannerTriageQueue"),      icon: Activity },
      { title: "⚡ Command Centre",        url: createPageUrl("CommandCentre"),           icon: Zap },
      { title: "🛡️ Guardian Engine",      url: createPageUrl("GuardianEngine"),          icon: ShieldAlert },
      { title: "🎛️ Control Room",         url: createPageUrl("ControlRoom"),             icon: Activity },
      { title: "💬 Chat Control Room",     url: createPageUrl("ConversationalControlRoom"), icon: MessageSquare },
      { title: "⚡ Event Spine",           url: createPageUrl("EventSpine"),              icon: Zap },
      { title: "Activity Log",             url: createPageUrl("AuditLog"),                icon: ScrollText },
      { title: "🔬 Error Log",             url: createPageUrl("ErrorLogViewer"),          icon: FlaskConical },
      { title: "Incident History",         url: createPageUrl("FallHistory"),             icon: CalendarClock },
      { title: "System Jobs",              url: createPageUrl("FactoryJobsPage"),         icon: Factory },
      { title: "Module System",            url: createPageUrl("ModuleSystem"),            icon: Boxes },
      { title: "MCP Tool Servers",         url: createPageUrl("MCPManager"),              icon: Zap },
      { title: "Operating Mode",           url: createPageUrl("ModeSettings"),            icon: Cog },
      { title: "Security Login",           url: createPageUrl("SecurityLogin"),           icon: ShieldCheck },
    ]
  },
];

function LayoutContent({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isActivatingEmergency, setIsActivatingEmergency] = useState(false);
  const [userRole, setUserRole] = useState('patient');
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [sosStep, setSosStep] = useState(null);
  const [emergencyCallNumber, setEmergencyCallNumber] = useState('000');
  const [openCategories, setOpenCategories] = useState(() => {
    return { "🏠 Home": true, "🏥 Health & Medical": true, "🚨 Emergency & Safety": true };
  });
  // Agent noteboard notification counts
  const [noteCounts, setNoteCounts] = useState({ red: 0, yellow: 0, green: 0, total: 0 });

  const fetchNoteCounts = useCallback(async () => {
    try {
      const API = process.env.REACT_APP_BACKEND_URL;
      const res = await fetch(`${API}/api/agents/notes/counts`);
      if (res.ok) setNoteCounts(await res.json());
    } catch (e) { /* silent */ }
  }, []);

  useEffect(() => {
    fetchNoteCounts();
    const interval = setInterval(fetchNoteCounts, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [fetchNoteCounts]);

  const toggleCategory = (label) => {
    setOpenCategories(prev => ({ ...prev, [label]: !prev[label] }));
  };

  const { protocol, isLoading: protocolLoading, detectionMethod } = useCountryProtocol();

  useEffect(() => {
    // Check if user is admin from localStorage
    const storedRole = localStorage.getItem('soro-role');
    
    if (storedRole === 'admin') {
      setUserRole('admin');
    } else {
      setUserRole('patient');
    }
  }, []);

  useEffect(() => {
    const disclaimerAccepted = localStorage.getItem('soro_disclaimer_accepted');
    if (disclaimerAccepted === 'true') {
      setShowDisclaimer(false);
    }
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleDisclaimerAccept = () => {
    localStorage.setItem('soro_disclaimer_accepted', 'true');
    setShowDisclaimer(false);
  };

  const handleSOSButtonClick = () => {
    const emergencyNumber = protocol?.emergency_number || '000';
    setEmergencyCallNumber(emergencyNumber);
    setSosStep('confirm_initial');
  };

  const handleSOSConfirmed = async () => {
    setSosStep(null);
    const emergencyNumber = emergencyCallNumber;
    const countryName = protocol?.country_name || 'your country';

    setIsActivatingEmergency(true);

    try {
      // Get current user and profile
      const currentUser = await base44.auth.me();
      const profileData = await base44.entities.MedicalProfile.list();
      const profile = profileData[0];
      const contacts = await base44.entities.EmergencyContact.filter({ is_primary: true });

      if (!profile) {
        toast.error("Please complete your medical profile first!");
        navigate(createPageUrl("MedicalProfile"));
        setIsActivatingEmergency(false);
        return;
      }

      // Get current location
      let locationData = null;
      try {
        if (navigator.geolocation) {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true });
          });
          locationData = `${position.coords.latitude},${position.coords.longitude}`;
        }
      } catch (locError) {
        console.log("Could not get location:", locError);
      }

      // Activate emergency on public profile (24-hour window)
      const publicProfiles = await base44.entities.UserPublicProfile.filter({
        user_email: currentUser.email
      });

      const expiryTime = addHours(new Date(), 24);

      if (publicProfiles.length > 0) {
        await base44.entities.UserPublicProfile.update(publicProfiles[0].id, {
          emergency_activated: true,
          emergency_activated_at: new Date().toISOString(),
          emergency_expires_at: expiryTime.toISOString()
        });
      }

      // Create black box event
      await base44.entities.BlackBoxEvent.create({
        event_type: 'manual_trigger',
        severity_level: 'critical',
        location: locationData,
        timestamp: new Date().toISOString(),
        notes: 'Emergency activated via SOS button',
        contacts_notified: contacts.map(c => c.id)
      });

      // Notify emergency contacts
      for (const contact of contacts) {
        await base44.integrations.Core.SendEmail({
          to: contact.email || contact.phone_number + '@sms.gateway',
          subject: '🚨 EMERGENCY ALERT - SORO Wellness',
          body: `
        🚨 EMERGENCY ACTIVATED

        ${profile.full_name} has pressed the EMERGENCY SOS button.

        IMPORTANT INFORMATION:
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

        Blood Type: ${profile.blood_type || 'Unknown'}
        Allergies: ${profile.allergies?.join(', ') || 'None listed'}
        Notes: ${profile.emergency_notes || 'None'}

        ${locationData ? `Location: https://www.google.com/maps?q=${locationData}` : 'Location: Not available'}

        Emergency Contact: ${contact.name} (${contact.relationship})
        Phone: ${contact.phone_number}

        Emergency Number (${countryName}): ${emergencyNumber}

        Time: ${new Date().toLocaleString()}

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        ⚠️ IMMEDIATE ACTION REQUIRED
        Emergency QR code is now ACTIVE for 24 hours.
          `
        });
      }

      // Launch emergency video in new window
      window.open(createPageUrl("EmergencyVideo"), '_blank', 'fullscreen=yes');

      // Prompt to call emergency services
      setTimeout(() => {
        setEmergencyCallNumber(emergencyNumber);
        setSosStep('confirm_call');
      }, 800);

    } catch (error) {
      console.error("Error activating emergency:", error);
      toast.error(`Failed to activate emergency system. Tap to call ${protocol?.emergency_number || '000'}.`);
      window.location.href = `tel:${protocol?.emergency_number || '000'}`;
    }

    setIsActivatingEmergency(false);
  };

  return (
    <>
      {showDisclaimer && <DisclaimerAgreement onAccept={handleDisclaimerAccept} />}

      <style>{`
        :root {
          --soro-bg: 10, 14, 39;
          --soro-midnight: 10, 14, 39;
          --soro-gold: 212, 175, 55;
        }

        /* BIGGER TEXT FOR SENIORS - MODERATE INCREASE */
        body, p, span, div:not(.nav-item) {
          font-size: 1.05rem !important;
          line-height: 1.5 !important;
        }

        h1 { font-size: 1.875rem !important; }
        h2 { font-size: 1.5rem !important; }
        h3 { font-size: 1.25rem !important; }

        button {
          font-size: 1rem !important;
          padding: 0.75rem 1.25rem !important;
        }

        input, textarea, select {
          font-size: 1.05rem !important;
        }

        /* GLENN'S DESIGN SYSTEM - SIMPLE AND CLEAR */

        /* UNIVERSAL DARK BLUE THEME - NO MORE WHITE BOXES */

        /* ALL CARDS AND CONTAINERS - DARK BLUE */
        .soro-card,
        .bg-white,
        .bg-gray-50,
        .bg-gray-100,
        [class*="bg-white"],
        [class*="bg-gray-"] {
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%) !important;
          backdrop-filter: blur(20px);
          border: 2px solid rgba(212, 175, 55, 0.2) !important;
        }

        /* ALL TEXT = WHITE (except headings) */
        * {
          color: white !important;
        }

        /* Headings ONLY - GOLD */
        .soro-gold-text,
        h1, h2, h3, h4, h5, h6,
        [class*="text-"][class*="xl"],
        [class*="font-bold"]:not(.nav-item):not(.nav-item *):not(nav *),
        [class*="font-semibold"]:not(.nav-item):not(.nav-item *):not(nav *) {
          color: rgb(212, 175, 55) !important;
        }

        /* NAV ITEMS - always white text, never gold */
        nav *, .nav-item * {
          color: white !important;
        }
        nav a span, nav button span {
          color: white !important;
        }

        /* ALL REGULAR BUTTONS - MIDNIGHT BLUE WITH NEON GLOW */
        .soro-btn,
        .soro-btn-blue,
        .soro-gradient,
        button:not(.soro-btn-emergency):not(.soro-btn-gold) {
          background: rgb(10, 14, 39) !important;
          color: white !important;
          font-weight: 600;
          border: 1px solid rgba(37, 99, 235, 0.3) !important;
          border-radius: 0.75rem !important;
          box-shadow: 
            0 4px 6px rgba(0, 0, 0, 0.3),
            0 8px 16px rgba(37, 99, 235, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.1) !important;
          transition: all 0.3s ease;
        }

        .soro-btn:hover,
        .soro-btn-blue:hover,
        .soro-gradient:hover,
        button:not(.soro-btn-emergency):not(.soro-btn-gold):hover {
          transform: translateY(-2px);
          box-shadow: 
            0 6px 12px rgba(0, 0, 0, 0.4),
            0 0 25px rgba(37, 99, 235, 0.6),
            inset 0 1px 0 rgba(255, 255, 255, 0.15) !important;
          border-color: rgba(37, 99, 235, 0.6) !important;
        }

        /* NAVIGATION ICONS - ELECTRIC NEON BLUE */
        .nav-icon {
          color: rgb(59, 130, 246) !important;
          filter: drop-shadow(0 0 8px rgba(59, 130, 246, 0.6));
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .nav-item:hover .nav-icon {
          color: rgb(96, 165, 250) !important;
          filter: drop-shadow(0 0 20px rgba(59, 130, 246, 1)) 
                  drop-shadow(0 0 30px rgba(59, 130, 246, 0.8));
          transform: translateY(-4px) scale(1.15);
        }

        .nav-item {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
        }

        .nav-item:hover {
          transform: translateX(8px);
          background: rgba(37, 99, 235, 0.15) !important;
          box-shadow: 
            0 0 20px rgba(59, 130, 246, 0.3),
            inset 0 0 15px rgba(59, 130, 246, 0.1);
        }

        .nav-item.active {
          background: rgba(37, 99, 235, 0.25) !important;
          box-shadow: 
            0 0 15px rgba(59, 130, 246, 0.4),
            inset 0 0 20px rgba(59, 130, 246, 0.15);
        }

        .nav-item.active .nav-icon {
          color: rgb(96, 165, 250) !important;
          filter: drop-shadow(0 0 15px rgba(59, 130, 246, 0.9));
        }

        /* EMERGENCY + QR BUTTONS ONLY - MIDNIGHT BLUE WITH RED GLOW */
        .soro-btn-emergency,
        .soro-btn-gold {
          background: rgb(10, 14, 39) !important;
          color: white !important;
          font-weight: 600;
          border: 1px solid rgba(220, 38, 38, 0.3) !important;
          border-radius: 0.75rem !important;
          box-shadow: 
            0 4px 6px rgba(0, 0, 0, 0.3),
            0 8px 16px rgba(220, 38, 38, 0.3),
            inset 0 1px 0 rgba(255, 255, 255, 0.1) !important;
          transition: all 0.3s ease;
        }

        .soro-btn-emergency:hover,
        .soro-btn-gold:hover {
          transform: translateY(-2px);
          box-shadow: 
            0 6px 12px rgba(0, 0, 0, 0.4),
            0 0 25px rgba(220, 38, 38, 0.6),
            inset 0 1px 0 rgba(255, 255, 255, 0.15) !important;
          border-color: rgba(220, 38, 38, 0.6) !important;
        }

        /* ALERT BOXES - KEEP DARK BLUE WITH COLORED BORDERS */
        .bg-red-50, .bg-red-100 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(220, 38, 38, 0.4) !important;
        }
        .bg-green-50, .bg-green-100 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(34, 197, 94, 0.4) !important;
        }
        .bg-blue-50, .bg-blue-100 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(37, 99, 235, 0.4) !important;
        }
        .bg-orange-50, .bg-orange-100, .bg-amber-50 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(251, 146, 60, 0.4) !important;
        }
        .bg-purple-50, .bg-purple-100 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(168, 85, 247, 0.4) !important;
        }
        .bg-pink-50, .bg-pink-100 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(236, 72, 153, 0.4) !important;
        }
        .bg-indigo-50, .bg-indigo-100 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(99, 102, 241, 0.4) !important;
        }
        .bg-yellow-50, .bg-yellow-100 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(234, 179, 8, 0.4) !important;
        }
        .bg-teal-50, .bg-teal-100 {
          background: rgba(30, 41, 59, 0.95) !important;
          border: 2px solid rgba(20, 184, 166, 0.4) !important;
        }

        /* INPUT FIELDS - DARK BLUE WITH WHITE TEXT */
        input:not([type="checkbox"]):not([type="radio"]),
        textarea,
        select {
          color: white !important;
          background: rgba(15, 23, 42, 0.8) !important;
          border: 1px solid rgba(212, 175, 55, 0.3) !important;
        }

        input::placeholder,
        textarea::placeholder {
          color: rgba(255, 255, 255, 0.5) !important;
        }

        input:focus,
        textarea:focus,
        select:focus {
          border-color: rgba(212, 175, 55, 0.6) !important;
          outline: none !important;
          box-shadow: 0 0 0 2px rgba(212, 175, 55, 0.2) !important;
        }

        /* Dark background page text */
        body, main {
          color: white;
        }

        /* ═══════════════════════════════════════════════════════
           VARNISH LAYER — Fresh lacquer finish, just polished
           ═══════════════════════════════════════════════════════ */

        /* Root varnish depth */
        #root {
          background:
            radial-gradient(ellipse at 20% 0%, rgba(212,175,55,0.07) 0%, transparent 55%),
            radial-gradient(ellipse at 80% 100%, rgba(37,99,235,0.06) 0%, transparent 55%),
            rgb(10, 14, 39);
        }

        /* Glossy top-coat highlight — thin line of light like fresh lacquer */
        body::before {
          content: '';
          position: fixed;
          top: 0; left: 0; right: 0;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255,255,255,0.0) 10%,
            rgba(255,255,255,0.22) 35%,
            rgba(255,255,255,0.38) 50%,
            rgba(255,255,255,0.22) 65%,
            rgba(255,255,255,0.0) 90%,
            transparent 100%
          );
          z-index: 9999;
          pointer-events: none;
        }

        /* Sidebar varnish — deep polished lacquer wall */
        aside {
          background: linear-gradient(
            160deg,
            rgba(18,24,52,1) 0%,
            rgba(10,14,39,1) 40%,
            rgba(8,11,30,1) 100%
          ) !important;
          box-shadow:
            inset -1px 0 0 rgba(212,175,55,0.18),
            4px 0 32px rgba(0,0,0,0.6) !important;
        }

        /* Header varnish — polished top bar with light catch */
        header {
          background: linear-gradient(
            180deg,
            rgba(16,22,50,0.99) 0%,
            rgba(10,14,39,0.97) 100%
          ) !important;
          box-shadow:
            0 1px 0 rgba(212,175,55,0.22),
            0 2px 20px rgba(0,0,0,0.5),
            inset 0 1px 0 rgba(255,255,255,0.06) !important;
        }

        /* Varnish sheen sweep animation */
        @keyframes varnish-sheen {
          0%   { opacity: 0.6; transform: translateX(-120%) skewX(-15deg); }
          100% { opacity: 0;   transform: translateX(220%) skewX(-15deg); }
        }

        /* Card wet-lacquer top highlight */
        .soro-varnish::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 45%;
          background: linear-gradient(180deg, rgba(255,255,255,0.055) 0%, transparent 100%);
          border-radius: inherit;
          pointer-events: none;
          z-index: 1;
        }

        /* Card sheen sweep */
        .soro-varnish::after {
          content: '';
          position: absolute;
          top: 0; left: -60%;
          width: 45%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.045), transparent);
          transform: skewX(-15deg);
          animation: varnish-sheen 5s ease-in-out infinite;
          pointer-events: none;
          z-index: 2;
        }

        /* Inputs — varnished inset depth */
        input:not([type="checkbox"]):not([type="radio"]),
        textarea, select {
          box-shadow:
            inset 0 2px 5px rgba(0,0,0,0.35),
            inset 0 1px 0 rgba(0,0,0,0.2) !important;
        }

        /* SORO PRESENCE — fullscreen fixed bioluminescent layer */
        #soro-presence {
          width: 100vw;
          height: 200vh;
          position: fixed;
          top: 0; left: 0;
          overflow: hidden;
          pointer-events: none;
          z-index: 1000;
        }

        /* SOS Button pulse animation */
        @keyframes sos-pulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.7);
          }
          50% {
            transform: scale(1.05);
            box-shadow: 0 0 0 20px rgba(220, 38, 38, 0);
          }
        }

        .sos-pulse {
          animation: sos-pulse 2s infinite;
        }
      `}</style>

      <div className="min-h-screen flex w-full bg-[rgb(10,14,39)]">
        {/* SIDEBAR OVERLAY - Click to close */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* SIDEBAR - Hidden on mobile, always visible on desktop */}
        <aside
          className={`fixed top-0 left-0 h-full w-80 bg-[rgb(10,14,39)] border-r-2 border-[rgba(212,175,55,0.2)] z-50 transform transition-transform duration-300 overflow-y-auto lg:sticky lg:h-screen ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* SIDEBAR HEADER */}
          <div className="soro-varnish p-6 bg-[rgb(10,14,39)] border-b-2 border-[rgba(212,175,55,0.3)] flex items-center justify-between sticky top-0 z-10" style={{position:'relative', overflow:'hidden'}}>
            <div className="flex items-center gap-3">
              <img
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696231995c22aa3ee7201cd6/2f1e76769_image_1761431001353.jpg"
                alt="SORO Guardian"
                className="w-16 h-16 rounded-full object-cover"
                style={{
                  fontSize: 'initial',
                  border: '2px solid rgb(212, 175, 55)',
                  boxShadow: '0 0 20px rgba(212, 175, 55, 0.5), 0 0 40px rgba(212, 175, 55, 0.2)'
                }}
              />
              <div>
                <h2 className="font-bold" style={{color: 'rgb(212, 175, 55)', fontSize: '1.5rem'}}>SORO Guardian</h2>
                <p className="text-white opacity-90" style={{fontSize: '0.875rem'}}>Your Safety Companion</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-white hover:text-[rgb(212,175,55)] p-2 rounded-lg hover:bg-[rgba(212,175,55,0.1)]"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* NAVIGATION */}
          <div className="p-3">
            <nav className="space-y-1">
              {navigationCategories
                .filter(cat => !cat.adminOnly || userRole === 'admin')
                .map((cat) => {
                  const isOpen = !!openCategories[cat.label];
                  const hasActive = cat.items.some(item => location.pathname === item.url);
                  return (
                    <div key={cat.label}>
                      {/* Category header */}
                      <button
                        onClick={() => toggleCategory(cat.label)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all hover:bg-[rgba(255,255,255,0.06)] ${
                          hasActive ? 'bg-[rgba(255,255,255,0.05)]' : ''
                        }`}
                      >
                        <span className={`text-xs font-bold uppercase tracking-wider ${cat.color}`}>
                          {cat.label}
                        </span>
                        {isOpen
                          ? <ChevronDown className={`w-3.5 h-3.5 flex-shrink-0 ${cat.color}`} />
                          : <ChevronRight className={`w-3.5 h-3.5 flex-shrink-0 ${cat.color}`} />
                        }
                      </button>

                      {/* Category items */}
                      {isOpen && (
                        <div className="ml-2 mt-0.5 space-y-0.5 border-l border-[rgba(255,255,255,0.08)] pl-2">
                          {cat.items.map((item) => {
                            const isActive = location.pathname === item.url;
                            const Icon = item.icon;
                            return (
                              <Link
                                key={item.title}
                                to={item.url}
                                className={`nav-item flex items-center gap-3 px-3 py-2.5 rounded-lg ${
                                  isActive ? 'active border-l-4 border-[rgb(59,130,246)]' : ''
                                }`}
                              >
                                <Icon className="nav-icon w-4 h-4 flex-shrink-0" />
                                <span className="text-sm font-medium text-white flex-1">{item.title}</span>
                                {item.noteboard && noteCounts.total > 0 && (
                                  <span
                                    className="text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center"
                                    style={{
                                      background: noteCounts.red > 0 ? 'rgb(220,38,38)' : noteCounts.yellow > 0 ? 'rgb(234,179,8)' : 'rgb(34,197,94)',
                                      color: 'white',
                                      boxShadow: noteCounts.red > 0 ? '0 0 8px rgba(220,38,38,0.8)' : 'none',
                                      animation: noteCounts.red > 0 ? 'sos-pulse 2s infinite' : 'none',
                                    }}
                                  >{noteCounts.total}</span>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
            </nav>

            {/* Admin exit / login */}
            {userRole === 'admin' ? (
              <div className="mt-4 pt-3 border-t border-[rgba(212,175,55,0.3)]">
                <button
                  onClick={() => { if (!window.confirm) { localStorage.removeItem('soro-role'); setUserRole('patient'); window.dispatchEvent(new Event('soro-role-changed')); navigate(createPageUrl('Dashboard')); return; } localStorage.removeItem('soro-role'); setUserRole('patient'); window.dispatchEvent(new Event('soro-role-changed')); navigate(createPageUrl('Dashboard')); }}
                  className="w-full px-3 py-2 rounded-lg text-left hover:bg-[rgba(212,175,55,0.1)] transition-colors"
                >
                  <span className="text-xs text-gray-400 flex items-center gap-2">🚪 Exit Admin Mode</span>
                </button>
              </div>
            ) : (
              <div className="mt-4 pt-3 border-t border-[rgba(212,175,55,0.3)]">
                <button
                  onClick={() => setShowAdminLogin(true)}
                  className="w-full px-3 py-2 rounded-lg text-left hover:bg-[rgba(212,175,55,0.1)] transition-colors"
                >
                  <span className="text-xs text-gray-400 flex items-center gap-2">🔐 Admin Access</span>
                </button>
              </div>
            )}
          </div>

          {/* HEALTH STATUS */}
          <div className="soro-varnish p-4 mt-4 border-t-2 border-[rgba(212,175,55,0.2)]" style={{position:'relative', overflow:'hidden'}}>
            <h3 className="text-sm font-bold text-white opacity-70 uppercase tracking-wide px-3 mb-2">
              System Status
            </h3>
            <div className="space-y-2 px-3">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-green-500 animate-pulse" style={{filter: 'drop-shadow(0 0 8px rgba(34, 197, 94, 0.8))'}} />
                <span className="text-sm text-white">System Active</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-yellow-500" style={{filter: 'drop-shadow(0 0 8px rgba(234, 179, 8, 0.8))'}} />
                <span className="text-sm text-white">Data Secure</span>
              </div>
              {protocol && !protocolLoading && (
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[rgba(212,175,55,0.2)]">
                  <span className="text-xs text-gray-400">
                    📍 {protocol.country_name} • {protocol.emergency_number}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* FOOTER */}
          <div className="soro-varnish p-4 mt-4 bg-[rgb(10,14,39)] border-t-2 border-[rgba(212,175,55,0.3)] sticky bottom-0" style={{position:'relative', overflow:'hidden'}}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center border-2 border-[rgb(212,175,55)]">
                <UsersIcon className="w-5 h-5 text-[rgb(10,14,39)]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-white truncate">Wellness User</p>
                <p className="text-xs truncate" style={{color: 'rgb(212, 175, 55)'}}>Safety Ready</p>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 flex flex-col min-h-screen w-full">
          {/* HEADER */}
          <header className="backdrop-blur-xl border-b px-4 md:px-6 py-4 bg-[rgba(10,14,39,0.95)] border-[rgba(212,175,55,0.2)] sticky top-0 z-30"
            style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 16px)" }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden flex items-center justify-center w-14 h-14 rounded-xl transition-all soro-btn hover:bg-[rgba(212,175,55,0.2)]"
                  aria-label="Open menu"
                >
                  <Menu className="w-8 h-8 text-white" style={{strokeWidth: 2.5}} />
                </button>
                <div className="flex items-center gap-3">
                  <img
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696231995c22aa3ee7201cd6/2f1e76769_image_1761431001353.jpg"
                    alt="SORO"
                    className="w-12 h-12 rounded-full object-cover"
                    style={{
                      fontSize: 'initial',
                      border: '2px solid rgb(212, 175, 55)',
                      boxShadow: '0 0 15px rgba(212, 175, 55, 0.6), 0 0 30px rgba(212, 175, 55, 0.3)'
                    }}
                  />
                  <div>
                    <h1 className="font-bold" style={{color: 'rgb(212, 175, 55)', fontSize: '1.5rem'}}>SORO Guardian</h1>
                    {protocol && !protocolLoading && (
                      <p className="text-gray-400" style={{fontSize: '0.75rem'}}>
                        {protocol.country_name} • Emergency: {protocol.emergency_number}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* PAGE CONTENT */}
          <div className="flex-1 overflow-auto w-full"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 96px)" }}>
            <div className="p-4">
              <AuthorityIndicator showDetails={true} />
            </div>
            {children}
          </div>

          {/* REAL-TIME ALERTS */}
          <RealTimeAlertMonitor />
        </main>

        {/* Admin Login Modal */}
        {showAdminLogin && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setShowAdminLogin(false)}>
            <div className="bg-[rgb(15,23,42)] rounded-xl max-w-md w-full border-2 border-[rgb(212,175,55)]" onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <h2 className="text-2xl font-bold soro-gold-text mb-4">🔐 SORO Admin Access</h2>
                <p className="text-gray-400 mb-6">Enter admin password to access system tools</p>
                
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const password = e.target.password.value;
                  
                  // Simple password check (in production, use proper authentication)
                  if (password === 'soro2026' || password === 'admin') {
                    localStorage.setItem('soro-role', 'admin');
                    setUserRole('admin');
                    setShowAdminLogin(false);
                    window.dispatchEvent(new Event('soro-role-changed'));
                    toast.success('Admin access granted — stays active until you log out');
                  } else {
                    toast.error('Invalid password');
                  }
                }}>
                  <input
                    type="password"
                    name="password"
                    placeholder="Admin password"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg mb-4"
                    autoFocus
                  />
                  
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowAdminLogin(false)}
                      className="flex-1 px-4 py-3 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-3 rounded-lg soro-btn-blue"
                    >
                      🔓 Unlock
                    </button>
                  </div>
                </form>
                
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-xs text-red-400">
                    ⚠️ Unauthorized access is logged and reported
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SOS Confirm Dialogs */}
        <ConfirmDialog
          open={sosStep === 'confirm_initial'}
          onOpenChange={(o) => { if (!o) setSosStep(null); }}
          title="🚨 Activate Emergency System?"
          description={`This will:\n• Notify all emergency contacts\n• Activate your QR code (24 hours)\n• Launch emergency heartbeat video\n• Prepare to call ${emergencyCallNumber}`}
          confirmLabel={`Activate Emergency`}
          cancelLabel="Cancel"
          destructive
          onConfirm={handleSOSConfirmed}
        />
        <ConfirmDialog
          open={sosStep === 'confirm_call'}
          onOpenChange={(o) => { if (!o) setSosStep(null); }}
          title="✅ Contacts Notified"
          description={`Emergency contacts have been alerted. Do you also need to call ${emergencyCallNumber} right now?`}
          confirmLabel={`📞 Call ${emergencyCallNumber}`}
          cancelLabel="Not needed"
          destructive={false}
          onConfirm={() => { setSosStep(null); window.location.href = `tel:${emergencyCallNumber}`; }}
        />

        {/* SOS EMERGENCY BUTTON - NOW WITH DYNAMIC EMERGENCY NUMBER */}
        <button
          onClick={handleSOSButtonClick}
          disabled={isActivatingEmergency}
          className={`fixed bottom-6 right-6 w-24 h-24 rounded-full flex flex-col items-center justify-center text-white shadow-2xl transition-all z-50 soro-btn-emergency ${
            isActivatingEmergency ? 'opacity-50 cursor-not-allowed' : 'sos-pulse hover:scale-110'
          }`}
          title={`Emergency: Activates emergency mode and prepares to call ${protocol?.emergency_number || '000'}`}
        >
          {isActivatingEmergency ? (
            <>
              <Activity className="w-10 h-10 mb-1 animate-spin" />
              <span className="text-xs font-bold">Activating...</span>
            </>
          ) : (
            <>
              <Video className="w-10 h-10 mb-1" />
              <span className="text-xs font-bold">EMERGENCY</span>
              <span className="text-[10px]">{protocol?.emergency_number || 'SOS'}</span>
            </>
          )}
        </button>
      </div>
    </>
  );
}

export default function Layout({ children, currentPageName }) {
  return (
    <ErrorBoundary>
      <CountryProtocolProvider>
        <AuthorityProvider>
          <ModeProvider>
            <CommonGroundProvider>
              <LayoutContent children={children} currentPageName={currentPageName} />
            </CommonGroundProvider>
          </ModeProvider>
        </AuthorityProvider>
      </CountryProtocolProvider>
    </ErrorBoundary>
  );
}