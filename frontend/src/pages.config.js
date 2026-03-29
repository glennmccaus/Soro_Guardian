/**
 * pages.config.js — SORO Guardian Route Registry
 * Last audited: 2026-03-29
 *
 * ROUTING NOTES:
 *  - /emergency/:token  → EmergencyQRPage   (special no-layout route in App.js)
 *  - /carer/:token      → CarerView          (special no-layout route in App.js)
 *  - All other routes use Layout wrapper
 *
 * DUPLICATES RESOLVED:
 *  - EmergencyQRView removed (old Base44 version — superseded by EmergencyQRPage on /emergency/:token)
 *  - Home removed (superseded by Dashboard as main page)
 *  - Settings de-duplicated (was registered 3× in old config)
 *  - EmergencyControlCenter consolidated under EmergencyMode
 *  - MedicalTimeline / TimelineViewer consolidated under PatientTimeline
 *
 * PAGES GROUPED BY FUNCTION:
 *  Health & Medical, Emergency, Family/Carers, Vault/Storage,
 *  Admin Tools (Poohbah, Agents, Drift, Noteboard, Home Facilitation)
 */

// ── Health & Medical ──────────────────────────────────────────────────────────
import Dashboard               from './pages/Dashboard';
import MedicalProfile          from './pages/MedicalProfile';
import Medications             from './pages/Medications';
import MedicationInteractionChecker from './pages/MedicationInteractionChecker';
import Appointments            from './pages/Appointments';
import Doctors                 from './pages/Doctors';
import HealthSummary           from './pages/HealthSummary';
import Vitals                  from './pages/Vitals';
import PatientTimeline         from './pages/PatientTimeline';
import Documents               from './pages/Documents';
import AIHealthAssistant       from './pages/AIHealthAssistant';
import SpeechTherapy           from './pages/SpeechTherapy';
import PeerForum               from './pages/PeerForum';
import PillIdentifier          from './pages/PillIdentifier';
import PBSSafetyNetTracker     from './pages/PBSSafetyNetTracker';
import MyHealthRecordDashboard from './pages/MyHealthRecordDashboard';
import ImportWizard            from './pages/ImportWizard';
import Telehealth              from './pages/Telehealth';

// ── Emergency & Safety ────────────────────────────────────────────────────────
import EmergencyMode           from './pages/EmergencyMode';
import EmergencyContactsPage   from './pages/EmergencyContactsPage';
import EmergencyProfile        from './pages/EmergencyProfile';
import EmergencyVideo          from './pages/EmergencyVideo';
import HomeGuardian            from './pages/HomeGuardian';
import HospitalFinder          from './pages/HospitalFinder';
import FallDetection           from './pages/FallDetection';
import FallHistory             from './pages/FallHistory';
import CarCrashDetection       from './pages/CarCrashDetection';
import WeatherHealthAlerts     from './pages/WeatherHealthAlerts';
import ActionCenter            from './pages/ActionCenter';
import SafetyDashboard         from './pages/SafetyDashboard';
import OfflineEmergencyMode    from './pages/OfflineEmergencyMode';
import LowBatteryMode          from './pages/LowBatteryMode';

// ── Family & Carers ───────────────────────────────────────────────────────────
import FamilyShareManager      from './pages/FamilyShareManager';   // ← the real carer link manager
import FamilyManagement        from './pages/FamilyManagement';
import FamilyDataHub           from './pages/FamilyDataHub';
import FamilyDashboard         from './pages/FamilyDashboard';
import CarersDashboard         from './pages/CarersDashboard';

// ── Vault & Storage ───────────────────────────────────────────────────────────
import SecureVault             from './pages/SecureVault';
import PhotoVault              from './pages/PhotoVault';
import CardWallet              from './pages/CardWallet';
import BackupCenter            from './pages/BackupCenter';
import ChainOfCustody          from './pages/ChainOfCustody';

// ── Settings ──────────────────────────────────────────────────────────────────
import Settings                from './pages/Settings';
import NotificationSettings    from './pages/NotificationSettings';
import LanguageSettings        from './pages/LanguageSettings';
import ProtectionSettings      from './pages/ProtectionSettings';
import ModeSettings            from './pages/ModeSettings';
import LocationManager         from './pages/LocationManager';
import ConnectedDevices        from './pages/ConnectedDevices';
import OAuthCallback           from './pages/OAuthCallback';
import Paywall                 from './pages/Paywall';

// ── Admin Tools ───────────────────────────────────────────────────────────────
import PoohbahWorkshop         from './pages/PoohbahWorkshop';
import AgentNoteboard          from './pages/AgentNoteboard';
import DriftMinterDashboard    from './pages/DriftMinterDashboard';
import ScannerTriageQueue      from './pages/ScannerTriageQueue';
import CommandCentre           from './pages/CommandCentre';
import GuardianEngine          from './pages/GuardianEngine';
import ControlRoom             from './pages/ControlRoom';
import ConversationalControlRoom from './pages/ConversationalControlRoom';
import AuditLog                from './pages/AuditLog';
import ErrorLogViewer          from './pages/ErrorLogViewer';
import EventSpine              from './pages/EventSpine';
import FactoryJobsPage         from './pages/FactoryJobsPage';
import ModuleSystem            from './pages/ModuleSystem';
import MCPManager              from './pages/MCPManager';
import SecurityLogin           from './pages/SecurityLogin';
import HandoverPlan            from './pages/HandoverPlan';
import SoroSelfImprovement     from './pages/SoroSelfImprovement';
import Pharmacies              from './pages/Pharmacies';

import __Layout from './Layout.jsx';

// ── Route map ─────────────────────────────────────────────────────────────────
export const PAGES = {
    // Health & Medical
    "Dashboard":                Dashboard,
    "MedicalProfile":           MedicalProfile,
    "Medications":              Medications,
    "MedicationInteractionChecker": MedicationInteractionChecker,
    "Appointments":             Appointments,
    "Doctors":                  Doctors,
    "HealthSummary":            HealthSummary,
    "Vitals":                   Vitals,
    "PatientTimeline":          PatientTimeline,
    "Documents":                Documents,
    "AIHealthAssistant":        AIHealthAssistant,
    "SpeechTherapy":            SpeechTherapy,
    "PeerForum":                PeerForum,
    "PillIdentifier":           PillIdentifier,
    "PBSSafetyNetTracker":      PBSSafetyNetTracker,
    "MyHealthRecordDashboard":  MyHealthRecordDashboard,
    "ImportWizard":             ImportWizard,
    "Telehealth":               Telehealth,

    // Emergency & Safety
    "EmergencyMode":            EmergencyMode,
    "EmergencyContactsPage":    EmergencyContactsPage,
    "EmergencyProfile":         EmergencyProfile,
    "EmergencyVideo":           EmergencyVideo,
    "HomeGuardian":             HomeGuardian,
    "HospitalFinder":           HospitalFinder,
    "FallDetection":            FallDetection,
    "FallHistory":              FallHistory,
    "CarCrashDetection":        CarCrashDetection,
    "WeatherHealthAlerts":      WeatherHealthAlerts,
    "ActionCenter":             ActionCenter,
    "SafetyDashboard":          SafetyDashboard,
    "OfflineEmergencyMode":     OfflineEmergencyMode,
    "LowBatteryMode":           LowBatteryMode,

    // Family & Carers
    "FamilyShareManager":       FamilyShareManager,
    "FamilyManagement":         FamilyManagement,
    "FamilyDataHub":            FamilyDataHub,
    "FamilyDashboard":          FamilyDashboard,
    "CarersDashboard":          CarersDashboard,

    // Vault & Storage
    "SecureVault":              SecureVault,
    "PhotoVault":               PhotoVault,
    "CardWallet":               CardWallet,
    "BackupCenter":             BackupCenter,
    "ChainOfCustody":           ChainOfCustody,

    // Settings
    "Settings":                 Settings,
    "NotificationSettings":     NotificationSettings,
    "LanguageSettings":         LanguageSettings,
    "ProtectionSettings":       ProtectionSettings,
    "ModeSettings":             ModeSettings,
    "LocationManager":          LocationManager,
    "ConnectedDevices":         ConnectedDevices,
    "OAuthCallback":            OAuthCallback,
    "Paywall":                  Paywall,

    // Admin Tools
    "PoohbahWorkshop":          PoohbahWorkshop,
    "AgentNoteboard":           AgentNoteboard,
    "DriftMinterDashboard":     DriftMinterDashboard,
    "ScannerTriageQueue":       ScannerTriageQueue,
    "CommandCentre":            CommandCentre,
    "GuardianEngine":           GuardianEngine,
    "ControlRoom":              ControlRoom,
    "ConversationalControlRoom":ConversationalControlRoom,
    "AuditLog":                 AuditLog,
    "ErrorLogViewer":           ErrorLogViewer,
    "EventSpine":               EventSpine,
    "FactoryJobsPage":          FactoryJobsPage,
    "ModuleSystem":             ModuleSystem,
    "MCPManager":               MCPManager,
    "SecurityLogin":            SecurityLogin,
    "HandoverPlan":             HandoverPlan,
    "SoroSelfImprovement":      SoroSelfImprovement,
    "Pharmacies":               Pharmacies,
};

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};
