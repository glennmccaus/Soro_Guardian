import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useParams } from 'react-router-dom';
import {
  User,
  Phone,
  MapPin,
  Heart,
  Pill,
  AlertTriangle,
  Stethoscope,
  Calendar,
  Clock,
  Activity
} from 'lucide-react';

export default function EmergencyQRView() {
  const { publicId } = useParams();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [medications, setMedications] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    loadEmergencyData();
  }, [publicId]);

  const loadEmergencyData = async () => {
    try {
      // Find public profile
      const publicProfiles = await base44.entities.UserPublicProfile.filter({ public_id: publicId });
      
      if (publicProfiles.length === 0) {
        setExpired(true);
        setLoading(false);
        return;
      }

      const publicProfile = publicProfiles[0];
      
      // Check if emergency access is still active
      if (!publicProfile.emergency_activated || new Date(publicProfile.emergency_expires_at) < new Date()) {
        setExpired(true);
        setLoading(false);
        return;
      }

      // Load patient data
      const profiles = await base44.entities.MedicalProfile.filter({ 
        created_by: publicProfile.user_email 
      });
      const meds = await base44.entities.Medication.filter({ 
        created_by: publicProfile.user_email 
      });
      const emContacts = await base44.entities.EmergencyContact.filter({ 
        created_by: publicProfile.user_email 
      });
      const docs = await base44.entities.DoctorSpecialist.filter({ 
        created_by: publicProfile.user_email 
      });

      setProfile(profiles[0]);
      setMedications(meds);
      setContacts(emContacts);
      setDoctors(docs);
      
    } catch (error) {
      console.error('Error loading emergency data:', error);
    }
    
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-red-900">
        <div className="text-center">
          <Activity className="w-16 h-16 animate-spin text-white mx-auto mb-4" />
          <p className="text-white text-xl">Loading emergency information...</p>
        </div>
      </div>
    );
  }

  if (expired || !profile) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 p-4">
        <Card className="max-w-md w-full border-red-500">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Access Expired</h1>
            <p className="text-gray-400">This emergency QR code has expired or is invalid.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const primaryContact = contacts.find(c => c.is_primary) || contacts[0];
  const primaryDoctor = doctors[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-gray-900 p-4">
      <div className="max-w-4xl mx-auto space-y-4">
        
        {/* CRITICAL INFO - ALWAYS VISIBLE */}
        <Card className="border-4 border-red-500 shadow-2xl bg-white">
          <CardHeader className="bg-gradient-to-r from-red-600 to-red-800 text-white pb-6">
            <div className="flex items-start gap-6">
              {profile.photo_url && (
                <img 
                  src={profile.photo_url} 
                  alt={profile.full_name}
                  className="w-32 h-32 rounded-lg border-4 border-white object-cover shadow-xl"
                />
              )}
              <div className="flex-1">
                <CardTitle className="text-4xl font-black mb-2">
                  {profile.full_name}
                </CardTitle>
                <div className="grid grid-cols-2 gap-3 text-lg">
                  <div className="flex items-center gap-2">
                    <Phone className="w-5 h-5" />
                    <span className="font-semibold">{profile.phone_number || 'No phone'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5" />
                    <span className="font-semibold">Blood: {profile.blood_type || 'Unknown'}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-6 space-y-4">
            {/* ADDRESS */}
            <div className="flex items-start gap-3 p-4 bg-gray-100 rounded-lg">
              <MapPin className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
              <div>
                <p className="font-semibold text-gray-700">Address</p>
                <p className="text-xl text-gray-900">{profile.address || 'Not provided'}</p>
              </div>
            </div>

            {/* INSURANCE INFO */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-green-50 border-2 border-green-500 rounded-lg">
                <p className="text-sm font-semibold text-green-700 mb-1">MEDICARE</p>
                <p className="text-2xl font-bold text-green-900">{profile.insurance_number || 'Not provided'}</p>
              </div>
              {profile.pension_card_number && (
                <div className="p-4 bg-purple-50 border-2 border-purple-500 rounded-lg">
                  <p className="text-sm font-semibold text-purple-700 mb-1">PRIVATE HEALTH</p>
                  <p className="text-2xl font-bold text-purple-900">{profile.pension_card_number}</p>
                </div>
              )}
            </div>

            {/* NEXT OF KIN */}
            {primaryContact && (
              <div className="p-4 bg-orange-50 border-2 border-orange-500 rounded-lg">
                <p className="text-sm font-semibold text-orange-700 mb-2">NEXT OF KIN</p>
                <p className="text-xl font-bold text-orange-900">{primaryContact.name}</p>
                <p className="text-lg text-orange-800">{primaryContact.relationship}</p>
                <a href={`tel:${primaryContact.phone_number}`} className="text-lg text-blue-600 hover:underline font-semibold">
                  {primaryContact.phone_number}
                </a>
              </div>
            )}

            {/* PRIMARY DOCTOR - ON FIRST PAGE */}
            {primaryDoctor && (
              <div className="p-4 bg-blue-50 border-2 border-blue-500 rounded-lg">
                <p className="text-sm font-semibold text-blue-700 mb-2">PRIMARY DOCTOR</p>
                <p className="text-xl font-bold text-blue-900">{primaryDoctor.doctor_name}</p>
                <p className="text-lg text-blue-800">{primaryDoctor.specialty}</p>
                <a href={`tel:${primaryDoctor.phone_number}`} className="text-lg text-blue-600 hover:underline font-semibold">
                  {primaryDoctor.phone_number}
                </a>
                {primaryDoctor.hospital_affiliation && (
                  <p className="text-sm text-blue-700 mt-1">Hospital: {primaryDoctor.hospital_affiliation}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* MEDICATIONS & ALLERGIES - HIGH PRIORITY */}
        <Card className="border-4 border-yellow-500 shadow-xl">
          <CardHeader className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Pill className="w-8 h-8" />
              MEDICATIONS & ALLERGIES
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            
            {/* ALLERGIES - IN RED */}
            <Alert className="border-4 border-red-600 bg-red-50">
              <AlertTriangle className="w-6 h-6 text-red-600" />
              <AlertDescription>
                <p className="font-bold text-xl text-red-900 mb-2">⚠️ ALLERGIES</p>
                {profile.allergies && profile.allergies.length > 0 ? (
                  <ul className="space-y-1">
                    {profile.allergies.map((allergy, idx) => (
                      <li key={idx} className="text-lg font-semibold text-red-800">
                        • {allergy}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-lg text-red-700">No known allergies</p>
                )}
              </AlertDescription>
            </Alert>

            {/* MEDICATIONS WITH TIMES */}
            <div className="space-y-3">
              <h3 className="font-bold text-xl">Current Medications:</h3>
              {medications.length === 0 ? (
                <p className="text-gray-600">No medications recorded</p>
              ) : (
                medications.map((med) => (
                  <div key={med.id} className="p-4 bg-blue-50 border-2 border-blue-400 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-xl font-bold text-blue-900">{med.medication_name}</p>
                        <p className="text-lg text-blue-800">{med.dosage}</p>
                        {med.timing_schedule?.specific_times && med.timing_schedule.specific_times.length > 0 && (
                          <div className="flex items-center gap-2 mt-2">
                            <Clock className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-semibold text-blue-700">
                              Times: {med.timing_schedule.specific_times.join(', ')}
                            </span>
                          </div>
                        )}
                      </div>
                      {med.is_critical && (
                        <Badge className="bg-red-500 text-white text-sm">CRITICAL</Badge>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* IMPLANTS & DEVICES */}
        {profile.cardiac_history?.pacemaker_defib?.has_device && (
          <Card className="border-4 border-purple-500 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-purple-600 to-purple-800 text-white">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Activity className="w-8 h-8" />
                IMPLANTS & DEVICES
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="p-4 bg-purple-50 border-2 border-purple-500 rounded-lg">
                <p className="text-xl font-bold text-purple-900 mb-3">
                  ⚡ {profile.cardiac_history.pacemaker_defib.device_type}
                </p>
                <div className="grid grid-cols-2 gap-3 text-lg">
                  <div>
                    <p className="font-semibold text-purple-700">Manufacturer:</p>
                    <p className="text-purple-900">{profile.cardiac_history.pacemaker_defib.manufacturer}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-purple-700">Model:</p>
                    <p className="text-purple-900">{profile.cardiac_history.pacemaker_defib.model}</p>
                  </div>
                  {profile.cardiac_history.pacemaker_defib.implant_date && (
                    <div>
                      <p className="font-semibold text-purple-700">Implanted:</p>
                      <p className="text-purple-900">
                        {new Date(profile.cardiac_history.pacemaker_defib.implant_date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* MEDICAL HISTORY */}
        <Card className="border-4 border-indigo-500 shadow-xl">
          <CardHeader className="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Stethoscope className="w-8 h-8" />
              MEDICAL HISTORY
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            
            {/* Medical Conditions */}
            <div>
              <h3 className="font-bold text-xl mb-2">Medical Conditions:</h3>
              {profile.medical_conditions && profile.medical_conditions.length > 0 ? (
                <ul className="space-y-2">
                  {profile.medical_conditions.map((condition, idx) => (
                    <li key={idx} className="text-lg p-2 bg-indigo-50 rounded">
                      • {condition}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-600">No conditions recorded</p>
              )}
            </div>

            {/* Cardiac History */}
            {profile.cardiac_history && (
              <div className="p-4 bg-red-50 border-2 border-red-400 rounded-lg">
                <h3 className="font-bold text-xl text-red-900 mb-3">❤️ Cardiac History</h3>
                <div className="grid grid-cols-2 gap-3 text-lg">
                  {profile.cardiac_history.heart_attacks > 0 && (
                    <div>
                      <p className="font-semibold text-red-700">Heart Attacks:</p>
                      <p className="text-red-900">{profile.cardiac_history.heart_attacks}</p>
                    </div>
                  )}
                  {profile.cardiac_history.stents > 0 && (
                    <div>
                      <p className="font-semibold text-red-700">Stents:</p>
                      <p className="text-red-900">{profile.cardiac_history.stents}</p>
                    </div>
                  )}
                  {profile.cardiac_history.vt_episodes && (
                    <div className="col-span-2">
                      <p className="font-semibold text-red-700">VT Episodes:</p>
                      <p className="text-red-900">{profile.cardiac_history.vt_episodes}</p>
                    </div>
                  )}
                  {profile.cardiac_history.last_episode_date && (
                    <div className="col-span-2">
                      <p className="font-semibold text-red-700">Last Episode:</p>
                      <p className="text-red-900">
                        {new Date(profile.cardiac_history.last_episode_date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* TIMESTAMP */}
        <Card className="bg-gray-800 text-white">
          <CardContent className="pt-6 text-center">
            <p className="text-sm opacity-70">
              Emergency access valid until: {new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleString()}
            </p>
            <p className="text-xs opacity-50 mt-2">
              This information is protected under emergency medical access laws
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}