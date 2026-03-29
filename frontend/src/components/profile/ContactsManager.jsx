import React, { useState } from 'react';
import { EmergencyContact } from "@/entities/EmergencyContact";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Users, Plus, Trash2, Phone, Mail, CheckCircle, Edit } from "lucide-react";

export default function ContactsManager({ contacts, onContactsUpdate }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    relationship: '',
    phone_number: '',
    alternate_phone: '',
    email: '',
    is_primary: false,
    notify_for_black_box: true
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const startEditing = (contact) => {
    setEditingContact(contact);
    setFormData(contact);
    setIsAdding(true);
  };

  const cancelForm = () => {
    setIsAdding(false);
    setEditingContact(null);
    setFormData({
      name: '',
      relationship: '',
      phone_number: '',
      alternate_phone: '',
      email: '',
      is_primary: false,
      notify_for_black_box: true
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      // If setting as primary, unset others first
      if (formData.is_primary) {
        const primaryContacts = contacts.filter(c => c.is_primary && c.id !== editingContact?.id);
        for (const contact of primaryContacts) {
          await EmergencyContact.update(contact.id, { ...contact, is_primary: false });
        }
      }

      if (editingContact) {
        await EmergencyContact.update(editingContact.id, formData);
      } else {
        await EmergencyContact.create(formData);
      }
      
      setSaveSuccess(true);
      onContactsUpdate();
      cancelForm();
      
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error("Error saving contact:", error);
    }
    
    setIsSaving(false);
  };

  const handleDelete = async (contactId) => {
    if (confirm("Are you sure you want to delete this contact?")) {
      try {
        await EmergencyContact.delete(contactId);
        onContactsUpdate();
      } catch (error) {
        console.error("Error deleting contact:", error);
      }
    }
  };

  return (
    <div className="space-y-6">
      {saveSuccess && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Emergency contact saved successfully!
          </AlertDescription>
        </Alert>
      )}

      {/* Add/Edit Form */}
      {isAdding ? (
        <Card className="soro-card shadow-lg border-blue-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              {editingContact ? 'Edit Contact' : 'Add Emergency Contact'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Contact's full name"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="relationship">Relationship *</Label>
                  <Input
                    id="relationship"
                    value={formData.relationship}
                    onChange={(e) => handleInputChange('relationship', e.target.value)}
                    placeholder="e.g., Spouse, Parent, Sibling"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="phone_number">Phone Number *</Label>
                  <Input
                    id="phone_number"
                    value={formData.phone_number}
                    onChange={(e) => handleInputChange('phone_number', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="alternate_phone">Alternate Phone</Label>
                  <Input
                    id="alternate_phone"
                    value={formData.alternate_phone}
                    onChange={(e) => handleInputChange('alternate_phone', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="contact@example.com"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_primary"
                    checked={formData.is_primary}
                    onCheckedChange={(checked) => handleInputChange('is_primary', checked)}
                  />
                  <Label htmlFor="is_primary" className="font-medium">
                    Primary Emergency Contact
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="notify_for_black_box"
                    checked={formData.notify_for_black_box}
                    onCheckedChange={(checked) => handleInputChange('notify_for_black_box', checked)}
                  />
                  <Label htmlFor="notify_for_black_box" className="font-medium">
                    Notify for Black Box emergencies
                  </Label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={cancelForm}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="soro-gradient text-white">
                  {isSaving ? 'Saving...' : (editingContact ? 'Update Contact' : 'Add Contact')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <div className="flex justify-center">
          <Button 
            onClick={() => setIsAdding(true)}
            className="soro-gradient text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Emergency Contact
          </Button>
        </div>
      )}

      {/* Contacts List */}
      <div className="grid gap-4">
        {contacts.map((contact) => (
          <Card key={contact.id} className="soro-card shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-bold text-lg text-gray-900">{contact.name}</h3>
                    {contact.is_primary && (
                      <Badge variant="destructive" className="text-xs">
                        Primary
                      </Badge>
                    )}
                    {contact.notify_for_black_box && (
                      <Badge variant="outline" className="text-xs border-blue-200 text-blue-700">
                        Black Box Alerts
                      </Badge>
                    )}
                  </div>
                  
                  <p className="text-gray-600 mb-3">{contact.relationship}</p>
                  
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <a href={`tel:${contact.phone_number}`} className="text-blue-600 hover:underline">
                        {contact.phone_number}
                      </a>
                    </div>
                    
                    {contact.alternate_phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-500" />
                        <a href={`tel:${contact.alternate_phone}`} className="text-blue-600 hover:underline">
                          {contact.alternate_phone} (Alt)
                        </a>
                      </div>
                    )}
                    
                    {contact.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-gray-500" />
                        <span className="text-gray-600">{contact.email}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => startEditing(contact)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleDelete(contact.id)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {contacts.length === 0 && !isAdding && (
        <Card className="soro-card shadow-lg">
          <CardContent className="text-center py-12">
            <Users className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Emergency Contacts</h3>
            <p className="text-gray-600 mb-6">
              Add trusted contacts who can be reached in case of emergency
            </p>
            <Button 
              onClick={() => setIsAdding(true)}
              className="soro-gradient text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Contact
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}