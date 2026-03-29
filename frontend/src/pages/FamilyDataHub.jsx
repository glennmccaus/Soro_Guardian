import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Users,
  Pill,
  Calendar,
  Phone,
  AlertTriangle,
  Heart,
  Activity
} from "lucide-react";
import { format, isAfter, parseISO } from 'date-fns';

export default function FamilyDataHub() {
  const [familyMembers, setFamilyMembers] = useState([]);
  const [allMedications, setAllMedications] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [allContacts, setAllContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedView, setSelectedView] = useState('medications');

  useEffect(() => {
    loadFamilyData();
  }, []);

  const loadFamilyData = async () => {
    setIsLoading(true);
    try {
      // Load all family members
      const members = await base44.entities.FamilyMember.filter({ is_active: true });
      setFamilyMembers(members);

      // Load all medications (for entire family)
      const meds = await base44.entities.Medication.list('-created_date');
      setAllMedications(meds);

      // Load all appointments
      const apts = await base44.entities.Appointment.filter({ is_completed: false }, '-appointment_date');
      setAllAppointments(apts);

      // Load all emergency contacts
      const contacts = await base44.entities.EmergencyContact.list();
      setAllContacts(contacts);

    } catch (error) {
      console.error("Error loading family data:", error);
    }
    setIsLoading(false);
  };

  const getUpcomingAppointments = () => {
    const now = new Date();
    return allAppointments.filter(apt => 
      apt.appointment_date && isAfter(parseISO(apt.appointment_date), now)
    );
  };

  const getCriticalMedications = () => {
    return allMedications.filter(med => med.is_critical || med.is_cardiac);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading family data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            👨‍👩‍👧‍👦 Family Health Hub
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            See everyone's medications, appointments, and emergency contacts in one place
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="soro-card shadow-lg">
            <CardContent className="p-6 text-center">
              <Users className="w-8 h-8 mx-auto mb-2 text-blue-500" />
              <p className="text-3xl font-bold text-white">{familyMembers.length}</p>
              <p className="text-gray-400">Family Members</p>
            </CardContent>
          </Card>
          <Card className="soro-card shadow-lg">
            <CardContent className="p-6 text-center">
              <Pill className="w-8 h-8 mx-auto mb-2 text-purple-500" />
              <p className="text-3xl font-bold text-white">{allMedications.length}</p>
              <p className="text-gray-400">Total Medications</p>
            </CardContent>
          </Card>
          <Card className="soro-card shadow-lg">
            <CardContent className="p-6 text-center">
              <Calendar className="w-8 h-8 mx-auto mb-2 text-green-500" />
              <p className="text-3xl font-bold text-white">{getUpcomingAppointments().length}</p>
              <p className="text-gray-400">Upcoming Appointments</p>
            </CardContent>
          </Card>
          <Card className="soro-card shadow-lg">
            <CardContent className="p-6 text-center">
              <Phone className="w-8 h-8 mx-auto mb-2 text-red-500" />
              <p className="text-3xl font-bold text-white">{allContacts.length}</p>
              <p className="text-gray-400">Emergency Contacts</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Card className="soro-card shadow-lg">
          <Tabs value={selectedView} onValueChange={setSelectedView}>
            <CardHeader>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="medications" className="flex items-center gap-2">
                  <Pill className="w-4 h-4" />
                  All Medications
                </TabsTrigger>
                <TabsTrigger value="appointments" className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  All Appointments
                </TabsTrigger>
                <TabsTrigger value="contacts" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Emergency Contacts
                </TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent className="pt-6">
              {/* Medications View */}
              <TabsContent value="medications" className="space-y-4">
                {getCriticalMedications().length > 0 && (
                  <Alert className="border-red-500 bg-red-50">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    <AlertDescription className="text-red-900">
                      <strong>{getCriticalMedications().length} critical/cardiac medications</strong> across your family
                    </AlertDescription>
                  </Alert>
                )}

                {allMedications.length > 0 ? (
                  <div className="space-y-3">
                    {allMedications.map(med => (
                      <div key={med.id} className="p-4 bg-white rounded-lg border-2 border-gray-200">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <p className="font-bold text-gray-900 text-lg">{med.medication_name}</p>
                              {med.is_critical && (
                                <Badge variant="destructive" className="text-xs">CRITICAL</Badge>
                              )}
                              {med.is_cardiac && (
                                <Badge className="bg-red-600 text-white text-xs">
                                  <Heart className="w-3 h-3 mr-1" />
                                  Cardiac
                                </Badge>
                              )}
                            </div>
                            <p className="text-gray-700">{med.dosage} - {med.frequency}</p>
                            {med.prescribing_doctor && (
                              <p className="text-sm text-gray-600 mt-1">
                                Prescribed by: {med.prescribing_doctor}
                              </p>
                            )}
                            {med.side_effects_warnings && (
                              <p className="text-sm text-orange-600 mt-2">
                                ⚠️ {med.side_effects_warnings}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-500">Added</p>
                            <p className="text-sm font-medium text-gray-700">
                              {format(new Date(med.created_date), 'MMM d')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Pill className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600">No medications tracked yet</p>
                  </div>
                )}
              </TabsContent>

              {/* Appointments View */}
              <TabsContent value="appointments" className="space-y-4">
                {getUpcomingAppointments().length > 0 ? (
                  <div className="space-y-3">
                    {getUpcomingAppointments().map(apt => (
                      <div key={apt.id} className="p-4 bg-white rounded-lg border-2 border-blue-200">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-bold text-gray-900 text-lg mb-1">{apt.title}</p>
                            <p className="text-gray-700 mb-1">{apt.doctor_name}</p>
                            {apt.location && (
                              <p className="text-sm text-gray-600">📍 {apt.location}</p>
                            )}
                            {apt.notes && (
                              <p className="text-sm text-gray-700 mt-2 italic">{apt.notes}</p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-blue-700">
                              {format(parseISO(apt.appointment_date), 'MMM d')}
                            </p>
                            <p className="text-sm text-gray-600">
                              {format(parseISO(apt.appointment_date), 'h:mm a')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600">No upcoming appointments</p>
                  </div>
                )}
              </TabsContent>

              {/* Emergency Contacts View */}
              <TabsContent value="contacts" className="space-y-4">
                {allContacts.length > 0 ? (
                  <div className="space-y-3">
                    {allContacts.map(contact => (
                      <div key={contact.id} className="p-4 bg-white rounded-lg border-2 border-green-200">
                        <div className="flex items-start gap-4">
                          <Avatar className="h-12 w-12 border-2 border-green-300">
                            <AvatarFallback className="bg-green-100 text-green-700 text-lg">
                              {contact.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-bold text-gray-900 text-lg">{contact.name}</p>
                              {contact.is_primary && (
                                <Badge className="bg-blue-600 text-white text-xs">Primary</Badge>
                              )}
                            </div>
                            <p className="text-gray-700 capitalize mb-2">{contact.relationship}</p>
                            <div className="space-y-1">
                              <a
                                href={`tel:${contact.phone_number}`}
                                className="flex items-center gap-2 text-blue-600 hover:underline"
                              >
                                <Phone className="w-4 h-4" />
                                {contact.phone_number}
                              </a>
                              {contact.alternate_phone && (
                                <a
                                  href={`tel:${contact.alternate_phone}`}
                                  className="flex items-center gap-2 text-blue-600 hover:underline text-sm"
                                >
                                  <Phone className="w-3 h-3" />
                                  {contact.alternate_phone} (Alt)
                                </a>
                              )}
                              {contact.email && (
                                <a
                                  href={`mailto:${contact.email}`}
                                  className="text-sm text-gray-600 hover:underline block"
                                >
                                  {contact.email}
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Phone className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600">No emergency contacts added yet</p>
                  </div>
                )}
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>

        {/* Help Section */}
        <Card className="soro-card shadow-lg bg-blue-50 border-2 border-blue-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-blue-900 text-lg mb-3">
              <Activity className="w-5 h-5 inline mr-2" />
              Why This Helps
            </h3>
            <ul className="space-y-2 text-blue-800">
              <li>• <strong>Never forget anyone's medication</strong> - see everyone's schedule</li>
              <li>• <strong>Coordinate appointments</strong> - know when everyone has doctor visits</li>
              <li>• <strong>One emergency contact list</strong> - all family members' contacts in one place</li>
              <li>• <strong>Perfect for caregivers</strong> - Mum and Dad can manage everyone from one app</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}