import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User as UserIcon, Heart, Users, Plus, X, Save, CheckCircle } from "lucide-react";

import ProfileForm from "../components/profile/ProfileForm";
import ContactsManager from "../components/profile/ContactsManager";

export default function MedicalProfilePage() {
  const [profile, setProfile] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    setIsLoading(true);
    try {
      const [profileData, contactsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.EmergencyContact.list()
      ]);

      setProfile(profileData[0] || null);
      setContacts(contactsData);
    } catch (error) {
      console.error("Error loading profile data:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <UserIcon className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading medical profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-blue-900 mb-2">Medical Profile</h1>
          <p className="text-gray-600">Manage your medical information and emergency contacts</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex justify-center">
          <div className="bg-white rounded-lg p-1 shadow-md">
            <button
              onClick={() => setActiveTab('profile')}
              className={`px-6 py-3 rounded-md font-medium transition-all duration-300 ${
                activeTab === 'profile'
                  ? 'soro-gradient text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <UserIcon className="w-4 h-4 mr-2 inline" />
              Medical Info
            </button>
            <button
              onClick={() => setActiveTab('contacts')}
              className={`px-6 py-3 rounded-md font-medium transition-all duration-300 ${
                activeTab === 'contacts'
                  ? 'soro-gradient text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Users className="w-4 h-4 mr-2 inline" />
              Emergency Contacts
            </button>
          </div>
        </div>

        {/* Content */}
        {activeTab === 'profile' && (
          <ProfileForm 
            profile={profile}
            onProfileUpdate={loadProfileData}
          />
        )}

        {activeTab === 'contacts' && (
          <ContactsManager 
            contacts={contacts}
            onContactsUpdate={loadProfileData}
          />
        )}
      </div>
    </div>
  );
}