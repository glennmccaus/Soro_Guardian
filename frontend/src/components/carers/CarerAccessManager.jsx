import React, { useState } from 'react';
import { CarerAccess } from '@/entities/CarerAccess';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import MobileSelect from "@/components/ui/MobileSelect";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Users, Plus, Trash2, Shield, CheckCircle } from "lucide-react";

export default function CarerAccessManager({ myCarers, onUpdate }) {
  const [showForm, setShowForm] = useState(false);
  const [newCarer, setNewCarer] = useState({
    carer_email: '',
    carer_name: '',
    relationship: '',
    access_level: 'limited',
    can_view_medications: true,
    can_view_appointments: true,
    can_view_vitals: true,
    can_receive_alerts: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccess(false);

    try {
      const currentUser = await User.me();
      await CarerAccess.create({
        ...newCarer,
        patient_email: currentUser.email,
        is_active: true,
        granted_date: new Date().toISOString()
      });

      setSuccess(true);
      setShowForm(false);
      setNewCarer({
        carer_email: '',
        carer_name: '',
        relationship: '',
        access_level: 'limited',
        can_view_medications: true,
        can_view_appointments: true,
        can_view_vitals: true,
        can_receive_alerts: true
      });
      onUpdate();

      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error("Error granting carer access:", error);
    }
    setIsSubmitting(false);
  };

  const handleRevoke = async (carerId) => {
    try {
      await CarerAccess.update(carerId, { is_active: false });
      onUpdate();
    } catch (error) {
      console.error("Error revoking access:", error);
    }
  };

  return (
    <div className="space-y-6">
      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Carer access granted successfully!
          </AlertDescription>
        </Alert>
      )}

      {/* Add New Carer Button */}
      {!showForm && (
        <Card className="soro-card shadow-lg">
          <CardContent className="p-6 text-center">
            <Button 
              onClick={() => setShowForm(true)}
              className="soro-gradient text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Grant Carer Access
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Add Carer Form */}
      {showForm && (
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              Grant New Carer Access
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="carer_name">Carer's Name *</Label>
                  <Input
                    id="carer_name"
                    value={newCarer.carer_name}
                    onChange={(e) => setNewCarer({...newCarer, carer_name: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="carer_email">Carer's Email *</Label>
                  <Input
                    id="carer_email"
                    type="email"
                    value={newCarer.carer_email}
                    onChange={(e) => setNewCarer({...newCarer, carer_email: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="relationship">Relationship *</Label>
                  <Input
                    id="relationship"
                    value={newCarer.relationship}
                    onChange={(e) => setNewCarer({...newCarer, relationship: e.target.value})}
                    placeholder="e.g., Spouse, Child, Professional Carer"
                    required
                  />
                </div>
                <div>
                  <Label>Access Level</Label>
                  <MobileSelect
                    value={newCarer.access_level}
                    onValueChange={(value) => setNewCarer({...newCarer, access_level: value})}
                    placeholder="Select level"
                    className="w-full"
                    options={[
                      { value: 'full', label: 'Full Access' },
                      { value: 'limited', label: 'Limited Access' },
                      { value: 'emergency_only', label: 'Emergency Only' },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t">
                <p className="font-medium text-gray-900">Permissions</p>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="can_view_medications"
                      checked={newCarer.can_view_medications}
                      onCheckedChange={(checked) => setNewCarer({...newCarer, can_view_medications: checked})}
                    />
                    <Label htmlFor="can_view_medications">View Medications</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="can_view_appointments"
                      checked={newCarer.can_view_appointments}
                      onCheckedChange={(checked) => setNewCarer({...newCarer, can_view_appointments: checked})}
                    />
                    <Label htmlFor="can_view_appointments">View Appointments</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="can_view_vitals"
                      checked={newCarer.can_view_vitals}
                      onCheckedChange={(checked) => setNewCarer({...newCarer, can_view_vitals: checked})}
                    />
                    <Label htmlFor="can_view_vitals">View Vital Signs & Heartbeat</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="can_receive_alerts"
                      checked={newCarer.can_receive_alerts}
                      onCheckedChange={(checked) => setNewCarer({...newCarer, can_receive_alerts: checked})}
                    />
                    <Label htmlFor="can_receive_alerts">Receive Emergency Alerts</Label>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="soro-gradient text-white">
                  {isSubmitting ? 'Granting Access...' : 'Grant Access'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Current Carers List */}
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            Authorized Carers ({myCarers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {myCarers.length > 0 ? (
            <div className="space-y-4">
              {myCarers.map((carer) => (
                <div key={carer.id} className="flex items-start justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <p className="font-semibold text-gray-900">{carer.carer_name}</p>
                      <Badge variant="outline">{carer.relationship}</Badge>
                      <Badge variant={carer.access_level === 'full' ? 'default' : 'secondary'}>
                        {carer.access_level}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{carer.carer_email}</p>
                    <div className="flex flex-wrap gap-2">
                      {carer.can_view_medications && <Badge variant="outline" className="text-xs">Medications</Badge>}
                      {carer.can_view_appointments && <Badge variant="outline" className="text-xs">Appointments</Badge>}
                      {carer.can_view_vitals && <Badge variant="outline" className="text-xs">Vitals</Badge>}
                      {carer.can_receive_alerts && <Badge variant="outline" className="text-xs">Alerts</Badge>}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleRevoke(carer.id)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-center py-6">
              You haven't granted access to any carers yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}