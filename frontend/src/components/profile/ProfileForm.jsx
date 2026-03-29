import React, { useState } from 'react';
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
import { Heart, Plus, X, Save, CheckCircle, User as UserIcon } from "lucide-react";

import CardiacProfileForm from "./CardiacProfileForm";

export default function ProfileForm({ profile, onProfileUpdate }) {
  const [formData, setFormData] = useState(profile || {
    full_name: '',
    date_of_birth: '',
    phone_number: '',
    address: '',
    blood_type: '',
    photo_url: '',
    medical_conditions: [],
    allergies: [],
    emergency_notes: '',
    insurance_number: '',
    pension_card_number: '',
    preferred_hospital: '',
    cardiac_history: {},
    communication_notes: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [newCondition, setNewCondition] = useState('');
  const [newAllergy, setNewAllergy] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addCondition = () => {
    if (newCondition.trim()) {
      setFormData(prev => ({
        ...prev,
        medical_conditions: [...(prev.medical_conditions || []), newCondition.trim()]
      }));
      setNewCondition('');
    }
  };

  const removeCondition = (index) => {
    setFormData(prev => ({
      ...prev,
      medical_conditions: prev.medical_conditions.filter((_, i) => i !== index)
    }));
  };

  const addAllergy = () => {
    if (newAllergy.trim()) {
      setFormData(prev => ({
        ...prev,
        allergies: [...(prev.allergies || []), newAllergy.trim()]
      }));
      setNewAllergy('');
    }
  };

  const removeAllergy = (index) => {
    setFormData(prev => ({
      ...prev,
      allergies: prev.allergies.filter((_, i) => i !== index)
    }));
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, photo_url: file_url }));
    } catch (error) {
      console.error("Error uploading photo:", error);
    }
    setUploadingPhoto(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      if (profile) {
        await base44.entities.MedicalProfile.update(profile.id, formData);
      } else {
        await base44.entities.MedicalProfile.create(formData);
      }

      const currentUser = await base44.auth.me();
      const existingPublicProfile = await base44.entities.UserPublicProfile.filter({ user_email: currentUser.email });
      if (existingPublicProfile.length === 0) {
        await base44.entities.UserPublicProfile.create({
          user_email: currentUser.email,
          public_id: crypto.randomUUID(),
        });
      }
      
      setSaveSuccess(true);
      onProfileUpdate();
      
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error("Error saving profile:", error);
    }
    
    setIsSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {saveSuccess && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Medical profile saved successfully!
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="basic" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="cardiac">Serious Injury or Illness</TabsTrigger>
          <TabsTrigger value="conditions">Conditions & Allergies</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-6">
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-blue-600" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <Label htmlFor="photo" className="text-white font-semibold text-base mb-2 block">Emergency ID Photo</Label>
                <div className="flex items-center gap-4 mt-2">
                  {formData.photo_url && (
                    <img 
                      src={formData.photo_url} 
                      alt="Profile" 
                      className="w-24 h-24 rounded-full object-cover border-4 border-blue-200"
                    />
                  )}
                  <div className="flex-1">
                    <input
                      type="file"
                      id="photo"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById('photo').click()}
                      disabled={uploadingPhoto}
                      className="bg-white text-gray-900 border-gray-300 hover:bg-gray-100"
                    >
                      {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                    </Button>
                    <p className="text-sm text-gray-300 mt-2">
                      Photo will appear on emergency QR code for paramedic identification
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="full_name" className="text-white font-semibold text-base mb-2 block">Full Name *</Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => handleInputChange('full_name', e.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="bg-white text-gray-900"
                />
              </div>
              
              <div>
                <Label htmlFor="date_of_birth" className="text-white font-semibold text-base mb-2 block">Date of Birth</Label>
                <Input
                  id="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={(e) => handleInputChange('date_of_birth', e.target.value)}
                  className="bg-white text-gray-900"
                />
              </div>

              <div>
                <Label htmlFor="phone_number" className="text-white font-semibold text-base mb-2 block">Phone Number</Label>
                <Input
                  id="phone_number"
                  type="tel"
                  value={formData.phone_number}
                  onChange={(e) => handleInputChange('phone_number', e.target.value)}
                  placeholder="+61 xxx xxx xxx"
                  className="bg-white text-gray-900"
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="address" className="text-white font-semibold text-base mb-2 block">Residential Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  placeholder="123 Main Street, Suburb, State, Postcode"
                  className="bg-white text-gray-900"
                />
              </div>

              <div>
                <Label htmlFor="blood_type" className="text-white font-semibold text-base mb-2 block">Blood Type</Label>
                <Select
                  value={formData.blood_type}
                  onValueChange={(value) => handleInputChange('blood_type', value)}
                >
                  <SelectTrigger className="bg-white text-gray-900">
                    <SelectValue placeholder="Select blood type" />
                  </SelectTrigger>
                  <SelectContent>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="insurance_number" className="text-white font-semibold text-base mb-2 block">Medicare Number</Label>
                <Input
                  id="insurance_number"
                  value={formData.insurance_number}
                  onChange={(e) => handleInputChange('insurance_number', e.target.value)}
                  placeholder="Medicare card number"
                  className="bg-white text-gray-900"
                />
              </div>

              <div>
                <Label htmlFor="pension_card_number" className="text-white font-semibold text-base mb-2 block">Pension Card Number</Label>
                <Input
                  id="pension_card_number"
                  value={formData.pension_card_number}
                  onChange={(e) => handleInputChange('pension_card_number', e.target.value)}
                  placeholder="Pension card number (if applicable)"
                  className="bg-white text-gray-900"
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="preferred_hospital" className="text-white font-semibold text-base mb-2 block">Preferred Hospital</Label>
                <Input
                  id="preferred_hospital"
                  value={formData.preferred_hospital}
                  onChange={(e) => handleInputChange('preferred_hospital', e.target.value)}
                  placeholder="Preferred hospital for emergency treatment"
                  className="bg-white text-gray-900"
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="emergency_notes" className="text-white font-semibold text-base mb-2 block">Critical Emergency Information</Label>
                <Textarea
                  id="emergency_notes"
                  value={formData.emergency_notes}
                  onChange={(e) => handleInputChange('emergency_notes', e.target.value)}
                  placeholder="Critical information paramedics need to know immediately (e.g., unable to communicate during cardiac episodes, has multiple cardiac conditions, etc.)"
                  className="h-24 bg-white text-gray-900"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cardiac" className="space-y-6">
          <CardiacProfileForm 
            profile={formData}
            onProfileChange={setFormData}
          />
        </TabsContent>

        <TabsContent value="conditions" className="space-y-6">
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-red-600" />
                Medical Conditions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-white font-semibold text-base mb-2 block">Add Medical Conditions</Label>
                <div className="flex gap-2">
                  <Input
                    value={newCondition}
                    onChange={(e) => setNewCondition(e.target.value)}
                    placeholder="Add medical condition (e.g., Ventricular Tachycardia, Coronary Artery Disease)"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCondition())}
                    className="bg-white text-gray-900"
                  />
                  <Button type="button" onClick={addCondition} variant="outline" className="bg-white text-gray-900">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2">
                {formData.medical_conditions?.map((condition, index) => (
                  <Badge key={index} variant="outline" className="pr-1 bg-blue-100 text-blue-900 border-blue-300">
                    {condition}
                    <button
                      type="button"
                      onClick={() => removeCondition(index)}
                      className="ml-2 hover:bg-blue-200 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-orange-600" />
                Allergies
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-white font-semibold text-base mb-2 block">Add Allergies</Label>
                <div className="flex gap-2">
                  <Input
                    value={newAllergy}
                    onChange={(e) => setNewAllergy(e.target.value)}
                    placeholder="Add allergy (medications, foods, environmental)"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAllergy())}
                    className="bg-white text-gray-900"
                  />
                  <Button type="button" onClick={addAllergy} variant="outline" className="bg-white text-gray-900">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2">
                {formData.allergies?.map((allergy, index) => (
                  <Badge key={index} variant="destructive" className="pr-1">
                    {allergy}
                    <button
                      type="button"
                      onClick={() => removeAllergy(index)}
                      className="ml-2 hover:bg-red-200 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button 
          type="submit" 
          disabled={isSaving}
          className="soro-btn"
        >
          {isSaving ? (
            <>Saving...</>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Medical Profile
            </>
          )}
        </Button>
      </div>
    </form>
  );
}