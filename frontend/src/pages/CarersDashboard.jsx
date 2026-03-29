import React, { useState, useEffect } from "react";
import { MedicalProfile } from '@/entities/MedicalProfile';
import { CarerAccess } from '@/entities/CarerAccess';
import { Appointment } from '@/entities/Appointment';
import { Medication } from '@/entities/Medication';
import { VitalSign } from '@/entities/VitalSign';
import { BlackBoxEvent } from '@/entities/BlackBoxEvent';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Heart, 
  Activity, 
  Pill, 
  Calendar, 
  AlertTriangle,
  Users,
  Shield,
  TrendingUp,
  Clock,
  Phone
} from "lucide-react";
import { format, isAfter, parseISO } from 'date-fns';

import HeartbeatMonitor from "../components/carers/HeartbeatMonitor";
import PatientSummary from "../components/carers/PatientSummary";
import VitalsHistory from "../components/carers/VitalsHistory";
import CarerAccessManager from "../components/carers/CarerAccessManager";
import CarerDiary from "../components/carers/CarerDiary";
import MedicationTracker from "../components/carers/MedicationTracker";
import SharedReminders from "../components/carers/SharedReminders";
import VitalSignAlertsPanel from "../components/carers/VitalSignAlertsPanel";

export default function CarersDashboard() {
  const [currentUser, setCurrentUser] = useState(null);
  const [viewMode, setViewMode] = useState('carer'); // 'carer' or 'patient'
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientProfile, setPatientProfile] = useState(null);
  const [patientMedications, setPatientMedications] = useState([]);
  const [patientAppointments, setPatientAppointments] = useState([]);
  const [patientVitals, setPatientVitals] = useState([]);
  const [recentEvents, setRecentEvents] = useState([]);
  const [myCarers, setMyCarers] = useState([]);
  const [myPatients, setMyPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      loadPatientData(selectedPatient);
    }
  }, [selectedPatient]);

  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);

      // Load where I am a carer for others
      const carerAccessRecords = await CarerAccess.filter({ carer_email: user.email, is_active: true });
      setMyPatients(carerAccessRecords);

      // Load who has carer access to me
      const myCarerRecords = await CarerAccess.filter({ patient_email: user.email, is_active: true });
      setMyCarers(myCarerRecords);

      // If I'm monitoring patients, select the first one by default
      if (carerAccessRecords.length > 0) {
        setSelectedPatient(carerAccessRecords[0]);
        setViewMode('carer');
      } else {
        setViewMode('patient');
      }

    } catch (error) {
      console.error("Error loading dashboard:", error);
    }
    setIsLoading(false);
  };

  const loadPatientData = async (carerAccess) => {
    try {
      const [profileData, medsData, appointmentsData, vitalsData, eventsData] = await Promise.all([
        MedicalProfile.filter({ created_by: carerAccess.patient_email }),
        carerAccess.can_view_medications ? Medication.filter({ created_by: carerAccess.patient_email, is_critical: true }) : Promise.resolve([]),
        carerAccess.can_view_appointments ? Appointment.filter({ created_by: carerAccess.patient_email }) : Promise.resolve([]),
        carerAccess.can_view_vitals ? VitalSign.filter({ created_by: carerAccess.patient_email }) : Promise.resolve([]),
        BlackBoxEvent.filter({ created_by: carerAccess.patient_email })
      ]);

      setPatientProfile(profileData[0] || null);
      setPatientMedications(medsData);
      setPatientAppointments(appointmentsData.filter(a => isAfter(parseISO(a.appointment_date), new Date())).slice(0, 5));
      setPatientVitals(vitalsData.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at)).slice(0, 20));
      setRecentEvents(eventsData.slice(0, 5));
    } catch (error) {
      console.error("Error loading patient data:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading Carer's Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 space-y-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-blue-900">Carer's Dashboard</h1>
            <p className="text-gray-600 mt-1">
              {viewMode === 'carer' 
                ? `Monitoring ${myPatients.length} ${myPatients.length === 1 ? 'person' : 'people'}`
                : `${myCarers.length} ${myCarers.length === 1 ? 'carer has' : 'carers have'} access to your information`
              }
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              variant={viewMode === 'carer' ? 'default' : 'outline'}
              onClick={() => setViewMode('carer')}
              disabled={myPatients.length === 0}
              className={viewMode === 'carer' ? 'soro-gradient text-white' : ''}
            >
              <Users className="w-4 h-4 mr-2" />
              As Carer
            </Button>
            <Button
              variant={viewMode === 'patient' ? 'default' : 'outline'}
              onClick={() => setViewMode('patient')}
              className={viewMode === 'patient' ? 'soro-gradient text-white' : ''}
            >
              <Shield className="w-4 h-4 mr-2" />
              My Carers
            </Button>
          </div>
        </div>

        {/* CRITICAL ALERTS PANEL - ALWAYS AT TOP */}
        {selectedPatient && viewMode === 'carer' && (
          <VitalSignAlertsPanel 
            patientEmail={selectedPatient.patient_email}
            patientName={selectedPatient.carer_name} 
          />
        )}

        {/* Carer View - Monitoring Clients */}
        {viewMode === 'carer' && myPatients.length > 0 && (
          <>
            {/* Patient Selector */}
            {myPatients.length > 1 && (
              <Card className="soro-card shadow-lg">
                <CardHeader>
                  <CardTitle>Select Client to Monitor</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {myPatients.map((patient) => (
                      <Button
                        key={patient.id}
                        variant={selectedPatient?.id === patient.id ? 'default' : 'outline'}
                        className={`h-auto p-4 ${selectedPatient?.id === patient.id ? 'soro-gradient text-white' : ''}`}
                        onClick={() => setSelectedPatient(patient)}
                      >
                        <div className="text-left w-full">
                          <p className="font-semibold">{patient.carer_name}</p>
                          <p className="text-xs opacity-80">{patient.relationship}</p>
                        </div>
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {selectedPatient && patientProfile && (
              <div className="grid lg:grid-cols-3 gap-8">
                {/* Main Monitor */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Heartbeat Monitor */}
                  {selectedPatient.can_view_vitals && (
                    <HeartbeatMonitor 
                      vitals={patientVitals}
                      patientName={selectedPatient.carer_name}
                    />
                  )}

                  {/* Patient Summary */}
                  <PatientSummary 
                    profile={patientProfile}
                    medications={patientMedications}
                    appointments={patientAppointments}
                    canViewMedications={selectedPatient.can_view_medications}
                    canViewAppointments={selectedPatient.can_view_appointments}
                  />

                  {/* Complete Medication Tracker */}
                  {selectedPatient.can_view_medications && (
                    <MedicationTracker
                      patientEmail={selectedPatient.patient_email}
                      patientName={selectedPatient.carer_name}
                    />
                  )}

                  {/* Vitals History */}
                  {selectedPatient.can_view_vitals && patientVitals.length > 0 && (
                    <VitalsHistory vitals={patientVitals} />
                  )}
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                  {/* Status Card */}
                  <Card className="soro-card shadow-lg">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Activity className="w-5 h-5 text-green-600" />
                        Current Status
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600">Overall Health</p>
                        <Badge variant="success" className="mt-1">Stable</Badge>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Last Activity</p>
                        <p className="font-medium">{format(new Date(), 'MMM d, h:mm a')}</p>
                      </div>
                      {recentEvents.length > 0 && (
                        <div>
                          <p className="text-sm text-gray-600 mb-2">Recent Alerts</p>
                          {recentEvents.slice(0, 3).map((event) => (
                            <div key={event.id} className="text-sm p-2 bg-orange-50 rounded mb-2">
                              <p className="font-medium capitalize">{event.event_type.replace('_', ' ')}</p>
                              <p className="text-xs text-gray-600">{format(new Date(event.timestamp), 'MMM d, h:mm a')}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Emergency Contact Card */}
                  <Card className="soro-card shadow-lg border-red-200">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Phone className="w-5 h-5 text-red-600" />
                        Emergency Actions
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Button 
                        className="w-full bg-red-600 hover:bg-red-700 text-white"
                        onClick={() => window.location.href = 'tel:000'}
                      >
                        <Phone className="w-4 h-4 mr-2" />
                        Call 000
                      </Button>
                      <p className="text-xs text-gray-600 text-center">
                        Use in case of immediate emergency
                      </p>
                    </CardContent>
                  </Card>

                  {/* Carer's Diary */}
                  <CarerDiary
                    patientEmail={selectedPatient.patient_email}
                    carerName={selectedPatient.carer_name}
                  />

                  {/* Shared Reminders & Appointments */}
                  {selectedPatient.can_view_appointments && (
                    <SharedReminders
                      patientEmail={selectedPatient.patient_email}
                      patientName={selectedPatient.carer_name}
                    />
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Carer View - No Clients */}
        {viewMode === 'carer' && myPatients.length === 0 && (
          <Card className="soro-card shadow-lg">
            <CardContent className="p-12 text-center">
              <Users className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Clients to Monitor</h3>
              <p className="text-gray-600 mb-4">
                You haven't been granted carer access to any clients yet.
              </p>
              <p className="text-sm text-gray-500">
                Clients can grant you access from their Medical Profile page.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Client View - Managing My Carers */}
        {viewMode === 'client' && (
          <CarerAccessManager 
            myCarers={myCarers}
            onUpdate={loadDashboard}
          />
        )}
      </div>
    </div>
  );
}