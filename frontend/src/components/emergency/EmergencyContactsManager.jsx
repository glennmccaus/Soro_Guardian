import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Users, 
  Plus, 
  Trash2, 
  Phone, 
  Mail, 
  Edit, 
  CheckCircle, 
  AlertTriangle,
  Bell,
  Star,
  MessageSquare
} from "lucide-react";

export default function EmergencyContactsManager() {
  const [contacts, setContacts] = useState([]);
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
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      const contactsData = await base44.entities.EmergencyContact.list();
      // Sort by primary first, then by name
      contactsData.sort((a, b) => {
        if (a.is_primary && !b.is_primary) return -1;
        if (!a.is_primary && b.is_primary) return 1;
        return a.name.localeCompare(b.name);
      });
      setContacts(contactsData);
    } catch (error) {
      console.error("Error loading contacts:", error);
    }
    setIsLoading(false);
  };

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
          await base44.entities.EmergencyContact.update(contact.id, { ...contact, is_primary: false });
        }
      }

      if (editingContact) {
        await base44.entities.EmergencyContact.update(editingContact.id, formData);
      } else {
        await base44.entities.EmergencyContact.create(formData);
      }
      
      setSaveSuccess(true);
      await loadContacts();
      cancelForm();
      
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error("Error saving contact:", error);
      alert("Failed to save contact. Please try again.");
    }
    
    setIsSaving(false);
  };

  const handleDelete = async (contactId) => {
    if (confirm("Are you sure you want to delete this emergency contact?")) {
      try {
        await base44.entities.EmergencyContact.delete(contactId);
        await loadContacts();
      } catch (error) {
        console.error("Error deleting contact:", error);
      }
    }
  };

  const testNotification = async (contact) => {
    try {
      await base44.integrations.Core.SendEmail({
        to: contact.email || contact.phone_number + '@sms.gateway',
        subject: '🔔 Test Alert from Soro Medical Core',
        body: `
Hello ${contact.name},

This is a TEST notification from Soro Medical Core emergency system.

You are receiving this because you're listed as an emergency contact.

When a real emergency occurs, you will receive:
- Immediate notification
- Patient's current location
- Critical medical information
- Blood type and allergies
- Current medications

This ensures you can provide or coordinate help quickly.

No action needed - this is just a test.

- Soro Medical Core Emergency System
        `
      });
      
      alert(`✅ Test notification sent to ${contact.name}!`);
    } catch (error) {
      console.error("Error sending test:", error);
      alert("Failed to send test notification. Please check contact details.");
    }
  };

  if (isLoading) {
    return (
      <Card className="soro-card shadow-lg">
        <CardContent className="p-8 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-400 animate-pulse" />
          <p className="text-gray-600">Loading emergency contacts...</p>
        </CardContent>
      </Card>
    );
  }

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

      {contacts.length === 0 && !isAdding && (
        <Alert className="border-orange-200 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            <strong>Important:</strong> Add at least one emergency contact. They'll be notified when you activate emergency alerts.
          </AlertDescription>
        </Alert>
      )}

      {/* Add/Edit Form */}
      {isAdding ? (
        <Card className="soro-card shadow-lg border-4 border-red-200">
          <CardHeader className="bg-red-50">
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-red-600" />
              {editingContact ? 'Edit Emergency Contact' : 'Add Emergency Contact'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="John Smith"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="relationship">Relationship *</Label>
                  <Input
                    id="relationship"
                    value={formData.relationship}
                    onChange={(e) => handleInputChange('relationship', e.target.value)}
                    placeholder="Spouse, Parent, Child, Friend"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="phone_number">Primary Phone *</Label>
                  <Input
                    id="phone_number"
                    type="tel"
                    value={formData.phone_number}
                    onChange={(e) => handleInputChange('phone_number', e.target.value)}
                    placeholder="+61 4XX XXX XXX"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="alternate_phone">Alternate Phone</Label>
                  <Input
                    id="alternate_phone"
                    type="tel"
                    value={formData.alternate_phone}
                    onChange={(e) => handleInputChange('alternate_phone', e.target.value)}
                    placeholder="+61 4XX XXX XXX"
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

              <div className="space-y-3 pt-4 border-t bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3">Notification Settings</h4>
                
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="is_primary"
                    checked={formData.is_primary}
                    onCheckedChange={(checked) => handleInputChange('is_primary', checked)}
                  />
                  <div className="flex-1">
                    <Label htmlFor="is_primary" className="font-medium flex items-center gap-2">
                      <Star className="w-4 h-4 text-yellow-500" />
                      Primary Emergency Contact
                    </Label>
                    <p className="text-xs text-gray-600 mt-1">
                      This person will be contacted first in all emergencies
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="notify_for_black_box"
                    checked={formData.notify_for_black_box}
                    onCheckedChange={(checked) => handleInputChange('notify_for_black_box', checked)}
                  />
                  <div className="flex-1">
                    <Label htmlFor="notify_for_black_box" className="font-medium flex items-center gap-2">
                      <Bell className="w-4 h-4 text-blue-500" />
                      Receive Emergency Alerts
                    </Label>
                    <p className="text-xs text-gray-600 mt-1">
                      Notify for panic button, black box emergencies, and fall detection
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={cancelForm}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isSaving}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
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
            className="bg-red-600 hover:bg-red-700 text-white shadow-lg h-14 px-8 text-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Emergency Contact
          </Button>
        </div>
      )}

      {/* Contacts List */}
      <div className="grid gap-4">
        {contacts.map((contact) => (
          <Card key={contact.id} className="soro-card shadow-lg border-l-4 border-l-red-500">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-bold text-xl text-gray-900">{contact.name}</h3>
                    {contact.is_primary && (
                      <Badge className="bg-yellow-500 text-white text-xs">
                        <Star className="w-3 h-3 mr-1" />
                        Primary
                      </Badge>
                    )}
                    {contact.notify_for_black_box && (
                      <Badge variant="outline" className="text-xs border-blue-300 text-blue-700">
                        <Bell className="w-3 h-3 mr-1" />
                        Alerts ON
                      </Badge>
                    )}
                  </div>
                  
                  <p className="text-gray-600 mb-3 font-medium">{contact.relationship}</p>
                  
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <a href={`tel:${contact.phone_number}`} className="text-blue-600 hover:underline font-medium">
                        {contact.phone_number}
                      </a>
                    </div>
                    
                    {contact.alternate_phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-500" />
                        <a href={`tel:${contact.alternate_phone}`} className="text-blue-600 hover:underline">
                          {contact.alternate_phone} <span className="text-xs text-gray-500">(Alt)</span>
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
                
                <div className="flex gap-2 ml-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => testNotification(contact)}
                    title="Send test notification"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </Button>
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
              className="bg-red-600 hover:bg-red-700 text-white"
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