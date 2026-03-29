
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Plus,
  UserCircle,
  Phone,
  MapPin,
  Globe,
  Calendar,
  Stethoscope,
  Edit,
  Trash2,
  Sparkles,
  ExternalLink,
  Save,
  X
} from "lucide-react";

// Helper functions for HotDoc booking
const isHotDocUrl = (url) => {
  if (!url) return false;
  const hotdocPatterns = ['hotdoc.com.au', 'www.hotdoc.com.au', 'app.hotdoc.com.au'];
  return hotdocPatterns.some(pattern => url.toLowerCase().includes(pattern));
};

const formatHotDocUrl = (url) => {
  if (!url) return 'Book via HotDoc';
  if (isHotDocUrl(url)) return 'Book via HotDoc';
  return 'Book Online';
};

const openHotDocBooking = (url) => {
  if (!url) {
    console.error('No booking URL provided');
    return;
  }
  let bookingUrl = url;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    bookingUrl = 'https://' + url;
  }
  window.open(bookingUrl, '_blank', 'noopener,noreferrer');
};

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLookingUp, setIsLookingUp] = useState(false);

  const [formData, setFormData] = useState({
    doctor_name: '',
    specialty: '',
    clinic_name: '',
    clinic_address: '',
    phone_number: '',
    alternate_phone: '',
    website_url: '',
    booking_url: '',
    email: '',
    is_primary_care: false,
    is_specialist: false,
    accepts_bulk_billing: false,
    notes: '',
    last_visit: ''
  });

  useEffect(() => {
    loadDoctors();
  }, []);

  const loadDoctors = async () => {
    setIsLoading(true);
    try {
      const data = await base44.entities.DoctorSpecialist.list('-created_date');
      setDoctors(data);
    } catch (error) {
      console.error("Error loading doctors:", error);
    }
    setIsLoading(false);
  };

  const handleDoctorLookup = async () => {
    if (!formData.doctor_name || formData.doctor_name.length < 3) {
      alert("Please enter at least 3 characters of the doctor's name");
      return;
    }

    setIsLookingUp(true);
    try {
      const prompt = `
Find information about this medical practitioner in Australia:
Doctor Name: "${formData.doctor_name}"
${formData.specialty ? `Specialty: ${formData.specialty}` : ''}

Search for:
1. Clinic/Practice name where they work
2. Clinic address
3. Phone number(s)
4. Website URL
5. Online booking URL (HotDoc, HealthEngine, or clinic direct booking)
6. Email if available
7. Whether they bulk bill
8. Their medical specialty if not provided

Provide accurate, current information. If you can't find definitive information, indicate "Not found" for that field.

Return as JSON with these exact fields:
- clinic_name
- clinic_address
- phone_number
- website_url
- booking_url
- email
- specialty
- accepts_bulk_billing (boolean)
- confidence (high/medium/low)
`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            clinic_name: { type: "string" },
            clinic_address: { type: "string" },
            phone_number: { type: "string" },
            website_url: { type: "string" },
            booking_url: { type: "string" },
            email: { type: "string" },
            specialty: { type: "string" },
            accepts_bulk_billing: { type: "boolean" },
            confidence: { type: "string" }
          }
        }
      });

      setFormData(prev => ({
        ...prev,
        clinic_name: result.clinic_name !== "Not found" ? result.clinic_name : prev.clinic_name,
        clinic_address: result.clinic_address !== "Not found" ? result.clinic_address : prev.clinic_address,
        phone_number: result.phone_number !== "Not found" ? result.phone_number : prev.phone_number,
        website_url: result.website_url !== "Not found" ? result.website_url : prev.website_url,
        booking_url: result.booking_url !== "Not found" ? result.booking_url : prev.booking_url,
        email: result.email !== "Not found" ? result.email : prev.email,
        specialty: result.specialty !== "Not found" ? result.specialty : prev.specialty,
        accepts_bulk_billing: result.accepts_bulk_billing
      }));

      if (result.confidence === 'low') {
        alert("Found some information, but confidence is low. Please verify the details.");
      }
    } catch (error) {
      console.error("Error looking up doctor:", error);
      alert("Could not find doctor information. Please enter details manually.");
    }
    setIsLookingUp(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingDoctor) {
        await base44.entities.DoctorSpecialist.update(editingDoctor.id, formData);
      } else {
        await base44.entities.DoctorSpecialist.create(formData);
      }
      setShowForm(false);
      setEditingDoctor(null);
      resetForm();
      loadDoctors();
    } catch (error) {
      console.error("Error saving doctor:", error);
    }
  };

  const handleEdit = (doctor) => {
    setEditingDoctor(doctor);
    setFormData(doctor);
    setShowForm(true);
  };

  const handleDelete = async (doctorId) => {
    if (confirm("Are you sure you want to delete this doctor?")) {
      try {
        await base44.entities.DoctorSpecialist.delete(doctorId);
        loadDoctors();
      } catch (error) {
        console.error("Error deleting doctor:", error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      doctor_name: '',
      specialty: '',
      clinic_name: '',
      clinic_address: '',
      phone_number: '',
      alternate_phone: '',
      website_url: '',
      booking_url: '',
      email: '',
      is_primary_care: false,
      is_specialist: false,
      accepts_bulk_billing: false,
      notes: '',
      last_visit: ''
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
        <Stethoscope className="w-12 h-12 text-blue-600 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Doctors & Specialists</h1>
            <p className="text-gray-400 mt-1">
              Manage your healthcare providers with auto-lookup
            </p>
          </div>
          <Button
            onClick={() => {
              resetForm();
              setEditingDoctor(null);
              setShowForm(!showForm);
            }}
            className="soro-btn-gold"
          >
            <Plus className="w-4 h-4 mr-2" />
            {showForm ? 'Cancel' : 'Add Doctor'}
          </Button>
        </div>

        {showForm && (
          <Card className="soro-card shadow-lg border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-blue-600" />
                {editingDoctor ? 'Edit Doctor' : 'Add New Doctor'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Auto-Lookup Section */}
                <Alert className="bg-blue-50 border-blue-200">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-900">
                    <strong>Smart Lookup:</strong> Enter doctor's name and we'll automatically find their clinic, phone, and booking details using HotDoc and other sources.
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="doctor_name">Doctor's Name *</Label>
                    <div className="flex gap-2">
                      <Input
                        id="doctor_name"
                        value={formData.doctor_name}
                        onChange={(e) => setFormData({...formData, doctor_name: e.target.value})}
                        placeholder="Dr. John Smith"
                        required
                      />
                      <Button
                        type="button"
                        onClick={handleDoctorLookup}
                        disabled={isLookingUp}
                        className="soro-btn-gold whitespace-nowrap"
                      >
                        {isLookingUp ? (
                          <>
                            <Sparkles className="w-4 h-4 mr-2 animate-pulse" />
                            Looking up...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 mr-2" />
                            Auto Lookup
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="specialty">Specialty</Label>
                    <Input
                      id="specialty"
                      value={formData.specialty}
                      onChange={(e) => setFormData({...formData, specialty: e.target.value})}
                      placeholder="e.g., Cardiologist, GP, Endocrinologist"
                    />
                  </div>

                  <div>
                    <Label htmlFor="clinic_name">Clinic/Practice Name</Label>
                    <Input
                      id="clinic_name"
                      value={formData.clinic_name}
                      onChange={(e) => setFormData({...formData, clinic_name: e.target.value})}
                      placeholder="Medical Centre name"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="clinic_address">Clinic Address</Label>
                    <Input
                      id="clinic_address"
                      value={formData.clinic_address}
                      onChange={(e) => setFormData({...formData, clinic_address: e.target.value})}
                      placeholder="123 Main St, Suburb, State"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone_number">Phone Number</Label>
                    <Input
                      id="phone_number"
                      type="tel"
                      value={formData.phone_number}
                      onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                      placeholder="(02) 1234 5678"
                    />
                  </div>

                  <div>
                    <Label htmlFor="alternate_phone">Alternate Phone</Label>
                    <Input
                      id="alternate_phone"
                      type="tel"
                      value={formData.alternate_phone}
                      onChange={(e) => setFormData({...formData, alternate_phone: e.target.value})}
                      placeholder="Mobile or alternate"
                    />
                  </div>

                  <div>
                    <Label htmlFor="website_url">Website URL</Label>
                    <Input
                      id="website_url"
                      type="url"
                      value={formData.website_url}
                      onChange={(e) => setFormData({...formData, website_url: e.target.value})}
                      placeholder="https://clinic-website.com.au"
                    />
                  </div>

                  <div>
                    <Label htmlFor="booking_url">Online Booking URL (HotDoc etc)</Label>
                    <Input
                      id="booking_url"
                      type="url"
                      value={formData.booking_url}
                      onChange={(e) => setFormData({...formData, booking_url: e.target.value})}
                      placeholder="https://hotdoc.com.au/..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="clinic@example.com"
                    />
                  </div>

                  <div>
                    <Label htmlFor="last_visit">Last Visit Date</Label>
                    <Input
                      id="last_visit"
                      type="date"
                      value={formData.last_visit}
                      onChange={(e) => setFormData({...formData, last_visit: e.target.value})}
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2 bg-white p-4 rounded-lg">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="is_primary_care"
                        checked={formData.is_primary_care}
                        onChange={(e) => setFormData({...formData, is_primary_care: e.target.checked})}
                        className="w-4 h-4"
                      />
                      <Label htmlFor="is_primary_care" className="text-gray-900">Primary GP</Label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="is_specialist"
                        checked={formData.is_specialist}
                        onChange={(e) => setFormData({...formData, is_specialist: e.target.checked})}
                        className="w-4 h-4"
                      />
                      <Label htmlFor="is_specialist" className="text-gray-900">Specialist</Label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="accepts_bulk_billing"
                        checked={formData.accepts_bulk_billing}
                        onChange={(e) => setFormData({...formData, accepts_bulk_billing: e.target.checked})}
                        className="w-4 h-4"
                      />
                      <Label htmlFor="accepts_bulk_billing" className="text-gray-900">Accepts Bulk Billing</Label>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="notes">Notes</Label>
                    <textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({...formData, notes: e.target.value})}
                      placeholder="Additional notes..."
                      className="w-full p-2 rounded-lg border bg-white text-gray-900"
                      rows={3}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={() => {setShowForm(false); resetForm();}} className="soro-btn">
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button type="submit" className="soro-btn-gold">
                    <Save className="w-4 h-4 mr-2" />
                    {editingDoctor ? 'Update' : 'Save'} Doctor
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Doctors List */}
        <div className="grid gap-4">
          {doctors.length > 0 ? (
            doctors.map((doctor) => {
              const hasHotDocBooking = doctor.booking_url && isHotDocUrl(doctor.booking_url);

              return (
                <Card key={doctor.id} className="soro-card shadow-lg">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <UserCircle className="w-8 h-8 text-blue-600" />
                          <div>
                            <h3 className="text-xl font-semibold text-white">{doctor.doctor_name}</h3>
                            {doctor.specialty && (
                              <p className="text-sm text-gray-400">{doctor.specialty}</p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {doctor.is_primary_care && (
                              <Badge className="bg-green-600 text-white">Primary GP</Badge>
                            )}
                            {doctor.is_specialist && (
                              <Badge className="bg-purple-600 text-white">Specialist</Badge>
                            )}
                            {doctor.accepts_bulk_billing && (
                              <Badge className="bg-blue-600 text-white">Bulk Bills</Badge>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2 text-sm">
                          {doctor.clinic_name && (
                            <div className="flex items-center gap-2 bg-white p-2 rounded-lg">
                              <MapPin className="w-4 h-4 text-gray-700" />
                              <span className="text-gray-900 font-medium">{doctor.clinic_name}</span>
                            </div>
                          )}

                          {doctor.clinic_address && (
                            <div className="flex items-center gap-2 bg-white p-2 rounded-lg">
                              <MapPin className="w-4 h-4 text-gray-700" />
                              <span className="text-gray-900">{doctor.clinic_address}</span>
                            </div>
                          )}

                          {doctor.phone_number && (
                            <div className="flex items-center gap-2 bg-white p-2 rounded-lg">
                              <Phone className="w-4 h-4 text-gray-700" />
                              <a href={`tel:${doctor.phone_number}`} className="text-blue-700 hover:underline">
                                {doctor.phone_number}
                              </a>
                            </div>
                          )}

                          {doctor.website_url && (
                            <div className="flex items-center gap-2 bg-white p-2 rounded-lg">
                              <Globe className="w-4 h-4 text-gray-700" />
                              <a
                                href={doctor.website_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-700 hover:underline flex items-center gap-1"
                              >
                                Visit Website
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 space-y-3">
                          {doctor.booking_url && (
                            <div>
                              {hasHotDocBooking ? (
                                <Button
                                  onClick={() => openHotDocBooking(doctor.booking_url)}
                                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold py-6 text-base shadow-lg"
                                >
                                  <Calendar className="w-5 h-5 mr-2" />
                                  {formatHotDocUrl(doctor.booking_url)}
                                  <ExternalLink className="w-4 h-4 ml-2" />
                                </Button>
                              ) : (
                                <Button
                                  onClick={() => window.open(doctor.booking_url, '_blank')}
                                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-6 text-base"
                                >
                                  <Calendar className="w-5 h-5 mr-2" />
                                  Book Appointment Online
                                  <ExternalLink className="w-4 h-4 ml-2" />
                                </Button>
                              )}
                            </div>
                          )}

                          {!doctor.booking_url && doctor.phone_number && (
                            <div>
                              <Button
                                onClick={() => window.location.href = `tel:${doctor.phone_number}`}
                                variant="outline"
                                className="w-full soro-btn py-6"
                              >
                                <Phone className="w-5 h-5 mr-2" />
                                Call to Book Appointment
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2 ml-4">
                        <Button variant="outline" size="icon" onClick={() => handleEdit(doctor)} className="soro-btn">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(doctor.id)}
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
                <Stethoscope className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-xl font-semibold mb-2">No doctors added yet</h3>
                <p className="text-gray-400 mb-4">Add your doctors and specialists to keep track of your healthcare providers</p>
                <Button onClick={() => setShowForm(true)} className="soro-btn-gold">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Doctor
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
