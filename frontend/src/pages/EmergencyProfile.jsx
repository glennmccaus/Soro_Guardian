import React, { useState, useEffect } from 'react';
import { MedicalProfile } from '@/entities/MedicalProfile';
import { EmergencyContact } from '@/entities/EmergencyContact';
import { Medication } from '@/entities/Medication';
import { UserPublicProfile } from '@/entities/UserPublicProfile';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Pill, Shield, Users, Activity, AlertTriangle, Phone, Lock, Eye } from 'lucide-react';
import { format, isAfter, parseISO } from 'date-fns';

const InfoCard = ({ title, icon, children, color = 'blue' }) => {
    const colors = {
        red: 'border-red-500 bg-red-50 text-red-800',
        blue: 'border-blue-500 bg-blue-50 text-blue-800',
        green: 'border-green-500 bg-green-50 text-green-800',
        orange: 'border-orange-500 bg-orange-50 text-orange-800',
        gray: 'border-gray-500 bg-gray-50 text-gray-800',
    };
    return (
        <Card className={`shadow-lg ${colors[color]}`}>
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-3 text-lg">
                    {icon}
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-base">
                {children}
            </CardContent>
        </Card>
    );
};

export default function EmergencyProfile() {
    const [profile, setProfile] = useState(null);
    const [contacts, setContacts] = useState([]);
    const [medications, setMedications] = useState([]);
    const [isEmergencyActive, setIsEmergencyActive] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadPublicData();
    }, []);

    const loadPublicData = async () => {
        try {
            const params = new URLSearchParams(window.location.search);
            const publicId = params.get('id');

            if (!publicId) {
                setError("No emergency profile ID provided.");
                setIsLoading(false);
                return;
            }

            const publicProfileRecords = await UserPublicProfile.filter({ public_id: publicId });
            if (publicProfileRecords.length === 0) {
                setError("Invalid or expired emergency profile link.");
                setIsLoading(false);
                return;
            }

            const publicProfile = publicProfileRecords[0];

            // Check if emergency is active and not expired
            if (publicProfile.emergency_activated && publicProfile.emergency_expires_at) {
                const expiryDate = parseISO(publicProfile.emergency_expires_at);
                const now = new Date();
                
                if (isAfter(expiryDate, now)) {
                    setIsEmergencyActive(true);
                } else {
                    // Emergency has expired
                    setIsEmergencyActive(false);
                }
            } else {
                setIsEmergencyActive(false);
            }

            // Only load medical data if emergency is active
            if (isEmergencyActive || (publicProfile.emergency_activated && publicProfile.emergency_expires_at && isAfter(parseISO(publicProfile.emergency_expires_at), new Date()))) {
                const userEmail = publicProfile.user_email;

                const [profileData, contactsData, medsData] = await Promise.all([
                    MedicalProfile.filter({ created_by: userEmail }),
                    EmergencyContact.filter({ created_by: userEmail, is_primary: true }),
                    Medication.filter({ created_by: userEmail, is_critical: true })
                ]);

                setProfile(profileData[0] || null);
                setContacts(contactsData);
                setMedications(medsData);
                setIsEmergencyActive(true);
            }

        } catch (err) {
            console.error("Error loading public data:", err);
            setError("Could not load emergency data.");
        }
        setIsLoading(false);
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-blue-600 flex flex-col items-center justify-center p-4">
                <Activity className="w-16 h-16 text-white animate-spin mb-4" />
                <h1 className="text-3xl font-bold text-white">Loading Emergency Profile...</h1>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-800 flex flex-col items-center justify-center p-4 text-center">
                <Shield className="w-16 h-16 text-red-500 mb-4" />
                <h1 className="text-3xl font-bold text-white">Access Denied</h1>
                <p className="text-xl text-gray-300 mt-2">{error}</p>
            </div>
        );
    }

    // ANONYMOUS VIEW - No emergency active
    if (!isEmergencyActive) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-700 to-gray-900 flex flex-col items-center justify-center p-4 text-center">
                <div className="max-w-2xl bg-white rounded-2xl shadow-2xl p-8">
                    <Lock className="w-24 h-24 mx-auto mb-6 text-gray-400" />
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">
                        Emergency Medical Profile
                    </h1>
                    <div className="space-y-4 text-left">
                        <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                            <div className="flex items-start gap-3">
                                <Shield className="w-6 h-6 text-blue-600 mt-1" />
                                <div>
                                    <p className="font-bold text-blue-900 text-lg">Privacy Protected</p>
                                    <p className="text-blue-800">This profile contains sensitive medical information.</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200">
                            <div className="flex items-start gap-3">
                                <Eye className="w-6 h-6 text-green-600 mt-1" />
                                <div>
                                    <p className="font-bold text-green-900 text-lg">When Can I Access This?</p>
                                    <p className="text-green-800">Medical details are only visible after the client activates Emergency Mode in their app.</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-orange-50 rounded-lg border-2 border-orange-200">
                            <div className="flex items-start gap-3">
                                <AlertTriangle className="w-6 h-6 text-orange-600 mt-1" />
                                <div>
                                    <p className="font-bold text-orange-900 text-lg">For Emergency Responders</p>
                                    <p className="text-orange-800">If you are responding to an active emergency, ask the client or family to activate Emergency Mode first. Once activated, this QR code will display critical medical information.</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 bg-gray-100 rounded-lg text-center mt-6">
                            <p className="text-2xl font-bold text-gray-900 mb-2">🔒 Anonymous Profile</p>
                            <p className="text-gray-600">No personal information is stored or visible until emergency activation.</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // EMERGENCY ACTIVE - Show full details
    if (!profile) {
         return (
            <div className="min-h-screen bg-gray-800 flex flex-col items-center justify-center p-4 text-center">
                <Shield className="w-16 h-16 text-yellow-500 mb-4" />
                <h1 className="text-3xl font-bold text-white">Profile Not Found</h1>
                <p className="text-xl text-gray-300 mt-2">No medical profile has been set up for this user.</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="text-center p-4 bg-red-600 text-white rounded-xl shadow-2xl">
                    <h1 className="text-4xl font-bold">🚨 EMERGENCY MEDICAL PROFILE</h1>
                    <p className="text-lg">This information is provided for first responders.</p>
                    <p className="text-sm mt-2 opacity-90">Emergency activated - Access expires in 24 hours</p>
                </div>

                <InfoCard title="Critical Information" icon={<AlertTriangle className="w-6 h-6" />} color="red">
                    <p><strong>Blood Type:</strong> <span className="text-2xl font-bold">{profile.blood_type || 'Unknown'}</span></p>
                    {profile.communication_notes && <p className="font-semibold">{profile.communication_notes}</p>}
                    {profile.emergency_notes && <p className="mt-2 text-lg">{profile.emergency_notes}</p>}
                </InfoCard>
                
                <InfoCard title="Cardiac History & Devices" icon={<Heart className="w-6 h-6" />} color="red">
                   {profile.cardiac_history?.pacemaker_defib?.has_device && (
                       <div className="p-2 bg-red-100 rounded">
                           <p><strong>Has Pacemaker/Defibrillator</strong></p>
                           <p><strong>Type:</strong> {profile.cardiac_history.pacemaker_defib.device_type}</p>
                           <p><strong>Model:</strong> {profile.cardiac_history.pacemaker_defib.manufacturer} {profile.cardiac_history.pacemaker_defib.model}</p>
                           <p><strong>Firing Frequency:</strong> {profile.cardiac_history.pacemaker_defib.firing_frequency}</p>
                       </div>
                   )}
                    <p><strong>Heart Attacks:</strong> {profile.cardiac_history?.heart_attacks ?? 'N/A'}</p>
                    <p><strong>Stents:</strong> {profile.cardiac_history?.stents ?? 'N/A'}</p>
                    <p><strong>VT Episodes:</strong> {profile.cardiac_history?.vt_episodes ?? 'N/A'}</p>
                </InfoCard>

                <InfoCard title="Allergies" icon={<Shield className="w-6 h-6" />} color="orange">
                    {profile.allergies?.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {profile.allergies.map(allergy => <Badge key={allergy} variant="destructive" className="text-lg">{allergy}</Badge>)}
                        </div>
                    ) : <p>No known allergies.</p>}
                </InfoCard>
                
                <InfoCard title="Underlying Conditions" icon={<Activity className="w-6 h-6" />} color="orange">
                     {profile.medical_conditions?.length > 0 ? (
                        <ul className="list-disc list-inside">
                            {profile.medical_conditions.map(cond => <li key={cond} className="font-medium">{cond}</li>)}
                        </ul>
                    ) : <p>No conditions listed.</p>}
                </InfoCard>

                <InfoCard title="Critical Medications" icon={<Pill className="w-6 h-6" />} color="green">
                    {medications.length > 0 ? (
                        <ul className="space-y-2">
                            {medications.map(med => <li key={med.id}><strong>{med.medication_name}</strong> - {med.dosage} ({med.frequency})</li>)}
                        </ul>
                    ) : <p>No critical medications listed.</p>}
                </InfoCard>
                
                <InfoCard title="Primary Emergency Contact" icon={<Users className="w-6 h-6" />} color="blue">
                    {contacts.length > 0 ? (
                        <div>
                            <p className="text-xl font-bold">{contacts[0].name} ({contacts[0].relationship})</p>
                            <a href={`tel:${contacts[0].phone_number}`} className="flex items-center gap-2 text-lg text-blue-600 hover:underline">
                               <Phone className="w-5 h-5"/> {contacts[0].phone_number}
                            </a>
                        </div>
                    ) : <p>No primary contact listed.</p>}
                </InfoCard>
                
            </div>
        </div>
    );
}