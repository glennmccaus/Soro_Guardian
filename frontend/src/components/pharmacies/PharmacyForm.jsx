import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pill, Save, X } from "lucide-react";

export default function PharmacyForm({ pharmacy, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(pharmacy || {
    pharmacy_name: '',
    address: '',
    phone_number: '',
    email: '',
    website_url: '',
    is_preferred: false,
    hours: '',
    notes: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <Card className="soro-card shadow-lg border-green-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Pill className="w-5 h-5 text-green-600" />
          {pharmacy ? 'Edit Pharmacy' : 'Add New Pharmacy'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="pharmacy_name">Pharmacy Name *</Label>
              <Input
                id="pharmacy_name"
                value={formData.pharmacy_name}
                onChange={(e) => setFormData({...formData, pharmacy_name: e.target.value})}
                placeholder="e.g., Terry White Chemmart"
                required
              />
            </div>

            <div>
              <Label htmlFor="phone_number">Phone Number *</Label>
              <Input
                id="phone_number"
                type="tel"
                value={formData.phone_number}
                onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                placeholder="(02) 1234 5678"
                required
              />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
                placeholder="123 Main St, Suburb, State"
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                placeholder="pharmacy@example.com"
              />
            </div>

            <div>
              <Label htmlFor="website_url">Website</Label>
              <Input
                id="website_url"
                type="url"
                value={formData.website_url}
                onChange={(e) => setFormData({...formData, website_url: e.target.value})}
                placeholder="https://pharmacy-website.com.au"
              />
            </div>

            <div>
              <Label htmlFor="hours">Opening Hours</Label>
              <Input
                id="hours"
                value={formData.hours}
                onChange={(e) => setFormData({...formData, hours: e.target.value})}
                placeholder="Mon-Fri 9am-6pm, Sat 9am-1pm"
              />
            </div>

            <div className="bg-white p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_preferred"
                  checked={formData.is_preferred}
                  onChange={(e) => setFormData({...formData, is_preferred: e.target.checked})}
                  className="w-4 h-4"
                />
                <Label htmlFor="is_preferred" className="text-gray-900">Preferred Pharmacy</Label>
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
                rows={2}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel} className="soro-btn">
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button type="submit" className="soro-btn-gold">
              <Save className="w-4 h-4 mr-2" />
              {pharmacy ? 'Update' : 'Save'} Pharmacy
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}