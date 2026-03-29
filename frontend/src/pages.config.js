/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import AIHealthAssistant from './pages/AIHealthAssistant';
import ActionCenter from './pages/ActionCenter';
import AgentNoteboard from './pages/AgentNoteboard';
import Appointments from './pages/Appointments';
import AuditLog from './pages/AuditLog';
import BackupCenter from './pages/BackupCenter';
import CarCrashDetection from './pages/CarCrashDetection';
import CardWallet from './pages/CardWallet';
import CarersDashboard from './pages/CarersDashboard';
import FamilyShareManager from './pages/FamilyShareManager';
import HomeGuardian from './pages/HomeGuardian';
// CarerView and EmergencyQRPage use special no-layout routes in App.js
import DriftMinterDashboard from './pages/DriftMinterDashboard';
import ErrorLogViewer from './pages/ErrorLogViewer';
import ScannerTriageQueue from './pages/ScannerTriageQueue';
import ChainOfCustody from './pages/ChainOfCustody';
import CommandCentre from './pages/CommandCentre';
import ConnectedDevices from './pages/ConnectedDevices';
import ControlRoom from './pages/ControlRoom';
import ConversationalControlRoom from './pages/ConversationalControlRoom';
import Dashboard from './pages/Dashboard';
import Doctors from './pages/Doctors';
import Documents from './pages/Documents';
import Emergency from './pages/Emergency';
import EmergencyContactsPage from './pages/EmergencyContactsPage';
import EmergencyControlCenter from './pages/EmergencyControlCenter';
import EmergencyMode from './pages/EmergencyMode';
import EmergencyProfile from './pages/EmergencyProfile';
import EmergencyQRView from './pages/EmergencyQRView';
import EmergencyVideo from './pages/EmergencyVideo';
import EventSpine from './pages/EventSpine';
import FactoryJobsPage from './pages/FactoryJobsPage';
import FallDetection from './pages/FallDetection';
import FallHistory from './pages/FallHistory';
import FamilyDashboard from './pages/FamilyDashboard';
import FamilyDataHub from './pages/FamilyDataHub';
import FamilyManagement from './pages/FamilyManagement';
import GuardianEngine from './pages/GuardianEngine';
import HandoverPlan from './pages/HandoverPlan';
import HealthSummary from './pages/HealthSummary';
import Home from './pages/Home';
import HospitalFinder from './pages/HospitalFinder';
import ImportWizard from './pages/ImportWizard';
import LanguageSettings from './pages/LanguageSettings';
import LocationManager from './pages/LocationManager';
import LowBatteryMode from './pages/LowBatteryMode';
import MCPManager from './pages/MCPManager';
import MedicalProfile from './pages/MedicalProfile';
import MedicalTimeline from './pages/MedicalTimeline';
import MedicationInteractionChecker from './pages/MedicationInteractionChecker';
import Medications from './pages/Medications';
import ModeSettings from './pages/ModeSettings';
import ModuleSystem from './pages/ModuleSystem';
import MyHealthRecordDashboard from './pages/MyHealthRecordDashboard';
import NotificationSettings from './pages/NotificationSettings';
import OAuthCallback from './pages/OAuthCallback';
import OfflineEmergencyMode from './pages/OfflineEmergencyMode';
import PBSSafetyNetTracker from './pages/PBSSafetyNetTracker';
import PatientTimeline from './pages/PatientTimeline';
import Paywall from './pages/Paywall';
import PeerForum from './pages/PeerForum';
import Pharmacies from './pages/Pharmacies';
import PhotoVault from './pages/PhotoVault';
import PillIdentifier from './pages/PillIdentifier';
import PoohbahWorkshop from './pages/PoohbahWorkshop';
import ProtectionSettings from './pages/ProtectionSettings';
import SafetyDashboard from './pages/SafetyDashboard';
import SecureVault from './pages/SecureVault';
import SecurityLogin from './pages/SecurityLogin';
import Settings from './pages/Settings';
import SoroSelfImprovement from './pages/SoroSelfImprovement';
import SpeechTherapy from './pages/SpeechTherapy';
import Telehealth from './pages/Telehealth';
import TimelineViewer from './pages/TimelineViewer';
import WeatherHealthAlerts from './pages/WeatherHealthAlerts';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AIHealthAssistant": AIHealthAssistant,
    "ActionCenter": ActionCenter,
    "AgentNoteboard": AgentNoteboard,
    "Appointments": Appointments,
    "AuditLog": AuditLog,
    "BackupCenter": BackupCenter,
    "CarCrashDetection": CarCrashDetection,
    "CardWallet": CardWallet,
    "CarersDashboard": CarersDashboard,
    "DriftMinterDashboard": DriftMinterDashboard,
    "FamilyShareManager": FamilyShareManager,
    "HomeGuardian": HomeGuardian,
    "ErrorLogViewer": ErrorLogViewer,
    "ScannerTriageQueue": ScannerTriageQueue,
    "ChainOfCustody": ChainOfCustody,
    "CommandCentre": CommandCentre,
    "ConnectedDevices": ConnectedDevices,
    "ControlRoom": ControlRoom,
    "ConversationalControlRoom": ConversationalControlRoom,
    "Dashboard": Dashboard,
    "Doctors": Doctors,
    "Documents": Documents,
    "Emergency": Emergency,
    "EmergencyContactsPage": EmergencyContactsPage,
    "EmergencyControlCenter": EmergencyControlCenter,
    "EmergencyMode": EmergencyMode,
    "EmergencyProfile": EmergencyProfile,
    "EmergencyQRView": EmergencyQRView,
    "EmergencyVideo": EmergencyVideo,
    "EventSpine": EventSpine,
    "FactoryJobsPage": FactoryJobsPage,
    "FallDetection": FallDetection,
    "FallHistory": FallHistory,
    "FamilyDashboard": FamilyDashboard,
    "FamilyDataHub": FamilyDataHub,
    "FamilyManagement": FamilyManagement,
    "GuardianEngine": GuardianEngine,
    "HandoverPlan": HandoverPlan,
    "HealthSummary": HealthSummary,
    "Home": Home,
    "HospitalFinder": HospitalFinder,
    "ImportWizard": ImportWizard,
    "LanguageSettings": LanguageSettings,
    "LocationManager": LocationManager,
    "LowBatteryMode": LowBatteryMode,
    "MCPManager": MCPManager,
    "MedicalProfile": MedicalProfile,
    "MedicalTimeline": MedicalTimeline,
    "MedicationInteractionChecker": MedicationInteractionChecker,
    "Medications": Medications,
    "ModeSettings": ModeSettings,
    "ModuleSystem": ModuleSystem,
    "MyHealthRecordDashboard": MyHealthRecordDashboard,
    "NotificationSettings": NotificationSettings,
    "OAuthCallback": OAuthCallback,
    "OfflineEmergencyMode": OfflineEmergencyMode,
    "PBSSafetyNetTracker": PBSSafetyNetTracker,
    "PatientTimeline": PatientTimeline,
    "Paywall": Paywall,
    "PeerForum": PeerForum,
    "Pharmacies": Pharmacies,
    "PhotoVault": PhotoVault,
    "PillIdentifier": PillIdentifier,
    "PoohbahWorkshop": PoohbahWorkshop,
    "ProtectionSettings": ProtectionSettings,
    "SafetyDashboard": SafetyDashboard,
    "SecureVault": SecureVault,
    "SecurityLogin": SecurityLogin,
    "Settings": Settings,
    "SoroSelfImprovement": SoroSelfImprovement,
    "SpeechTherapy": SpeechTherapy,
    "Telehealth": Telehealth,
    "TimelineViewer": TimelineViewer,
    "WeatherHealthAlerts": WeatherHealthAlerts,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};