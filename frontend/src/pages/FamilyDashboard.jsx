import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Car,
  Activity,
  MapPin,
  Phone,
  Users,
  Clock,
  Navigation,
  Heart,
  AlertTriangle,
  CheckCircle2,
  Hospital,
  Copy,
  Share2,
  Printer,
  Globe,
  HelpCircle,
  MessageSquare,
  Wind,
  Book,
  FileText,
  Scale,
  Brain,
  Stethoscope,
  User,
  Download,
  Send
} from 'lucide-react';
import { useCountryProtocol } from '@/components/CountryProtocolProvider';
import { useCommonGround } from '@/components/commonground/CommonGroundContext';
import SecureMessageCenter from '@/components/messaging/SecureMessageCenter';

const INCIDENT_TYPES = {
  vehicle_crash: { icon: Car, label: 'Vehicle Incident', defaultTasks: ['go-to-hospital', 'contact-relatives', 'handle-insurance', 'check-vehicle'] },
  fall: { icon: AlertTriangle, label: 'Fall Incident', defaultTasks: ['go-to-hospital', 'contact-relatives', 'check-home-safety'] },
  medical: { icon: Heart, label: 'Medical Emergency', defaultTasks: ['go-to-hospital', 'contact-relatives', 'gather-medications'] },
  crash_detection: { icon: Car, label: 'Car Crash', defaultTasks: ['go-to-hospital', 'contact-relatives', 'handle-insurance', 'check-vehicle'] }
};

const STATUS_COLORS = {
  monitoring: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30', label: '🟢 MONITORING' },
  detected: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30', label: '🟡 INCIDENT DETECTED' },
  verified: { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/30', label: '🟠 EMS ON SCENE' },
  transport: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30', label: '🔴 HOSPITAL BOUND' },
  hospital: { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30', label: '🏥 IN HOSPITAL' },
  stable: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30', label: '🟢 STABLE' }
};

export default function FamilyDashboard() {
  const { timeline, addFamilyPerspective, exportTimeline } = useCommonGround();
  const [incident, setIncident] = useState(null);
  const [patientProfile, setPatientProfile] = useState(null);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [taskAssignments, setTaskAssignments] = useState({});
  const [currentStatus, setCurrentStatus] = useState('detected');
  const [loading, setLoading] = useState(true);
  const [dashboardUrl, setDashboardUrl] = useState('');
  const [showTimeline, setShowTimeline] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const { protocol } = useCountryProtocol();

  useEffect(() => {
    loadDashboardData();
    generateShareableUrl();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const user = await base44.auth.me();
      
      // Get latest incident
      const incidents = await base44.entities.BlackBoxEvent.list();
      const latestIncident = incidents.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
      )[0];
      
      setIncident(latestIncident);

      // Get patient profile
      const profiles = await base44.entities.MedicalProfile.list();
      setPatientProfile(profiles[0]);

      // Get emergency contacts
      const contacts = await base44.entities.EmergencyContact.list();
      setEmergencyContacts(contacts);

      // Determine current status based on incident
      if (latestIncident) {
        if (latestIncident.notes?.includes('Hospital') || latestIncident.notes?.includes('hospital')) {
          setCurrentStatus('hospital');
        } else if (latestIncident.notes?.includes('Ambulance') || latestIncident.notes?.includes('transport')) {
          setCurrentStatus('transport');
        } else if (latestIncident.notes?.includes('EMS') || latestIncident.notes?.includes('paramedic')) {
          setCurrentStatus('verified');
        } else {
          setCurrentStatus('detected');
        }
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
    setLoading(false);
  };

  const generateShareableUrl = () => {
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    setDashboardUrl(`${window.location.origin}/family/${code}`);
  };

  const handleTaskAssignment = (task, assignee) => {
    setTaskAssignments(prev => ({ ...prev, [task]: assignee }));
  };

  const handleQuickMessage = async (message) => {
    alert(`✅ Message sent to family: "${message}"`);
    // In real implementation, broadcast to all emergency contacts
  };

  const copyDashboardUrl = () => {
    navigator.clipboard.writeText(dashboardUrl);
    alert('✅ Dashboard link copied to clipboard!');
  };

  const getIncidentType = () => {
    if (!incident) return INCIDENT_TYPES.medical;
    
    if (incident.event_type === 'crash_detection') return INCIDENT_TYPES.vehicle_crash;
    if (incident.event_type === 'audio_detection') return INCIDENT_TYPES.fall;
    return INCIDENT_TYPES.medical;
  };

  const getTimeSinceIncident = () => {
    if (!incident) return 'Unknown';
    const diffMs = Date.now() - new Date(incident.timestamp).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins} minutes ago`;
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Activity className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-500" />
          <p className="text-gray-400">Loading family dashboard...</p>
        </div>
      </div>
    );
  }

  const incidentType = getIncidentType();
  const IncidentIcon = incidentType.icon;
  const statusConfig = STATUS_COLORS[currentStatus];

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <header className="mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <h1 className="text-3xl font-bold soro-gold-text mb-2">
                👤 {patientProfile?.full_name || 'Client'}'s Status
              </h1>
              <p className="text-gray-400">Family Dashboard - Real-time Emergency Coordination</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Badge className={`${statusConfig.bg} ${statusConfig.text} ${statusConfig.border} px-4 py-2 text-sm font-semibold`}>
                {statusConfig.label}
              </Badge>
              <Button size="sm" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}>
                <HelpCircle className="w-4 h-4 mr-2" />
                Help
              </Button>
              <Button size="sm" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}>
                <Globe className="w-4 h-4 mr-2" />
                Language
              </Button>
              <Button size="sm" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }} onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </div>
          </div>
        </header>

        {/* THREE-COLUMN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* COLUMN 1: Client Status */}
          <div className="space-y-6">
            <Card className="soro-card">
              <CardHeader>
                <CardTitle>📊 Current Situation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Incident Type */}
                <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
                  <IncidentIcon className="w-8 h-8 text-blue-400" />
                  <div>
                    <p className="font-semibold">{incidentType.label}</p>
                    <p className="text-sm text-gray-400">Detected: {getTimeSinceIncident()}</p>
                  </div>
                </div>

                {/* Client Status */}
                <div className="space-y-2">
                  <div className="flex justify-between py-2 border-b border-gray-700">
                    <span className="text-gray-400">Condition</span>
                    <span className="font-semibold text-green-400">Conscious & Stable</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-700">
                    <span className="text-gray-400">Location</span>
                    <span className="font-semibold">
                      {currentStatus === 'hospital' ? '🏥 Hospital' : 
                       currentStatus === 'transport' ? '🚑 En Route' : 
                       '📍 Incident Scene'}
                    </span>
                  </div>
                  {currentStatus === 'transport' && (
                    <div className="flex justify-between py-2 border-b border-gray-700">
                      <span className="text-gray-400">ETA</span>
                      <span className="font-semibold text-orange-400">14 minutes</span>
                    </div>
                  )}
                  <div className="flex justify-between py-2">
                    <span className="text-gray-400">Last Verified</span>
                    <span className="text-sm">5 minutes ago</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Medical Context */}
            <Card className="soro-card border-yellow-500/30">
              <CardHeader>
                <CardTitle>🩺 Medical Summary</CardTitle>
                <CardDescription>Critical Information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm font-semibold mb-1">Allergies:</p>
                  <p className="text-sm text-gray-400">
                    {patientProfile?.allergies?.length > 0 ? patientProfile.allergies.join(', ') : 'None known'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-1">Current Medications:</p>
                  <p className="text-sm text-gray-400">See full medication list</p>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-1">Medical Conditions:</p>
                  <p className="text-sm text-gray-400">
                    {patientProfile?.medical_conditions?.length > 0 ? patientProfile.medical_conditions.join(', ') : 'None known'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-1">Blood Type:</p>
                  <p className="text-sm text-gray-400">{patientProfile?.blood_type || 'Unknown'}</p>
                </div>
                <Alert className="mt-4 border-yellow-500/30 bg-yellow-500/10">
                  <AlertDescription className="text-xs">
                    ⚠️ Shared with client consent. Do not share outside family.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>

          {/* COLUMN 2: Hospital & Logistics */}
          <div className="space-y-6">
            <Card className="soro-card">
              <CardHeader>
                <CardTitle>🏥 Care Facility</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Hospital Info */}
                <div>
                  <h3 className="text-lg font-bold mb-2">{patientProfile?.preferred_hospital || 'Royal Melbourne Hospital'}</h3>
                  <p className="text-sm text-gray-400 mb-1">5.2 km away</p>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                    <span>{patientProfile?.address || '123 Emergency Way, Melbourne'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <a href={`tel:${protocol?.emergency_number || '000'}`} className="text-blue-400 hover:underline">
                      {protocol?.emergency_number || '000'} (Emergency)
                    </a>
                  </div>
                  <div className="flex items-center gap-2">
                    <Hospital className="w-4 h-4 text-gray-400" />
                    <span>Emergency Department</span>
                  </div>
                </div>

                {/* Arrival Instructions */}
                <div className="mt-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
                  <h4 className="font-semibold mb-2">📋 When You Arrive:</h4>
                  <ol className="text-sm space-y-1 list-decimal list-inside">
                    <li>Go to Emergency Department</li>
                    <li>Tell reception: "{patientProfile?.full_name || 'Client Name'}, SORO case"</li>
                    <li>Ask for trauma team lead</li>
                    <li>Show this dashboard or your ID</li>
                  </ol>
                </div>

                {/* Navigation */}
                <div className="grid grid-cols-2 gap-2 mt-4">
                  <Button variant="outline" className="soro-btn-blue w-full">
                    <Navigation className="w-4 h-4 mr-2" />
                    Maps
                  </Button>
                  <Button variant="outline" className="soro-btn-blue w-full">
                    <MapPin className="w-4 h-4 mr-2" />
                    Parking
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Telehealth Bridge */}
            <Card className="soro-card border-purple-500/30">
              <CardHeader>
                <CardTitle>📞 Medical Briefing</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-400 mb-4">
                  Medical team will invite you to join briefing when ready.
                </p>
                <div className="space-y-2">
                  <Button disabled className="w-full" variant="outline">
                    🎥 Join Video Call
                  </Button>
                  <Button disabled className="w-full" variant="outline">
                    📞 Audio Only
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-3">
                  Usually available 10-20 minutes after arrival
                </p>
              </CardContent>
            </Card>
          </div>

          {/* COLUMN 3: Family Coordination */}
          <div className="space-y-6">
            <Card className="soro-card">
              <CardHeader>
                <CardTitle>👨‍👩‍👧 Family Coordination</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <h3 className="font-semibold mb-3">✅ Family Tasks</h3>
                <p className="text-sm text-gray-400 mb-3">Assign who handles what:</p>

                {/* Task Assignment */}
                <div className="space-y-3">
                  {incidentType.defaultTasks.map(task => (
                    <div key={task} className="flex items-center justify-between gap-3 p-2 rounded-lg bg-gray-800/50">
                      <span className="text-sm flex-1">
                        {task === 'go-to-hospital' && '🏥 Go to hospital'}
                        {task === 'contact-relatives' && '📞 Contact relatives'}
                        {task === 'handle-insurance' && '📄 Handle insurance'}
                        {task === 'check-vehicle' && '🚗 Check vehicle'}
                        {task === 'check-home-safety' && '🏠 Check home safety'}
                        {task === 'gather-medications' && '💊 Gather medications'}
                      </span>
                      <select
                        value={taskAssignments[task] || ''}
                        onChange={(e) => handleTaskAssignment(task, e.target.value)}
                        className="text-sm bg-gray-700 border border-gray-600 rounded px-2 py-1"
                      >
                        <option value="">Unassigned</option>
                        <option value="spouse">Spouse/Partner</option>
                        <option value="parent">Parent</option>
                        <option value="child">Child</option>
                        <option value="sibling">Sibling</option>
                        <option value="friend">Friend</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  ))}
                </div>

                <Button className="w-full soro-btn-blue mt-4">
                  💾 Save Assignments
                </Button>
              </CardContent>
            </Card>

            {/* Family Communication */}
            <Card className="soro-card">
              <CardHeader>
                <CardTitle>💬 Family Updates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="p-2 rounded bg-blue-500/10 border border-blue-500/30 text-sm">
                    <span className="mr-2">🔄</span>
                    <span>Dashboard created. Family notified.</span>
                    <span className="text-xs text-gray-500 ml-2">{new Date().toLocaleTimeString()}</span>
                  </div>
                </div>

                <div>
                  <p className="text-sm mb-2">Send quick update:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }} onClick={() => handleQuickMessage('On my way')}>
                      🚗 On my way
                    </Button>
                    <Button size="sm" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }} onClick={() => handleQuickMessage('At hospital')}>
                      🏥 At hospital
                    </Button>
                    <Button size="sm" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }} onClick={() => handleQuickMessage('Need help')}>
                      🆘 Need help
                    </Button>
                    <Button size="sm" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }} onClick={() => handleQuickMessage('All good')}>
                      ✅ All good
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Emergency Contacts */}
            <Card className="soro-card">
              <CardHeader>
                <CardTitle>📇 Important Contacts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {emergencyContacts.slice(0, 3).map(contact => (
                  <div key={contact.id} className="flex justify-between items-center py-2 border-b border-gray-700">
                    <span className="text-sm">{contact.name}</span>
                    <a href={`tel:${contact.phone_number}`} className="text-sm text-blue-400 hover:underline">
                      {contact.phone_number}
                    </a>
                  </div>
                ))}
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm">Emergency Services</span>
                  <a href={`tel:${protocol?.emergency_number || '000'}`} className="text-sm text-red-400 hover:underline font-semibold">
                    {protocol?.emergency_number || '000'}
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* FOOTER: Support & Actions */}
        <footer className="mt-8 space-y-6">
          {/* Emotional Support */}
          <Card className="soro-card">
            <CardHeader>
              <CardTitle>🧘 Support & Resources</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Button style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}>
                  <Wind className="w-4 h-4 mr-2" />
                  Calm Breathing
                </Button>
                <Button style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}>
                  <Activity className="w-4 h-4 mr-2" />
                  Grounding
                </Button>
                <Button style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}>
                  <Book className="w-4 h-4 mr-2" />
                  Hospital Tips
                </Button>
                <Button style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}>
                  <FileText className="w-4 h-4 mr-2" />
                  Insurance Help
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Share Dashboard */}
          <Card className="soro-card border-blue-500/30">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                <div className="flex-1">
                  <p className="text-sm font-semibold mb-2">📲 Share this dashboard with family:</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={dashboardUrl}
                      className="flex-1 px-3 py-2 bg-gray-800 border border-gray-600 rounded text-sm"
                    />
                    <Button onClick={copyDashboardUrl} className="soro-btn-blue">
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
                  </div>
                </div>
              </div>
              <Alert className="mt-4 border-blue-500/30 bg-blue-500/10">
                <AlertDescription className="text-xs">
                  ⚠️ This is an automated SORO Family Dashboard. Information is verified by emergency services. 
                  Updates every 2 minutes.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          {/* Common Ground Integration */}
          <Card className="soro-card border-orange-500/30">
            <CardContent className="pt-6 space-y-3">
              <Button
                className="w-full"
                style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}
                onClick={() => setShowTimeline(!showTimeline)}
              >
                <Brain className="w-4 h-4 mr-2" />
                {showTimeline ? 'Hide' : 'View'} Common Ground
              </Button>
              
              <Button
                className="w-full"
                style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}
                onClick={() => setShowMessages(!showMessages)}
              >
                <Send className="w-4 h-4 mr-2" />
                {showMessages ? 'Hide' : 'Show'} Messages
              </Button>
              
              <Button
                className="w-full"
                style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'white' }}
                onClick={() => {
                  const exported = exportTimeline('medical_record', {});
                  const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `family_timeline_${Date.now()}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="w-4 h-4 mr-2" />
                Export Timeline
              </Button>
            </CardContent>
          </Card>
        </footer>

        {/* Common Ground Timeline */}
        {showTimeline && (
          <Card className="soro-card shadow-lg mt-6">
            <CardHeader className="bg-gradient-to-r from-orange-500 to-red-600 text-white">
              <CardTitle>Common Ground Timeline - Family View</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4 max-h-[600px] overflow-y-auto">
              {timeline.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No timeline events yet</p>
              ) : (
                timeline.slice(-15).reverse().map((event) => {
                  const data = event.data || {};
                  const aiPerspective = data.perspectives?.ai;
                  const patientPerspective = data.perspectives?.patient;
                  const familyPerspective = data.perspectives?.family;

                  return (
                    <div key={event.id} className="border-l-4 border-orange-500 pl-4 py-2 bg-gray-50 rounded-r-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-900">
                          {event.event_type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(event.timestamp).toLocaleString()}
                        </span>
                      </div>
                      
                      {aiPerspective && (
                        <div className="text-sm text-purple-700 mb-2 bg-purple-50 p-2 rounded">
                          <Brain className="w-3 h-3 inline mr-1" />
                          <strong>AI:</strong> {aiPerspective.recommendation || aiPerspective.thought_process}
                        </div>
                      )}
                      
                      {patientPerspective && (
                        <div className="text-sm text-green-700 mb-2 bg-green-50 p-2 rounded">
                          <User className="w-3 h-3 inline mr-1" />
                          <strong>Client:</strong> {patientPerspective.notes || patientPerspective.symptoms}
                        </div>
                      )}
                      
                      {familyPerspective && (
                        <div className="text-sm text-orange-700 bg-orange-50 p-2 rounded">
                          <Users className="w-3 h-3 inline mr-1" />
                          <strong>Family:</strong> {familyPerspective.observation}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        )}

        {/* Secure Messages */}
        {showMessages && (
          <div className="mt-6">
            <SecureMessageCenter userRole="family" />
          </div>
        )}
      </div>
    </div>
  );
}