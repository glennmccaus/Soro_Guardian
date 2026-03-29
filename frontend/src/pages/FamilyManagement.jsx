import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Users, 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  X, 
  CheckCircle,
  User,
  Baby,
  Heart,
  Upload
} from "lucide-react";

export default function FamilyManagement() {
  const [familyMembers, setFamilyMembers] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  
  const [formData, setFormData] = useState({
    member_name: '',
    relationship: 'child',
    date_of_birth: '',
    gender: 'prefer_not_to_say',
    profile_photo_url: '',
    is_primary: false,
    privacy_level: 'full_access',
    has_own_login: false,
    login_email: '',
    emergency_contact_priority: 1,
    notes: ''
  });

  useEffect(() => {
    loadFamilyMembers();
  }, []);

  const loadFamilyMembers = async () => {
    setIsLoading(true);
    try {
      const currentUser = await base44.auth.me();
      const members = await base44.entities.FamilyMember.list('emergency_contact_priority');
      
      // If no members exist, create primary member for current user
      if (members.length === 0) {
        await base44.entities.FamilyMember.create({
          family_id: crypto.randomUUID(),
          member_name: currentUser.full_name || 'Primary User',
          relationship: 'self',
          is_primary: true,
          privacy_level: 'full_access',
          guardian_email: currentUser.email,
          emergency_contact_priority: 1
        });
        await loadFamilyMembers();
        return;
      }
      
      setFamilyMembers(members);
    } catch (error) {
      console.error("Error loading family members:", error);
    }
    setIsLoading(false);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, profile_photo_url: file_url }));
    } catch (error) {
      console.error("Error uploading photo:", error);
    }
    setUploadingPhoto(false);
  };

  const startEditing = (member) => {
    setEditingMember(member);
    setFormData({
      member_name: member.member_name,
      relationship: member.relationship,
      date_of_birth: member.date_of_birth || '',
      gender: member.gender || 'prefer_not_to_say',
      profile_photo_url: member.profile_photo_url || '',
      is_primary: member.is_primary || false,
      privacy_level: member.privacy_level || 'full_access',
      has_own_login: member.has_own_login || false,
      login_email: member.login_email || '',
      emergency_contact_priority: member.emergency_contact_priority || 1,
      notes: member.notes || ''
    });
    setIsAdding(true);
  };

  const cancelForm = () => {
    setIsAdding(false);
    setEditingMember(null);
    setFormData({
      member_name: '',
      relationship: 'child',
      date_of_birth: '',
      gender: 'prefer_not_to_say',
      profile_photo_url: '',
      is_primary: false,
      privacy_level: 'full_access',
      has_own_login: false,
      login_email: '',
      emergency_contact_priority: 1,
      notes: ''
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      // Calculate age if date of birth is provided
      let age = null;
      if (formData.date_of_birth) {
        const today = new Date();
        const birthDate = new Date(formData.date_of_birth);
        age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
      }

      const currentUser = await base44.auth.me();
      const dataToSave = {
        ...formData,
        age,
        guardian_email: currentUser.email,
        family_id: familyMembers[0]?.family_id || crypto.randomUUID()
      };

      if (editingMember) {
        await base44.entities.FamilyMember.update(editingMember.id, dataToSave);
      } else {
        await base44.entities.FamilyMember.create(dataToSave);
      }

      setSaveSuccess(true);
      await loadFamilyMembers();
      cancelForm();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error("Error saving family member:", error);
    }
    setIsSaving(false);
  };

  const handleDelete = async (memberId) => {
    if (confirm("Are you sure you want to remove this family member? This will not delete their medical data.")) {
      try {
        await base44.entities.FamilyMember.update(memberId, { is_active: false });
        await loadFamilyMembers();
      } catch (error) {
        console.error("Error deleting family member:", error);
      }
    }
  };

  const calculateAge = (dob) => {
    if (!dob) return null;
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const getMemberIcon = (member) => {
    const age = member.age || calculateAge(member.date_of_birth);
    if (!age) return User;
    if (age < 13) return Baby;
    if (age > 60) return Heart;
    return User;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading family members...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">Family Management</h1>
          <p className="text-base md:text-lg text-gray-400">
            Manage medical profiles for your entire family in one place
          </p>
        </div>

        {saveSuccess && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Family member saved successfully!
            </AlertDescription>
          </Alert>
        )}

        {/* Add/Edit Form */}
        {isAdding ? (
          <Card className="soro-card shadow-lg">
            <CardHeader className="border-b border-gray-700">
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                {editingMember ? 'Edit Family Member' : 'Add Family Member'}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Photo Upload */}
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20 border-4 border-blue-200">
                    {formData.profile_photo_url ? (
                      <AvatarImage src={formData.profile_photo_url} />
                    ) : (
                      <AvatarFallback className="bg-blue-100 text-blue-600 text-2xl">
                        {formData.member_name?.charAt(0)?.toUpperCase() || '?'}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div>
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
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="member_name">Full Name *</Label>
                    <Input
                      id="member_name"
                      value={formData.member_name}
                      onChange={(e) => setFormData({...formData, member_name: e.target.value})}
                      placeholder="Family member's name"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="relationship">Relationship *</Label>
                    <Select
                      value={formData.relationship}
                      onValueChange={(value) => setFormData({...formData, relationship: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="self">Self (Primary)</SelectItem>
                        <SelectItem value="spouse">Spouse/Partner</SelectItem>
                        <SelectItem value="child">Child</SelectItem>
                        <SelectItem value="parent">Parent</SelectItem>
                        <SelectItem value="grandparent">Grandparent</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="date_of_birth">Date of Birth</Label>
                    <Input
                      id="date_of_birth"
                      type="date"
                      value={formData.date_of_birth}
                      onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})}
                    />
                    {formData.date_of_birth && (
                      <p className="text-sm text-gray-400 mt-1">
                        Age: {calculateAge(formData.date_of_birth)} years
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="gender">Gender</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value) => setFormData({...formData, gender: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                        <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="privacy_level">Privacy Level</Label>
                    <Select
                      value={formData.privacy_level}
                      onValueChange={(value) => setFormData({...formData, privacy_level: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full_access">Full Access (Kids)</SelectItem>
                        <SelectItem value="teen_private">Teen (Some Privacy)</SelectItem>
                        <SelectItem value="adult_shared">Adult (Shared Access)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-400 mt-1">
                      {formData.privacy_level === 'full_access' && 'You can see and manage everything'}
                      {formData.privacy_level === 'teen_private' && 'They can mark visits as private'}
                      {formData.privacy_level === 'adult_shared' && 'They grant you specific access'}
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="emergency_contact_priority">Emergency Priority</Label>
                    <Input
                      id="emergency_contact_priority"
                      type="number"
                      min="1"
                      value={formData.emergency_contact_priority}
                      onChange={(e) => setFormData({...formData, emergency_contact_priority: parseInt(e.target.value)})}
                    />
                    <p className="text-xs text-gray-400 mt-1">1 = highest priority</p>
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Input
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({...formData, notes: e.target.value})}
                      placeholder="Any additional notes about this family member"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={cancelForm}>
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving} className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Save className="w-4 h-4 mr-2" />
                    {isSaving ? 'Saving...' : (editingMember ? 'Update Member' : 'Add Member')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          <div className="flex justify-center">
            <Button 
              onClick={() => setIsAdding(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white text-base md:text-sm px-6 py-6 md:py-3 shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Family Member
            </Button>
          </div>
        )}

        {/* Family Members Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {familyMembers.map((member) => {
            const Icon = getMemberIcon(member);
            const age = member.age || calculateAge(member.date_of_birth);
            
            return (
              <Card key={member.id} className="soro-card shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4 mb-4">
                    <Avatar className="h-16 w-16 border-2 border-blue-200">
                      {member.profile_photo_url ? (
                        <AvatarImage src={member.profile_photo_url} alt={member.member_name} />
                      ) : (
                        <AvatarFallback className="bg-blue-100 text-blue-600 text-xl">
                          {member.member_name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-white text-lg">{member.member_name}</h3>
                        {member.is_primary && (
                          <Badge className="bg-blue-600 text-white text-xs">Primary</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Icon className="w-3 h-3 text-gray-400" />
                        <span className="text-gray-400 capitalize">{member.relationship}</span>
                        {age && <span className="text-gray-500">• Age {age}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    <Badge variant="outline" className="text-xs">
                      {member.privacy_level === 'full_access' && '👁️ Full Access'}
                      {member.privacy_level === 'teen_private' && '🔒 Teen Privacy'}
                      {member.privacy_level === 'adult_shared' && '🤝 Shared Access'}
                    </Badge>
                    {member.emergency_contact_priority && (
                      <Badge variant="outline" className="text-xs ml-2">
                        🚨 Priority #{member.emergency_contact_priority}
                      </Badge>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => startEditing(member)}
                      className="flex-1"
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                    {!member.is_primary && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(member.id)}
                        className="text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {familyMembers.length === 0 && !isAdding && (
          <Card className="soro-card shadow-lg">
            <CardContent className="text-center py-12">
              <Users className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold text-white mb-2">No Family Members Yet</h3>
              <p className="text-gray-400 mb-6">
                Add your family members to manage everyone's medical information in one place
              </p>
              <Button 
                onClick={() => setIsAdding(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Family Member
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}