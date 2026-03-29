import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Plus, 
  Pill, 
  Phone, 
  MapPin, 
  Globe, 
  Calendar,
  Edit,
  Trash2,
  AlertTriangle,
  FileText,
  Clock,
  ExternalLink
} from "lucide-react";
import { format, differenceInDays, addDays } from 'date-fns';

import PharmacyForm from "../components/pharmacies/PharmacyForm";
import PrescriptionForm from "../components/pharmacies/PrescriptionForm";

export default function PharmaciesPage() {
  const [pharmacies, setPharmacies] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [medications, setMedications] = useState([]);
  const [showPharmacyForm, setShowPharmacyForm] = useState(false);
  const [showPrescriptionForm, setShowPrescriptionForm] = useState(false);
  const [editingPharmacy, setEditingPharmacy] = useState(null);
  const [editingPrescription, setEditingPrescription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [pharmsData, presData, docsData, medsData] = await Promise.all([
        base44.entities.Pharmacy.list('-created_date'),
        base44.entities.Prescription.list('-created_date'),
        base44.entities.DoctorSpecialist.list(),
        base44.entities.Medication.list()
      ]);

      setPharmacies(pharmsData);
      setPrescriptions(presData);
      setDoctors(docsData);
      setMedications(medsData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
    setIsLoading(false);
  };

  const handleSavePharmacy = async (pharmacyData) => {
    try {
      if (editingPharmacy) {
        await base44.entities.Pharmacy.update(editingPharmacy.id, pharmacyData);
      } else {
        await base44.entities.Pharmacy.create(pharmacyData);
      }
      setShowPharmacyForm(false);
      setEditingPharmacy(null);
      loadAllData();
    } catch (error) {
      console.error("Error saving pharmacy:", error);
    }
  };

  const handleSavePrescription = async (prescriptionData) => {
    try {
      if (editingPrescription) {
        await base44.entities.Prescription.update(editingPrescription.id, prescriptionData);
      } else {
        await base44.entities.Prescription.create(prescriptionData);
      }
      setShowPrescriptionForm(false);
      setEditingPrescription(null);
      loadAllData();
    } catch (error) {
      console.error("Error saving prescription:", error);
    }
  };

  const handleDeletePharmacy = async (pharmacyId) => {
    if (confirm("Are you sure you want to delete this pharmacy?")) {
      try {
        await base44.entities.Pharmacy.delete(pharmacyId);
        loadAllData();
      } catch (error) {
        console.error("Error deleting pharmacy:", error);
      }
    }
  };

  const handleDeletePrescription = async (prescriptionId) => {
    if (confirm("Are you sure you want to delete this prescription?")) {
      try {
        await base44.entities.Prescription.delete(prescriptionId);
        loadAllData();
      } catch (error) {
        console.error("Error deleting prescription:", error);
      }
    }
  };

  const handleRequestRenewalAppointment = async (prescription) => {
    try {
      // Create appointment for renewal
      const doctor = doctors.find(d => d.id === prescription.doctor_id);
      
      const appointmentData = {
        title: `Prescription Renewal - ${prescription.medication_name}`,
        doctor_name: prescription.doctor_name || doctor?.doctor_name,
        appointment_date: addDays(new Date(), 7).toISOString(), // Default to 1 week from now
        appointment_type: 'follow_up',
        notes: `Prescription renewal needed for ${prescription.medication_name}. Script expires ${format(new Date(prescription.expiry_date), 'MMM d, yyyy')}.`
      };

      const newAppointment = await base44.entities.Appointment.create(appointmentData);

      // Update prescription to mark appointment created
      await base44.entities.Prescription.update(prescription.id, {
        renewal_appointment_created: true,
        renewal_appointment_id: newAppointment.id
      });

      alert(`Appointment created! Check your Appointments page to change the date/time if needed.`);
      loadAllData();
    } catch (error) {
      console.error("Error creating renewal appointment:", error);
      alert("Error creating appointment. Please try again.");
    }
  };

  const getExpiringPrescriptions = () => {
    const thirtyDaysFromNow = addDays(new Date(), 30);
    return prescriptions.filter(p => 
      p.is_active && 
      p.expiry_date && 
      new Date(p.expiry_date) <= thirtyDaysFromNow
    );
  };

  const getDaysUntilExpiry = (expiryDate) => {
    return differenceInDays(new Date(expiryDate), new Date());
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
        <Pill className="w-12 h-12 text-blue-600 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Pharmacies & Prescriptions</h1>
            <p className="text-gray-400 mt-1">
              Manage your pharmacies and prescription scripts
            </p>
          </div>
        </div>

        {/* Expiring Prescriptions Alert */}
        {getExpiringPrescriptions().length > 0 && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <strong>{getExpiringPrescriptions().length} prescription(s) expiring soon!</strong> Make doctor appointments for renewals below.
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="prescriptions">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="prescriptions" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Prescriptions ({prescriptions.length})
            </TabsTrigger>
            <TabsTrigger value="pharmacies" className="flex items-center gap-2">
              <Pill className="w-4 h-4" />
              Pharmacies ({pharmacies.length})
            </TabsTrigger>
          </TabsList>

          {/* Prescriptions Tab */}
          <TabsContent value="prescriptions" className="space-y-6">
            <div className="flex justify-end">
              <Button 
                onClick={() => {
                  setEditingPrescription(null);
                  setShowPrescriptionForm(!showPrescriptionForm);
                }}
                className="soro-btn-gold"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Prescription
              </Button>
            </div>

            {showPrescriptionForm && (
              <PrescriptionForm
                prescription={editingPrescription}
                pharmacies={pharmacies}
                doctors={doctors}
                medications={medications}
                onSubmit={handleSavePrescription}
                onCancel={() => {
                  setShowPrescriptionForm(false);
                  setEditingPrescription(null);
                }}
              />
            )}

            {/* Prescriptions List */}
            <div className="grid gap-4">
              {prescriptions.length > 0 ? (
                prescriptions.map((prescription) => {
                  const daysUntilExpiry = getDaysUntilExpiry(prescription.expiry_date);
                  const isExpiringSoon = daysUntilExpiry <= 30;
                  const isExpired = daysUntilExpiry < 0;

                  return (
                    <Card key={prescription.id} className={`soro-card shadow-lg ${isExpiringSoon ? 'border-orange-300' : ''}`}>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3">
                              <FileText className="w-6 h-6 text-blue-600" />
                              <div>
                                <h3 className="text-lg font-semibold text-white">{prescription.medication_name}</h3>
                                <p className="text-sm text-gray-400">Script #{prescription.script_number || 'N/A'}</p>
                              </div>
                              {!prescription.is_active && (
                                <Badge variant="outline">Inactive</Badge>
                              )}
                              {isExpired && (
                                <Badge variant="destructive">Expired</Badge>
                              )}
                              {isExpiringSoon && !isExpired && (
                                <Badge className="bg-orange-600 text-white">Expiring Soon</Badge>
                              )}
                            </div>

                            <div className="space-y-2 text-sm">
                              {prescription.doctor_name && (
                                <div className="bg-white p-2 rounded-lg">
                                  <span className="font-medium text-gray-900">Doctor:</span> {prescription.doctor_name}
                                </div>
                              )}

                              {prescription.pharmacy_name && (
                                <div className="bg-white p-2 rounded-lg">
                                  <span className="font-medium text-gray-900">Pharmacy:</span> {prescription.pharmacy_name}
                                </div>
                              )}

                              <div className="bg-white p-2 rounded-lg">
                                <span className="font-medium text-gray-900">Issued:</span> {format(new Date(prescription.issue_date), 'MMM d, yyyy')}
                              </div>

                              <div className={`p-2 rounded-lg ${isExpiringSoon ? 'bg-orange-50 border border-orange-200' : 'bg-white'}`}>
                                <span className="font-medium text-gray-900">Expires:</span> 
                                <span className={isExpiringSoon ? 'text-orange-900 font-bold ml-2' : 'text-gray-900 ml-2'}>
                                  {format(new Date(prescription.expiry_date), 'MMM d, yyyy')}
                                  {!isExpired && ` (${daysUntilExpiry} days)`}
                                </span>
                              </div>

                              {prescription.repeats_total && (
                                <div className="bg-white p-2 rounded-lg">
                                  <span className="font-medium text-gray-900">Repeats:</span> {prescription.repeats_remaining || 0} of {prescription.repeats_total} remaining
                                </div>
                              )}
                            </div>

                            {/* Renewal Action */}
                            {isExpiringSoon && !prescription.renewal_appointment_created && (
                              <Alert className="mt-4 bg-green-50 border-green-200">
                                <Calendar className="h-4 w-4 text-green-600" />
                                <AlertDescription className="text-green-900">
                                  <div className="flex items-center justify-between">
                                    <span>Need a renewal? Make a doctor appointment now.</span>
                                    <Button
                                      size="sm"
                                      onClick={() => handleRequestRenewalAppointment(prescription)}
                                      className="bg-green-600 hover:bg-green-700 text-white ml-4"
                                    >
                                      <Calendar className="w-4 h-4 mr-2" />
                                      Book Renewal Appointment
                                    </Button>
                                  </div>
                                </AlertDescription>
                              </Alert>
                            )}

                            {prescription.renewal_appointment_created && (
                              <Alert className="mt-4 bg-blue-50 border-blue-200">
                                <Clock className="h-4 w-4 text-blue-600" />
                                <AlertDescription className="text-blue-900 text-sm">
                                  ✓ Renewal appointment scheduled - check Appointments page
                                </AlertDescription>
                              </Alert>
                            )}
                          </div>

                          <div className="flex gap-2 ml-4">
                            <Button 
                              variant="outline" 
                              size="icon" 
                              onClick={() => {
                                setEditingPrescription(prescription);
                                setShowPrescriptionForm(true);
                              }}
                              className="soro-btn"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="outline" 
                              size="icon" 
                              onClick={() => handleDeletePrescription(prescription.id)}
                              className="soro-btn-emergency"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card className="soro-card shadow-lg">
                  <CardContent className="p-12 text-center">
                    <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-xl font-semibold mb-2">No prescriptions added</h3>
                    <p className="text-gray-400">Track your prescription scripts and expiry dates</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Pharmacies Tab */}
          <TabsContent value="pharmacies" className="space-y-6">
            <div className="flex justify-end">
              <Button 
                onClick={() => {
                  setEditingPharmacy(null);
                  setShowPharmacyForm(!showPharmacyForm);
                }}
                className="soro-btn-gold"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Pharmacy
              </Button>
            </div>

            {showPharmacyForm && (
              <PharmacyForm
                pharmacy={editingPharmacy}
                onSubmit={handleSavePharmacy}
                onCancel={() => {
                  setShowPharmacyForm(false);
                  setEditingPharmacy(null);
                }}
              />
            )}

            {/* Pharmacies List */}
            <div className="grid gap-4">
              {pharmacies.length > 0 ? (
                pharmacies.map((pharmacy) => (
                  <Card key={pharmacy.id} className="soro-card shadow-lg">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <Pill className="w-6 h-6 text-green-600" />
                            <div>
                              <h3 className="text-lg font-semibold text-white">{pharmacy.pharmacy_name}</h3>
                              {pharmacy.is_preferred && (
                                <Badge className="bg-green-600 text-white">Preferred Pharmacy</Badge>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2 text-sm">
                            {pharmacy.address && (
                              <div className="flex items-center gap-2 bg-white p-2 rounded-lg">
                                <MapPin className="w-4 h-4 text-gray-700" />
                                <span className="text-gray-900">{pharmacy.address}</span>
                              </div>
                            )}

                            <div className="flex items-center gap-2 bg-white p-2 rounded-lg">
                              <Phone className="w-4 h-4 text-gray-700" />
                              <a href={`tel:${pharmacy.phone_number}`} className="text-blue-700 hover:underline">
                                {pharmacy.phone_number}
                              </a>
                            </div>

                            {pharmacy.website_url && (
                              <div className="flex items-center gap-2 bg-white p-2 rounded-lg">
                                <Globe className="w-4 h-4 text-gray-700" />
                                <a 
                                  href={pharmacy.website_url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-700 hover:underline flex items-center gap-1"
                                >
                                  Visit Website
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            )}

                            {pharmacy.hours && (
                              <div className="bg-white p-2 rounded-lg">
                                <span className="font-medium text-gray-900">Hours:</span> <span className="text-gray-900">{pharmacy.hours}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2 ml-4">
                          <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={() => {
                              setEditingPharmacy(pharmacy);
                              setShowPharmacyForm(true);
                            }}
                            className="soro-btn"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={() => handleDeletePharmacy(pharmacy.id)}
                            className="soro-btn-emergency"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="soro-card shadow-lg">
                  <CardContent className="p-12 text-center">
                    <Pill className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-xl font-semibold mb-2">No pharmacies added</h3>
                    <p className="text-gray-400">Add your preferred pharmacies</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}